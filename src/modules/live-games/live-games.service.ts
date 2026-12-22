import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { LiveGameStatus, Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';
import { GameWordsService } from '../games/game-words.service';
import { CreateLiveGameDto } from './dto/create-live-game.dto';
import { LiveGamesStore } from './live-games.store';
import { buildQuestions } from './live-questions';

const ALL_WORDS_LIMIT = 100;

@Injectable()
export class LiveGamesService {
  constructor(
    private readonly db: PrismaService,
    private readonly words: GameWordsService,
    private readonly store: LiveGamesStore,
  ) {}

  /** Builds the questions from the teacher's own lists, saves the game and opens its lobby in memory. */
  async create(hostId: number, dto: CreateLiveGameDto) {
    const ids = await this.words.listWordIds(hostId, dto.wordListIds, true);
    if (ids.length === 0) {
      throw new BadRequestException("Tanlangan ro'yxatlarda tarjimasi bor so'z yo'q");
    }
    const count = dto.questionCount === 0 ? ALL_WORDS_LIMIT : dto.questionCount;
    const chosen = ids.sort(() => Math.random() - 0.5).slice(0, count);
    const words = await this.words.load(hostId, chosen);
    const extras = await this.words.load(hostId, await this.words.extraIds(words[0].dictionaryId, chosen, 60));
    const questions = buildQuestions(words, extras, dto.direction);
    const code = await this.newCode();
    const game = await this.db.liveGame.create({
      data: { hostId, code, title: dto.title?.trim() || null, settings: dto as unknown as Prisma.InputJsonValue },
    });
    this.store.addRoom({ id: game.id, code, hostId, title: game.title, seconds: dto.secondsPerQuestion, questions });
    return { id: game.id, code, questionCount: questions.length };
  }

  /** "Qayta o'ynash": a new game (new code) with the settings of an old one. */
  async replay(hostId: number, id: number) {
    const game = await this.db.liveGame.findFirst({ where: { id, hostId } });
    if (!game) throw new NotFoundException('Live game not found');
    return this.create(hostId, game.settings as unknown as CreateLiveGameDto);
  }

  /** 6 digits, unique among lobby/running games. */
  private async newCode() {
    for (let attempt = 0; attempt < 50; attempt++) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const active = await this.db.liveGame.findFirst({
        where: { code, status: { in: [LiveGameStatus.lobby, LiveGameStatus.running] } },
      });
      if (!active && !this.store.isCodeTaken(code)) return code;
    }
    throw new BadRequestException('Could not create a game code, try again');
  }

  /** The teacher's past games: date, title, players and the winner. */
  async mine(hostId: number) {
    const games = await this.db.liveGame.findMany({
      where: { hostId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        players: { orderBy: { rank: 'asc' }, include: { user: { select: { firstName: true, lastName: true } } } },
      },
    });
    return games.map((game) => ({
      id: game.id,
      code: game.code,
      title: game.title,
      status: game.status,
      createdAt: game.createdAt,
      finishedAt: game.finishedAt,
      players: game.players.length,
      winner: game.players[0] ? { name: `${game.players[0].user.firstName} ${game.players[0].user.lastName}`, score: game.players[0].score } : null,
    }));
  }

  /** Results for the host or a player: table, hardest words and the player's own mistakes. */
  async results(userId: number, id: number) {
    const game = await this.db.liveGame.findUnique({
      where: { id },
      include: {
        players: { orderBy: { rank: 'asc' }, include: { user: { select: { firstName: true, lastName: true } } } },
        answers: { include: { word: { select: { id: true, value: true } } } },
      },
    });
    if (!game) throw new NotFoundException('Live game not found');
    const isPlayer = game.players.some((player) => player.userId === userId);
    if (game.hostId !== userId && !isPlayer) throw new ForbiddenException('Only the host and players can see the results');
    return {
      game: { id: game.id, code: game.code, title: game.title, status: game.status, settings: game.settings, createdAt: game.createdAt, startedAt: game.startedAt, finishedAt: game.finishedAt },
      isHost: game.hostId === userId,
      table: this.table(game.players, game.answers),
      hardest: this.hardest(game.answers),
      myMistakes: game.answers.filter((answer) => answer.userId === userId && !answer.isCorrect).map((answer) => answer.word),
    };
  }

  private table(
    players: { userId: number; rank: number | null; score: number; correctCount: number; user: { firstName: string; lastName: string } }[],
    answers: { userId: number; ms: number }[],
  ) {
    return players.map((player) => {
      const own = answers.filter((answer) => answer.userId === player.userId);
      const avgMs = own.length ? Math.round(own.reduce((sum, answer) => sum + answer.ms, 0) / own.length) : 0;
      return { rank: player.rank, userId: player.userId, name: `${player.user.firstName} ${player.user.lastName}`, score: player.score, correctCount: player.correctCount, avgMs };
    });
  }

  /** The 5 words with the highest share of wrong (or missing) answers. */
  private hardest(answers: { wordId: number; isCorrect: boolean; word: { id: number; value: string } }[]) {
    const stats = new Map<number, { word: { id: number; value: string }; wrong: number; total: number }>();
    for (const answer of answers) {
      const row = stats.get(answer.wordId) ?? { word: answer.word, wrong: 0, total: 0 };
      row.total++;
      row.wrong += answer.isCorrect ? 0 : 1;
      stats.set(answer.wordId, row);
    }
    return [...stats.values()]
      .filter((row) => row.wrong > 0)
      .map((row) => ({ ...row.word, wrong: row.wrong, total: row.total, wrongPercent: Math.round((row.wrong / row.total) * 100) }))
      .sort((a, b) => b.wrongPercent - a.wrongPercent || b.wrong - a.wrong)
      .slice(0, 5);
  }
}
