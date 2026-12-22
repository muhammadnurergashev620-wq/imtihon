import { BadRequestException } from '@nestjs/common';
import { GameKind } from '../../../generated/prisma/client';
import { SaveGameResultDto } from './dto/save-game-result.dto';

/** Blitz combo multiplier for the n-th correct answer in a row: 1→x1, 3→x2, 6→x3, 10→x4, 15→x5. */
export function blitzMultiplier(combo: number) {
  if (combo >= 15) return 5;
  if (combo >= 10) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

/** Exact Blitz score from the ordered answers: 100 × multiplier per correct answer. */
export function blitzScore(answers: { isCorrect: boolean }[]) {
  let combo = 0;
  let score = 0;
  for (const answer of answers) {
    combo = answer.isCorrect ? combo + 1 : 0;
    score += answer.isCorrect ? 100 * blitzMultiplier(combo) : 0;
  }
  return score;
}

/**
 * The highest score these answers could give. The server does not see the game itself,
 * so a client score above this limit is refused (400).
 */
export function maxScore(dto: SaveGameResultDto) {
  const correct = dto.answers.filter((answer) => answer.isCorrect);
  if (dto.game === GameKind.blitz) {
    return blitzScore(dto.answers);
  }
  return correct.length * 100;
}

export function checkScore(dto: SaveGameResultDto) {
  const limit = maxScore(dto);
  if (dto.score > limit) {
    throw new BadRequestException(`Score ${dto.score} is higher than possible (${limit})`);
  }
}

/** Extra rating for a game: +1 per 100 points, at most +30 per game. */
export function ratingForScore(score: number) {
  return Math.min(30, Math.floor(score / 100));
}
