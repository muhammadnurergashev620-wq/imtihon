import { Injectable } from '@nestjs/common';
import { GameKind, Prisma } from '../../../generated/prisma/client';
import { RequestUser } from '../../common/decorator/current-user.decorator';
import { PrismaService } from '../../config/database/prisma.service';
import { LearningService, MISTAKES_TITLE } from '../progress/learning.service';
import { QueryLeaderboardDto } from './dto/query-game-results.dto';
import { QueryGameWordsDto } from './dto/query-game-words.dto';
import { SaveGameResultDto } from './dto/save-game-result.dto';
import { SaveMistakesDto } from './dto/save-mistakes.dto';
import { checkScore, ratingForScore } from './game-scores';
import { GameWordsService } from './game-words.service';

const DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class GamesService {
  constructor(
    private readonly db: PrismaService,
    private readonly words: GameWordsService,
    private readonly learning: LearningService,
  ) {}

  /** Everything the "So'zlar manbasi" block needs: ready lists by category, own lists and "Xatolarim". */
  async sources(userId: number) {
    const dictionaryId = await this.words.defaultDictionaryId();
    const [ready, own] = await Promise.all([
      this.db.wordListCategory.findMany({
        where: { isSystem: true, dictionaryId, lists: { some: { isPublished: true } } },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: {
          id: true, title: true, icon: true, cefrLevel: true,
          lists: { where: { isPublished: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }], select: { id: true, title: true, wordCount: true } },
        },
      }),
      this.db.wordList.findMany({
        where: { category: { userId, isSystem: false, dictionaryId } },
        orderBy: [{ id: 'asc' }],
        select: { id: true, title: true, wordCount: true, isMistakes: true },
      }),
    ]);
    return {
      dictionaryId,
      ready,
      mine: own.filter((list) => !list.isMistakes),
      mistakes: own.find((list) => list.isMistakes) ?? null,
    };
  }

  /** Words for a game plus random extra words of the dictionary for wrong options. */
  async gameWords(userId: number, query: QueryGameWordsDto) {
    const dictionaryId = query.dictionaryId ?? (await this.words.defaultDictionaryId());
    const source = this.words.parseSource(query, dictionaryId);
    const ids = await this.words.pickIds(userId, source, query.count);
    const extraIds = await this.words.extraIds(dictionaryId, ids, 60);
    const [words, extras] = await Promise.all([this.words.load(userId, ids), this.words.load(userId, extraIds)]);
    return { dictionaryId, words, extras };
  }

  async poolSize(userId: number, query: QueryGameWordsDto) {
    const dictionaryId = query.dictionaryId ?? (await this.words.defaultDictionaryId());
    const count = await this.words.poolSize(userId, this.words.parseSource(query, dictionaryId));
    return { count };
  }

  /** Saves a finished game: checks the score, applies learning rules to every answer and adds rating. */
  async saveResult(userId: number, dto: SaveGameResultDto) {
    checkScore(dto);
    const answers = await this.existingAnswers(dto);
    for (const answer of answers) {
      await this.learning.answer(userId, answer.wordId, answer.isCorrect);
    }
    const before = await this.db.gameResult.aggregate({ where: { userId, game: dto.game }, _max: { score: true } });
    const ratingAdded = await this.addRating(userId, dto.score);
    const result = await this.db.gameResult.create({
      data: {
        userId,
        game: dto.game,
        score: dto.score,
        correctCount: dto.answers.filter((answer) => answer.isCorrect).length,
        wrongCount: dto.answers.filter((answer) => !answer.isCorrect).length,
        durationSec: dto.durationSec,
        ratingAdded,
        settings: dto.settings as Prisma.InputJsonValue,
      },
    });
    const previousBest = before._max.score ?? 0;
    return { result, isRecord: dto.score > previousBest && dto.score > 0, previousBest, ratingAdded };
  }

  /** Answers about words that really exist (a deleted word is skipped instead of failing the save). */
  private async existingAnswers(dto: SaveGameResultDto) {
    const ids = [...new Set(dto.answers.map((answer) => answer.wordId))];
    const found = await this.db.word.findMany({ where: { id: { in: ids } }, select: { id: true } });
    const known = new Set(found.map((word) => word.id));
    return dto.answers.filter((answer) => known.has(answer.wordId));
  }

  private async addRating(userId: number, score: number) {
    const student = await this.db.student.findUnique({ where: { userId } });
    if (!student) return 0;
    const points = ratingForScore(score);
    await this.db.student.update({ where: { userId }, data: { rating: { increment: points } } });
    return points;
  }

  /** History, personal bests and today's points. */
  async myResults(userId: number, game?: GameKind) {
    const where: Prisma.GameResultWhereInput = { userId, game };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [recent, bests, todayStats, total] = await Promise.all([
      this.db.gameResult.findMany({ where, orderBy: { createdAt: 'desc' }, take: 10 }),
      this.db.gameResult.groupBy({ by: ['game'], where: { userId }, _max: { score: true }, _count: { _all: true } }),
      this.db.gameResult.aggregate({ where: { userId, createdAt: { gte: today } }, _sum: { score: true }, _max: { score: true } }),
      this.db.gameResult.count({ where }),
    ]);
    const best = Object.fromEntries(bests.map((row) => [row.game, row._max.score ?? 0]));
    const played = Object.fromEntries(bests.map((row) => [row.game, row._count._all]));
    return { total, recent, best, played, today: { score: todayStats._sum.score ?? 0, best: todayStats._max.score ?? 0 } };
  }

  /** Best score per player (own center, or everybody without a center): top 10 and the user's own place. */
  async leaderboard(actor: RequestUser, query: QueryLeaderboardDto) {
    const where: Prisma.GameResultWhereInput = {
      game: query.game,
      createdAt: query.period === 'week' ? { gte: new Date(Date.now() - 7 * DAY) } : undefined,
      user: actor.centerId ? { centerId: actor.centerId } : undefined,
    };
    const rows = await this.db.gameResult.groupBy({ by: ['userId'], where, _max: { score: true } });
    const sorted = rows
      .map((row) => ({ userId: row.userId, score: row._max.score ?? 0 }))
      .sort((a, b) => b.score - a.score);
    const users = await this.db.user.findMany({
      where: { id: { in: sorted.slice(0, 10).map((row) => row.userId).concat(actor.sub) } },
      select: { id: true, firstName: true, lastName: true },
    });
    const name = (id: number) => users.find((user) => user.id === id);
    const top = sorted.slice(0, 10).map((row, index) => ({ rank: index + 1, ...row, user: name(row.userId) }));
    const myIndex = sorted.findIndex((row) => row.userId === actor.sub);
    const me = myIndex >= 0 ? { rank: myIndex + 1, ...sorted[myIndex], user: name(actor.sub) } : null;
    return { scope: actor.centerId ? 'center' : 'all', top, me };
  }

  /** Words of "Xatolarim". */
  async mistakes(userId: number) {
    const dictionaryId = await this.words.defaultDictionaryId();
    const list = await this.learning.mistakesList(userId, dictionaryId);
    const items = await this.db.wordListItem.findMany({
      where: { wordListId: list.id },
      orderBy: { position: 'asc' },
      select: { word: { select: { id: true, value: true } } },
    });
    return { listId: list.id, title: MISTAKES_TITLE, words: items.map((item) => item.word) };
  }

  /** "Xatolarni ro'yxatga saqlash": a new own list (next to "Xatolarim") with these words. */
  async saveMistakes(userId: number, dto: SaveMistakesDto) {
    const dictionaryId = await this.words.defaultDictionaryId();
    const mistakes = await this.learning.mistakesList(userId, dictionaryId);
    const words = await this.db.word.findMany({ where: { id: { in: dto.wordIds }, dictionaryId }, select: { id: true } });
    const list = await this.db.wordList.create({
      data: {
        categoryId: mistakes.categoryId,
        title: dto.title,
        wordCount: words.length,
        items: { create: words.map((word, index) => ({ wordId: word.id, position: index + 1 })) },
      },
    });
    await this.db.wordListCategory.update({
      where: { id: mistakes.categoryId },
      data: { listCount: { increment: 1 }, wordCount: { increment: words.length } },
    });
    return list;
  }
}
