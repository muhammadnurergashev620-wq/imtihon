import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DuelStatus, Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';
import { LearningService } from '../progress/learning.service';
import type { DuelMatchRunner } from './duel-match';
import { BOT_ID, TROPHY_LOSS, TROPHY_WIN, type DuelModeName, type DuelSettings } from './duel-types';

const DAY = 24 * 60 * 60 * 1000;

/** Saving finished duels (matches, rounds, shots, stats, trophies, learning) and reading them back. */
@Injectable()
export class DuelResultsService {
  constructor(
    private readonly db: PrismaService,
    private readonly learning: LearningService,
  ) {}

  /** Creates the match row when it starts (its id goes to the clients). */
  async createMatch(mode: DuelModeName, level: string | null, settings: DuelSettings, player1Id: number, player2Id: number | null) {
    const match = await this.db.duelMatch.create({
      data: { mode, level, settings: settings as unknown as Prisma.InputJsonValue, player1Id, player2Id, status: DuelStatus.running, startedAt: new Date() },
    });
    return match.id;
  }

  /**
   * Trophies (ranked against a person only): win +25, loss −15 (not below 0), draw 0.
   * Wins/losses/draws are counted for friend and ranked matches; practice (bot) changes nothing but learning.
   */
  async save(match: DuelMatchRunner, winnerId: number | null) {
    const humans = match.players.filter((player) => !player.isBot);
    const counts = match.setup.mode !== 'practice' && humans.length === 2;
    const trophyChange = new Map<number, number>();
    if (match.setup.mode === 'ranked' && counts) {
      for (const player of humans) trophyChange.set(player.userId, await this.trophyDelta(player.userId, winnerId));
    }
    const [p1, p2] = match.players;
    const players = Object.fromEntries(match.players.map((player) => [player.isBot ? 'bot' : String(player.userId), { stats: player.stats, mistakes: player.mistakes }]));
    // The bot has no user row, so its win is kept in the summary (winnerId stays null).
    const summary = { ...players, botWon: winnerId === BOT_ID };
    await this.db.$transaction([
      this.db.duelMatch.update({
        where: { id: match.dbId },
        data: {
          winnerId: winnerId || null,
          p1Hp: p1.hp,
          p2Hp: p2.hp,
          p1Trophies: trophyChange.get(p1.userId) ?? 0,
          p2Trophies: trophyChange.get(p2.userId) ?? 0,
          summary: summary,
          status: DuelStatus.finished,
          finishedAt: new Date(),
        },
      }),
      this.db.duelRound.createMany({ data: match.rounds.map((round) => ({ matchId: match.dbId, ...round })) }),
      this.db.duelShot.createMany({ data: match.shots.map((shot) => ({ matchId: match.dbId, ...shot, shooterId: shot.shooterId || null })) }),
    ]);
    if (counts) {
      for (const player of humans) await this.saveStats(player.userId, winnerId, player.stats, trophyChange.get(player.userId) ?? 0);
    }
    for (const player of humans) {
      for (const answer of player.answers) await this.learning.answer(player.userId, answer.wordId, answer.isCorrect);
    }
    return trophyChange;
  }

  private async trophyDelta(userId: number, winnerId: number | null) {
    if (winnerId === null) return 0;
    if (winnerId === userId) return TROPHY_WIN;
    const stats = await this.db.duelStats.findUnique({ where: { userId } });
    return -Math.min(TROPHY_LOSS, stats?.trophies ?? 0);
  }

  private async saveStats(userId: number, winnerId: number | null, stats: { shots: number; hits: number }, trophies: number) {
    const result = { wins: winnerId === userId ? 1 : 0, losses: winnerId !== null && winnerId !== userId ? 1 : 0, draws: winnerId === null ? 1 : 0 };
    await this.db.duelStats.upsert({
      where: { userId },
      create: { userId, trophies: Math.max(0, trophies), ...result, shots: stats.shots, hits: stats.hits },
      update: {
        trophies: { increment: trophies },
        wins: { increment: result.wins },
        losses: { increment: result.losses },
        draws: { increment: result.draws },
        shots: { increment: stats.shots },
        hits: { increment: stats.hits },
      },
    });
  }

  async cancel(matchId: number) {
    await this.db.duelMatch.update({ where: { id: matchId }, data: { status: DuelStatus.cancelled, finishedAt: new Date() } });
  }

  /** The last 2 opponents of a user (the queue avoids them when it can). */
  async recentOpponents(userId: number) {
    const matches = await this.db.duelMatch.findMany({
      where: { status: DuelStatus.finished, OR: [{ player1Id: userId }, { player2Id: userId }], player2Id: { not: null } },
      orderBy: { finishedAt: 'desc' },
      take: 2,
      select: { player1Id: true, player2Id: true },
    });
    return matches.map((match) => (match.player1Id === userId ? match.player2Id! : match.player1Id));
  }

