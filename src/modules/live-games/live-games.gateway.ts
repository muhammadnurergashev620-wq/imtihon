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
import type { Server, Socket } from 'socket.io';
import { env } from '../../config';
import { PrismaService } from '../../config/database/prisma.service';
import { Token } from '../../infrastructure/lib/Token';
import { LiveError, LiveGamesStore, SocketUser } from './live-games.store';

type Ack = { ok: boolean; error?: string } & Record<string, unknown>;

/**
 * Socket.IO namespace /live. The client sends the JWT in `auth.token`; blocked users are refused.
 * Every client event gets an ack: { ok: true, ... } or { ok: false, error }.
 */
@WebSocketGateway({ namespace: '/live', cors: { origin: env.CORS_ORIGINS } })
export class LiveGamesGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(LiveGamesGateway.name);

  constructor(
    private readonly store: LiveGamesStore,
    private readonly db: PrismaService,
  ) {}

  afterInit(server: Server) {
    this.store.server = server;
  }

  async handleConnection(socket: Socket) {
    try {
      const token = (socket.handshake.auth as { token?: string }).token ?? '';
      const data = await Token.verify(token);
      const user = await this.db.user.findUnique({ where: { id: data.sub } });
      if (!user || !user.isActive) throw new Error('blocked');
      const socketUser: SocketUser = { id: user.id, role: user.role, name: `${user.firstName} ${user.lastName}` };
      (socket.data as { user?: SocketUser }).user = socketUser;
    } catch {
      socket.emit('auth:error', { error: 'Tizimga qaytadan kiring' });
      socket.disconnect(true);
    }
  }

  handleDisconnect(socket: Socket) {
    this.store.disconnect(socket);
  }

  /** Runs an action and turns LiveError into { ok: false, error }. */
  private async run(action: () => Ack | Promise<Ack>): Promise<Ack> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof LiveError) return { ok: false, error: error.message };
      this.logger.error(error);
      return { ok: false, error: 'Server xatosi' };
    }
  }

  @SubscribeMessage('host:join')
  hostJoin(@ConnectedSocket() socket: Socket, @MessageBody() body: { gameId: number }) {
    return this.run(() => this.store.hostJoin(socket, Number(body?.gameId)));
  }

  @SubscribeMessage('host:start')
  hostStart(@ConnectedSocket() socket: Socket) {
    return this.run(() => this.store.start(socket));
  }

  @SubscribeMessage('host:next')
  hostNext(@ConnectedSocket() socket: Socket) {
    return this.run(() => this.store.next(socket));
  }

  @SubscribeMessage('host:end')
  hostEnd(@ConnectedSocket() socket: Socket) {
    return this.run(() => this.store.end(socket));
  }

  @SubscribeMessage('host:kick')
  hostKick(@ConnectedSocket() socket: Socket, @MessageBody() body: { userId: number }) {
    return this.run(() => this.store.kick(socket, Number(body?.userId)));
  }

  @SubscribeMessage('player:join')
  playerJoin(@ConnectedSocket() socket: Socket, @MessageBody() body: { code: string }) {
    return this.run(() => this.store.playerJoin(socket, String(body?.code ?? '').replace(/\D/g, '')));
  }

  @SubscribeMessage('player:answer')
  playerAnswer(@ConnectedSocket() socket: Socket, @MessageBody() body: { index: number; option: number }) {
    return this.run(() => this.store.answer(socket, Number(body?.index), Number(body?.option)));
  }

  @SubscribeMessage('player:leave')
  playerLeave(@ConnectedSocket() socket: Socket) {
    return this.run(() => this.store.playerLeave(socket));
  }
}
