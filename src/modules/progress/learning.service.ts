import { Injectable } from '@nestjs/common';
import { LearningStatus } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';

/** Rating points for reaching a status (given only the first time per word). */
export const STATUS_POINTS: Record<LearningStatus, number> = {
  new: 0,
  learning: 2,
  mastered: 10,
};

/** How many correct answers in a row make a word "mastered" (and remove it from "Xatolarim"). */
export const MASTERED_STREAK = 3;

export const MISTAKES_TITLE = 'Xatolarim';

/**
 * Learning rules shared by manual status changes and games:
 * - a correct answer: new → learning, correctStreak + 1, at 3 in a row → mastered;
 * - a wrong answer: correctStreak = 0, mastered → learning, the word goes to "Xatolarim".
 * Every status change writes a StudyEvent and may add rating points.
 */
@Injectable()
export class LearningService {
  constructor(private readonly db: PrismaService) {}

  async answer(userId: number, wordId: number, isCorrect: boolean) {
    const old = await this.db.userWordProgress.findUnique({
      where: { userId_wordId: { userId, wordId } },
    });
    const oldStatus = old?.status ?? LearningStatus.new;
    const streak = isCorrect ? (old?.correctStreak ?? 0) + 1 : 0;
    const status = this.nextStatus(oldStatus, streak, isCorrect);

    await this.db.userWordProgress.upsert({
      where: { userId_wordId: { userId, wordId } },
      create: { userId, wordId, status, correctStreak: streak },
      update: { status, correctStreak: streak },
    });
    if (status !== oldStatus || !old) {
      await this.saveEvent(userId, wordId, old ? old.status : null, status);
    }
    if (!isCorrect) {
      await this.addMistake(userId, wordId);
    } else if (streak >= MASTERED_STREAK) {
      await this.removeMistake(userId, wordId);
    }
    return { status, correctStreak: streak };
  }

  private nextStatus(old: LearningStatus, streak: number, isCorrect: boolean): LearningStatus {
    if (!isCorrect) {
      return old === LearningStatus.mastered ? LearningStatus.learning : old;
    }
    if (streak >= MASTERED_STREAK) {
      return LearningStatus.mastered;
    }
    return old === LearningStatus.new ? LearningStatus.learning : old;
  }

  /** StudyEvent + rating (first time this status is reached for this word). */
  async saveEvent(userId: number, wordId: number, from: LearningStatus | null, to: LearningStatus) {
    const points = await this.firstTimePoints(userId, wordId, to);
    await this.db.$transaction([
      this.db.studyEvent.create({ data: { userId, wordId, fromStatus: from, toStatus: to } }),
      this.db.student.updateMany({ where: { userId }, data: { rating: { increment: points } } }),
    ]);
  }

  async firstTimePoints(userId: number, wordId: number, status: LearningStatus) {
    const points = STATUS_POINTS[status];
    if (!points) {
      return 0;
    }
    const before = await this.db.studyEvent.findFirst({ where: { userId, wordId, toStatus: status } });
    return before ? 0 : points;
  }

  /** The user's "Xatolarim" list for the word's dictionary; created on first use. */
  async mistakesList(userId: number, dictionaryId: number) {
    const found = await this.db.wordList.findFirst({
      where: { isMistakes: true, category: { userId, dictionaryId } },
    });
    if (found) {
      return found;
    }
    let category = await this.db.wordListCategory.findFirst({
      where: { userId, dictionaryId, isSystem: false, title: MISTAKES_TITLE },
    });
    if (!category) {
      category = await this.db.wordListCategory.create({
        data: { userId, dictionaryId, title: MISTAKES_TITLE, description: "O'yinlarda xato qilingan so'zlar" },
      });
    }
    const [list] = await this.db.$transaction([
      this.db.wordList.create({
        data: { categoryId: category.id, title: MISTAKES_TITLE, isMistakes: true, description: "3 marta ketma-ket to'g'ri topilgan so'z o'zi chiqib ketadi" },
      }),
      this.db.wordListCategory.update({ where: { id: category.id }, data: { listCount: { increment: 1 } } }),
    ]);
    return list;
  }

  private async addMistake(userId: number, wordId: number) {
    const word = await this.db.word.findUnique({ where: { id: wordId }, select: { dictionaryId: true } });
    if (!word) {
      return;
    }
    const list = await this.mistakesList(userId, word.dictionaryId);
    const exists = await this.db.wordListItem.findUnique({
      where: { wordListId_wordId: { wordListId: list.id, wordId } },
    });
    if (exists) {
      return;
    }
    const last = await this.db.wordListItem.aggregate({ where: { wordListId: list.id }, _max: { position: true } });
    await this.db.$transaction([
      this.db.wordListItem.create({ data: { wordListId: list.id, wordId, position: (last._max.position ?? 0) + 1 } }),
      this.db.wordList.update({ where: { id: list.id }, data: { wordCount: { increment: 1 } } }),
      this.db.wordListCategory.update({ where: { id: list.categoryId }, data: { wordCount: { increment: 1 } } }),
    ]);
  }

  private async removeMistake(userId: number, wordId: number) {
    const item = await this.db.wordListItem.findFirst({
      where: { wordId, wordList: { isMistakes: true, category: { userId } } },
      include: { wordList: true },
    });
    if (!item) {
      return;
    }
    await this.db.$transaction([
      this.db.wordListItem.delete({ where: { wordListId_wordId: { wordListId: item.wordListId, wordId } } }),
      this.db.wordList.update({ where: { id: item.wordListId }, data: { wordCount: { decrement: 1 } } }),
      this.db.wordListCategory.update({ where: { id: item.wordList.categoryId }, data: { wordCount: { decrement: 1 } } }),
    ]);
  }
}