  // ---------- REST ----------

  /** "Mening natijalarim": trophies, wins/losses, win rate, hit accuracy and the last 5 matches. */
  async me(userId: number) {
    const stats = await this.db.duelStats.findUnique({ where: { userId } });
    const recent = await this.db.duelMatch.findMany({
      where: { status: DuelStatus.finished, OR: [{ player1Id: userId }, { player2Id: userId }] },
      orderBy: { finishedAt: 'desc' },
      take: 5,
      include: { player1: { select: { firstName: true, lastName: true } }, player2: { select: { firstName: true, lastName: true } } },
    });
    const games = (stats?.wins ?? 0) + (stats?.losses ?? 0) + (stats?.draws ?? 0);
    return {
      trophies: stats?.trophies ?? 0,
      wins: stats?.wins ?? 0,
      losses: stats?.losses ?? 0,
      draws: stats?.draws ?? 0,
      winRate: games ? Math.round(((stats?.wins ?? 0) / games) * 100) : 0,
      shots: stats?.shots ?? 0,
      hits: stats?.hits ?? 0,
      accuracy: stats?.shots ? Math.round((stats.hits / stats.shots) * 100) : 0,
      recent: recent.map((match) => {
        const isFirst = match.player1Id === userId;
        const opponent = isFirst ? match.player2 : match.player1;
        return {
          id: match.id,
          mode: match.mode,
          level: match.level,
          opponent: opponent ? `${opponent.firstName} ${opponent.lastName}` : 'Bot',
          result: resultOf(match.winnerId, userId, match.summary),
          trophies: isFirst ? match.p1Trophies : match.p2Trophies,
          finishedAt: match.finishedAt,
        };
      }),
    };
  }

  /** Top 10 by trophies (all time) or by trophies won in the last 7 days (week), and the user's place. */
  async leaderboard(userId: number, period: 'week' | 'all') {
    const rows = period === 'all' ? await this.allTimeRows() : await this.weekRows();
    const sorted = rows.filter((row) => row.trophies > 0 || row.userId === userId).sort((a, b) => b.trophies - a.trophies);
    const ids = sorted.slice(0, 10).map((row) => row.userId).concat(userId);
    const users = await this.db.user.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true } });
    const name = (id: number) => {
      const user = users.find((item) => item.id === id);
      return user ? `${user.firstName} ${user.lastName}` : '';
    };
    const top = sorted.slice(0, 10).map((row, index) => ({ rank: index + 1, userId: row.userId, name: name(row.userId), trophies: row.trophies }));
    const myIndex = sorted.findIndex((row) => row.userId === userId);
    const me = myIndex >= 0 ? { rank: myIndex + 1, userId, name: name(userId), trophies: sorted[myIndex].trophies } : null;
    return { period, top, me };
  }

  private async allTimeRows() {
    const stats = await this.db.duelStats.findMany({ where: { trophies: { gt: 0 } }, orderBy: { trophies: 'desc' }, take: 1000 });
    return stats.map((row) => ({ userId: row.userId, trophies: row.trophies }));
  }

  private async weekRows() {
    const matches = await this.db.duelMatch.findMany({
      where: { mode: 'ranked', status: DuelStatus.finished, finishedAt: { gte: new Date(Date.now() - 7 * DAY) } },
      select: { player1Id: true, player2Id: true, p1Trophies: true, p2Trophies: true },
    });
    const sums = new Map<number, number>();
    for (const match of matches) {
      sums.set(match.player1Id, (sums.get(match.player1Id) ?? 0) + match.p1Trophies);
      if (match.player2Id) sums.set(match.player2Id, (sums.get(match.player2Id) ?? 0) + match.p2Trophies);
    }
    return [...sums.entries()].map(([id, trophies]) => ({ userId: id, trophies }));
  }

  /** One match for its players: settings, hearts, trophies, stats, rounds (words) and shots. */
  async match(userId: number, id: number) {
    const match = await this.db.duelMatch.findUnique({
      where: { id },
      include: {
        player1: { select: { id: true, firstName: true, lastName: true } },
        player2: { select: { id: true, firstName: true, lastName: true } },
        rounds: { orderBy: { index: 'asc' }, include: { word: { select: { id: true, value: true } } } },
        shots: { orderBy: { id: 'asc' } },
      },
    });
    if (!match) throw new NotFoundException('Duel not found');
    if (match.player1Id !== userId && match.player2Id !== userId) throw new ForbiddenException('Only the players can see this duel');
    return match;
  }
}

/** win / loss / draw for one player; a bot win is stored as summary.botWon. */
function resultOf(winnerId: number | null, userId: number, summary: unknown) {
  if (winnerId === null) return (summary as { botWon?: boolean } | null)?.botWon ? 'loss' : 'draw';
  return winnerId === userId ? 'win' : 'loss';
}
