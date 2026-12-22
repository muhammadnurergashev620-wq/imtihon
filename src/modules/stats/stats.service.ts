import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { Roles } from '../../common/enum';
import { adminCenterId, checkCenterAccess } from '../../common/access/center-scope';
import { PrismaService } from '../../config/database/prisma.service';
import { QueryStatsDto } from './dto/query-stats.dto';

const DAY = 24 * 60 * 60 * 1000;

function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function daysBetween(from: Date, to: Date) {
  const days: string[] = [];
  for (let day = startOfDay(from); day <= to; day = new Date(day.getTime() + DAY)) {
    days.push(dayKey(day));
  }
  return days;
}

function countByDay(days: string[], dates: Date[]) {
  const counts = new Map(days.map((day) => [day, 0]));
  for (const date of dates) {
    const key = dayKey(date);
    if (counts.has(key)) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

@Injectable()
export class StatsService {
  constructor(private readonly db: PrismaService) {}

  /** SUPERADMIN: whole system or ?centerId. ADMIN: always their own center. */
  overview(actor: RequestUser, query: QueryStatsDto) {
    return this.buildOverview(adminCenterId(actor) ?? query.centerId, query);
  }

  async centerStats(actor: RequestUser, id: number, query: QueryStatsDto) {
    checkCenterAccess(actor, id);
    const center = await this.db.learningCenter.findUnique({ where: { id } });
    if (!center) {
      throw new NotFoundException('Center not found');
    }
    const stats = await this.buildOverview(id, query);
    return { center, ...stats };
  }

  me(userId: number) {
    return this.studentStats(userId);
  }

  async studentById(actor: RequestUser, id: number) {
    const where: Prisma.UserWhereInput = { id, role: Roles.STUDENT };
    if (actor.role === Roles.TEACHER) {
      where.centerId = actor.centerId ?? -1;
    }
    if (actor.role === Roles.ADMIN) {
      where.centerId = adminCenterId(actor);
    }
    const student = await this.db.user.findFirst({ where });
    if (!student) {
      throw new NotFoundException('Student not found');
    }
    return this.studentStats(id);
  }

  async teacherStats(actor: RequestUser) {
    const students = actor.centerId ? await this.centerStudents(actor.centerId) : [];
    const totalMastered = students.reduce((sum, student) => sum + student.mastered, 0);
    const byActivity = [...students].sort((a, b) => b.eventsLast30Days - a.eventsLast30Days);
    return {
      centerId: actor.centerId,
      studentsCount: students.length,
      averageMastered: students.length ? Math.round((totalMastered / students.length) * 10) / 10 : 0,
      mostActive: byActivity.slice(0, 5),
      leastActive: byActivity.reverse().slice(0, 5),
      liveGames: await this.teacherLiveGames(actor.sub),
    };
  }

  teacherStudents(actor: RequestUser) {
    return actor.centerId ? this.centerStudents(actor.centerId) : [];
  }

  private async buildOverview(centerId: number | undefined, query: QueryStatsDto) {
    const to = query.to ? endOfDay(new Date(query.to)) : endOfDay(new Date());
    const from = query.from
      ? startOfDay(new Date(query.from))
      : startOfDay(new Date(to.getTime() - 29 * DAY));
    if (from > to) {
      throw new BadRequestException('"from" must be before "to"');
    }
    if (to.getTime() - from.getTime() > 366 * DAY) {
      throw new BadRequestException('The period must not be longer than one year');
    }

    const userWhere: Prisma.UserWhereInput = centerId ? { centerId } : {};
    const dictionaryId = query.dictionaryId;

    const total = await this.db.user.count({ where: userWhere });
    const active = await this.db.user.count({ where: { ...userWhere, isActive: true } });
    const newInRange = await this.db.user.count({
      where: { ...userWhere, createdAt: { gte: from, lte: to } },
    });
    const roleRows = await this.db.user.groupBy({
      by: ['role'],
      where: userWhere,
      _count: { _all: true },
    });
    const byRole: Record<string, number> = {};
    for (const role of Object.values(Roles)) {
      byRole[role] = roleRows.find((row) => String(row.role) === String(role))?._count._all ?? 0;
    }

    const words = await this.db.word.count({ where: { dictionaryId } });
    const meanings = await this.db.meaning.count({
      where: dictionaryId ? { word: { dictionaryId } } : {},
    });
    const translations = await this.db.translation.count({ where: { dictionaryId } });
    const dictionaries = await this.db.dictionary.findMany({
      select: { id: true, title: true, wordCount: true },
      orderBy: { wordCount: 'desc' },
    });

    const learningRows = await this.db.userWordProgress.groupBy({
      by: ['status'],
      where: { user: userWhere, word: dictionaryId ? { dictionaryId } : undefined },
      _count: { _all: true },
    });
    const learning = { new: 0, learning: 0, mastered: 0 };
    for (const row of learningRows) {
      learning[row.status] = row._count._all;
    }

    const events = await this.db.studyEvent.findMany({
      where: { createdAt: { gte: from, lte: to }, user: userWhere },
      select: { createdAt: true },
    });
    const newUsers = await this.db.user.findMany({
      where: { ...userWhere, createdAt: { gte: from, lte: to } },
      select: { createdAt: true },
    });
    const days = daysBetween(from, to);
    const eventsByDay = countByDay(
      days,
      events.map((event) => event.createdAt),
    );
    const usersByDay = countByDay(
      days,
      newUsers.map((user) => user.createdAt),
    );
    const activity = days.map((date) => ({
      date,
      events: eventsByDay.get(date) ?? 0,
      newUsers: usersByDay.get(date) ?? 0,
    }));

    const topStudents = await this.topStudents(userWhere);
    const centers = centerId ? undefined : await this.centersSummary();
    const games = await this.gamesOverview(userWhere, from, to, days);

    return {
      period: { from: dayKey(from), to: dayKey(to) },
      users: { total, byRole, active, newInRange },
      words,
      meanings,
      translations,
      dictionaries,
      learning,
      activity,
      topStudents,
      centers,
      games,
    };
  }

  private async topStudents(userWhere: Prisma.UserWhereInput) {
    const students = await this.db.student.findMany({
      where: { user: userWhere },
      orderBy: { rating: 'desc' },
      take: 10,
      include: { user: { select: { firstName: true, lastName: true, centerId: true } } },
    });
    const mastered = await this.masteredByUser(students.map((student) => student.userId));
    return students.map((student) => ({
      id: student.userId,
      name: `${student.user.firstName} ${student.user.lastName}`,
      centerId: student.user.centerId,
      rating: student.rating,
      mastered: mastered.get(student.userId) ?? 0,
    }));
  }

  private async centersSummary() {
    const centers = await this.db.learningCenter.findMany({
      select: { id: true, name: true, isActive: true },
      orderBy: { id: 'asc' },
    });
    const counts = await this.db.user.groupBy({
      by: ['centerId', 'role'],
      where: { centerId: { not: null } },
      _count: { _all: true },
    });
    const users = await this.db.user.findMany({
      where: { centerId: { not: null }, role: Roles.STUDENT },
      select: { id: true, centerId: true },
    });
    const mastered = await this.masteredByUser(users.map((user) => user.id));

    return centers.map((center) => {
      const find = (role: string) =>
        counts.find((row) => row.centerId === center.id && row.role === role)?._count._all ?? 0;
      const masteredSum = users
        .filter((user) => user.centerId === center.id)
        .reduce((sum, user) => sum + (mastered.get(user.id) ?? 0), 0);
      return {
        id: center.id,
        name: center.name,
        isActive: center.isActive,
        students: find(Roles.STUDENT),
        teachers: find(Roles.TEACHER),
        mastered: masteredSum,
      };
    });
  }

  private async masteredByUser(userIds: number[]) {
    const rows = await this.db.userWordProgress.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds }, status: 'mastered' },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.userId, row._count._all]));
  }

  private async centerStudents(centerId: number) {
    const students = await this.db.user.findMany({
      where: { centerId, role: Roles.STUDENT },
      include: { student: true },
      orderBy: { id: 'asc' },
    });
    const ids = students.map((student) => student.id);
    const mastered = await this.masteredByUser(ids);
    const recent = await this.db.studyEvent.groupBy({
      by: ['userId'],
      where: { userId: { in: ids }, createdAt: { gte: new Date(Date.now() - 30 * DAY) } },
      _count: { _all: true },
    });
    const last = await this.db.studyEvent.groupBy({
      by: ['userId'],
      where: { userId: { in: ids } },
      _max: { createdAt: true },
    });

    return students.map((student) => ({
      id: student.id,
      username: student.username,
      name: `${student.firstName} ${student.lastName}`,
      isActive: student.isActive,
      rating: student.student?.rating ?? 0,
      mastered: mastered.get(student.id) ?? 0,
      eventsLast30Days: recent.find((row) => row.userId === student.id)?._count._all ?? 0,
      lastActivity: last.find((row) => row.userId === student.id)?._max.createdAt ?? null,
    }));
  }

  private async studentStats(userId: number) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: { student: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const rating = user.student?.rating ?? 0;
    let rankInCenter: number | null = null;
    if (user.centerId && user.student) {
      const higher = await this.db.student.count({
        where: { rating: { gt: rating }, user: { centerId: user.centerId } },
      });
      rankInCenter = higher + 1;
    }

    const statusRows = await this.db.userWordProgress.groupBy({
      by: ['status'],
      where: { userId },
      _count: { _all: true },
    });
    const status = { new: 0, learning: 0, mastered: 0 };
    for (const row of statusRows) {
      status[row.status] = row._count._all;
    }

    const today = startOfDay(new Date());
    const events = await this.db.studyEvent.findMany({
      where: { userId, createdAt: { gte: new Date(today.getTime() - 366 * DAY) } },
      select: { createdAt: true },
    });
    const activeDays = new Set(events.map((event) => dayKey(event.createdAt)));
    let streakDays = 0;
    let day = activeDays.has(dayKey(today)) ? today : new Date(today.getTime() - DAY);
    while (activeDays.has(dayKey(day))) {
      streakDays++;
      day = new Date(day.getTime() - DAY);
    }

    const days = daysBetween(new Date(today.getTime() - 29 * DAY), endOfDay(today));
    const byDay = countByDay(
      days,
      events.map((event) => event.createdAt),
    );
    const activityLast30Days = days.map((date) => ({ date, events: byDay.get(date) ?? 0 }));

    const masteredRows = await this.db.userWordProgress.findMany({
      where: { userId, status: 'mastered' },
      select: { wordId: true },
    });
    const masteredIds = new Set(masteredRows.map((row) => row.wordId));
    const lists = await this.db.wordList.findMany({
      where: { category: { userId } },
      include: { items: { select: { wordId: true } } },
      orderBy: { id: 'asc' },
    });
    const listItems = lists.map((list) => ({
      id: list.id,
      title: list.title,
      wordCount: list.items.length,
      mastered: list.items.filter((item) => masteredIds.has(item.wordId)).length,
    }));

    const recentEvents = await this.db.studyEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { word: { select: { id: true, value: true } } },
    });
    const seen = new Set<number>();
    const lastStudied: { wordId: number; value: string; status: string; date: Date }[] = [];
    for (const event of recentEvents) {
      if (seen.has(event.wordId) || lastStudied.length >= 10) {
        continue;
      }
      seen.add(event.wordId);
      lastStudied.push({
        wordId: event.wordId,
        value: event.word.value,
        status: event.toStatus,
        date: event.createdAt,
      });
    }

    return {
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        centerId: user.centerId,
      },
      rating,
      rankInCenter,
      status,
      streakDays,
      activityLast30Days,
      lists: {
        count: lists.length,
        wordCount: listItems.reduce((sum, list) => sum + list.wordCount, 0),
        items: listItems,
      },
      lastStudied,
      games: await this.gamesOf(userId),
    };
  }

  /** "O'yinlar" block of "Statistikam": games played, best score per game, last 5 games. */
  private async gamesOf(userId: number) {
    const [byGame, recent, live, duel] = await Promise.all([
      this.db.gameResult.groupBy({ by: ['game'], where: { userId }, _max: { score: true }, _count: { _all: true } }),
      this.db.gameResult.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 5 }),
      this.db.liveGamePlayer.count({ where: { userId } }),
      this.db.duelStats.findUnique({ where: { userId } }),
    ]);
    const duelGames = (duel?.wins ?? 0) + (duel?.losses ?? 0) + (duel?.draws ?? 0);
    return {
      played: byGame.reduce((sum, row) => sum + row._count._all, 0) + live + duelGames,
      livePlayed: live,
      duel: {
        played: duelGames,
        wins: duel?.wins ?? 0,
        trophies: duel?.trophies ?? 0,
        accuracy: duel?.shots ? Math.round((duel.hits / duel.shots) * 100) : 0,
      },
      best: Object.fromEntries(byGame.map((row) => [row.game, row._max.score ?? 0])),
      recent: recent.map((row) => ({ id: row.id, game: row.game, score: row.score, createdAt: row.createdAt })),
    };
  }

  /** Teacher: finished live games and the average share of right answers in them. */
  private async teacherLiveGames(hostId: number) {
    const where = { game: { hostId, status: 'finished' as const } };
    const [games, answers, correct] = await Promise.all([
      this.db.liveGame.count({ where: { hostId, status: 'finished' } }),
      this.db.liveGameAnswer.count({ where }),
      this.db.liveGameAnswer.count({ where: { ...where, isCorrect: true } }),
    ]);
    return { games, accuracy: answers ? Math.round((correct / answers) * 100) : 0 };
  }

  /** Games for the admin overview: total played, played in the period and by day. */
  private async gamesOverview(userWhere: Prisma.UserWhereInput, from: Date, to: Date, days: string[]) {
    const where = { user: userWhere };
    const duelWhere = { status: 'finished' as const, player1: userWhere };
    const [total, liveTotal, duelTotal, inRange] = await Promise.all([
      this.db.gameResult.count({ where }),
      this.db.liveGamePlayer.count({ where }),
      this.db.duelMatch.count({ where: duelWhere }),
      this.db.gameResult.findMany({ where: { ...where, createdAt: { gte: from, lte: to } }, select: { createdAt: true } }),
    ]);
    const byDay = countByDay(days, inRange.map((row) => row.createdAt));
    return {
      total: total + liveTotal + duelTotal,
      duels: duelTotal,
      inRange: inRange.length,
      byDay: days.map((date) => ({ date, games: byDay.get(date) ?? 0 })),
    };
  }
}
