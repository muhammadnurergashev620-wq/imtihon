import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { env } from '../../config';
import { PrismaService } from '../../config/database/prisma.service';
import { Token } from '../../infrastructure/lib/Token';
import { DuelError } from './duel-match';
import { parseSettings } from './duel-settings';
import { duelUser, DuelStore, type DuelUser } from './duel.store';

type Ack = { ok: boolean; error?: string } & Record<string, unknown>;

/**
 * Socket.IO namespace /duel ("Kamonchilar dueli"). JWT in `auth.token`; blocked users and other roles are refused.
 * Every client event gets an ack: { ok: true, ... } or { ok: false, error }.
 */
@WebSocketGateway({ namespace: '/duel', cors: { origin: env.CORS_ORIGINS } })
export class DuelGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(DuelGateway.name);

  constructor(
    private readonly store: DuelStore,
    private readonly db: PrismaService,
  ) {}

  afterInit(server: Namespace) {
    this.store.server = server;
  }

  /** Events can arrive before the async auth check ends, so each handler first waits for it (socket.data.auth). */
  handleConnection(socket: Socket) {
    (socket.data as { auth?: Promise<void> }).auth = this.authenticate(socket);
  }

  private async authenticate(socket: Socket) {
    try {
      const token = (socket.handshake.auth as { token?: string }).token ?? '';
      const data = await Token.verify(token);
      const user = await this.db.user.findUnique({ where: { id: data.sub } });
      if (!user || !user.isActive || !['STUDENT', 'TEACHER'].includes(user.role)) throw new Error('refused');
      const duel: DuelUser = { id: user.id, role: user.role, name: `${user.firstName} ${user.lastName}` };
      (socket.data as { user?: DuelUser }).user = duel;
      if (socket.connected) this.store.connect(socket);
    } catch {
      socket.emit('auth:error', { error: 'Tizimga qaytadan kiring' });
      socket.disconnect(true);
    }
  }

  handleDisconnect(socket: Socket) {
    this.store.disconnect(socket);
  }

  /** Rate limit + turns DuelError into { ok: false, error }. */
  private async run(socket: Socket, action: () => Ack | Promise<Ack>): Promise<Ack> {
    try {
      await (socket.data as { auth?: Promise<void> }).auth;
      if (!(socket.data as { user?: DuelUser }).user) return { ok: false, error: 'Tizimga qaytadan kiring' };
      this.store.checkRate(duelUser(socket).id);
      return await action();
    } catch (error) {
      if (error instanceof DuelError) return { ok: false, error: error.message };
      this.logger.error(error);
      return { ok: false, error: 'Server xatosi' };
    }
  }

  @SubscribeMessage('duel:state')
  state(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.state(socket));
  }

  @SubscribeMessage('server:join')
  serverJoin(@ConnectedSocket() socket: Socket, @MessageBody() body: { level: string }) {
    return this.run(socket, () => this.store.serverJoin(socket, String(body?.level ?? '')));
  }

  @SubscribeMessage('server:leave')
  serverLeave(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.serverLeave(socket));
  }

  @SubscribeMessage('queue:join')
  queueJoin(@ConnectedSocket() socket: Socket, @MessageBody() body: { level: string }) {
    return this.run(socket, () => this.store.queueJoin(socket, String(body?.level ?? '')));
  }

  @SubscribeMessage('queue:leave')
  queueLeave(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.queueLeave(socket));
  }

  @SubscribeMessage('queue:practice')
  practice(@ConnectedSocket() socket: Socket, @MessageBody() body: { level: string }) {
    return this.run(socket, () => this.store.practice(socket, String(body?.level ?? '')));
  }

  @SubscribeMessage('room:create')
  roomCreate(@ConnectedSocket() socket: Socket, @MessageBody() body: { settings: unknown }) {
    return this.run(socket, () => this.store.roomCreate(socket, parseSettings(body?.settings)));
  }

  @SubscribeMessage('room:join')
  roomJoin(@ConnectedSocket() socket: Socket, @MessageBody() body: { code: string }) {
    return this.run(socket, () => this.store.roomJoin(socket, String(body?.code ?? '').replace(/\D/g, '')));
  }

  @SubscribeMessage('room:ready')
  roomReady(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.roomReady(socket));
  }

  @SubscribeMessage('room:leave')
  roomLeave(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.roomLeave(socket));
  }

  @SubscribeMessage('round:answer')
  answer(@ConnectedSocket() socket: Socket, @MessageBody() body: { index: number; option: number }) {
    return this.run(socket, () => this.store.answer(socket, Number(body?.index), Number(body?.option)));
  }

  @SubscribeMessage('aim:release')
  release(@ConnectedSocket() socket: Socket, @MessageBody() body: { t: number }) {
    return this.run(socket, () => this.store.release(socket, Number(body?.t)));
  }

  @SubscribeMessage('match:forfeit')
  forfeit(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.forfeit(socket));
  }

  @SubscribeMessage('rematch:offer')
  rematch(@ConnectedSocket() socket: Socket) {
    return this.run(socket, () => this.store.rematch(socket));
  }
}
