import { Injectable } from '@nestjs/common';
import { GameWordsService } from '../games/game-words.service';
import { buildQuestions } from '../live-games/live-questions';
import { GOLDEN_MAX, LEVELS, type DuelSettings } from './duel-types';
import { DuelError } from './duel-match';

const COUNT_CACHE_MS = 5 * 60 * 1000;

/** Questions of a duel: built once per match, the same order for both players. */
@Injectable()
export class DuelWordsService {
  private counts = new Map<string, { count: number; at: number }>();

  constructor(private readonly words: GameWordsService) {}

  /** Words of a level server (first meaning's CEFR level), cached for 5 minutes. */
  async levelCount(level: string) {
    const cached = this.counts.get(level);
    if (cached && Date.now() - cached.at < COUNT_CACHE_MS) return cached.count;
    const dictionaryId = await this.words.defaultDictionaryId();
    const count = await this.words.poolSize(0, { levels: [level], dictionaryId });
    this.counts.set(level, { count, at: Date.now() });
    return count;
  }

  async levelCounts() {
    return Object.fromEntries(await Promise.all(LEVELS.map(async (level) => [level, await this.levelCount(level)] as const)));
  }

  /** Words in a friend room's source (the host's lists or levels). */
  async sourceCount(userId: number, settings: DuelSettings) {
    const dictionaryId = await this.words.defaultDictionaryId();
    return this.words.poolSize(userId, this.source(settings, dictionaryId));
  }

  private source(settings: DuelSettings, dictionaryId: number) {
    return settings.source.mode === 'lists' ? { listIds: settings.source.listIds, dictionaryId } : { levels: settings.source.levels, dictionaryId };
  }

  /**
   * questionCount + 5 questions (the last ones are for golden questions). Wrong options come from the
   * same source first, then from random dictionary words of the same part of speech.
   */
  async questions(userId: number, settings: DuelSettings) {
    const dictionaryId = await this.words.defaultDictionaryId();
    const ids = await this.words.pickIds(userId, this.source(settings, dictionaryId), settings.questionCount + GOLDEN_MAX);
    if (ids.length < settings.questionCount) {
      throw new DuelError(`So'zlar yetarli emas: ${ids.length} ta, kamida ${settings.questionCount} ta kerak`);
    }
    const words = await this.words.load(userId, ids);
    const extras = await this.words.load(userId, await this.words.extraIds(dictionaryId, ids, 60));
    return buildQuestions(words, extras, settings.direction);
  }
}
