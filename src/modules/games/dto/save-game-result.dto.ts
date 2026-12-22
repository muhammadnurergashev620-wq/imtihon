import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { GameKind } from '../../../../generated/prisma/client';

export class GameAnswerDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  wordId!: number;

  @ApiProperty()
  @IsBoolean()
  isCorrect!: boolean;
}

export class SaveGameResultDto {
  @ApiProperty({ enum: GameKind })
  @IsEnum(GameKind)
  game!: GameKind;

  @ApiProperty({ example: 1840 })
  @IsInt()
  @Min(0)
  score!: number;

  @ApiProperty({ example: 90 })
  @IsInt()
  @Min(0)
  @Max(3600)
  durationSec!: number;

  @ApiProperty({ example: { source: 'levels', levels: ['a1'], direction: 'en-uz', seconds: 90 } })
  @IsObject()
  settings!: Record<string, unknown>;

  @ApiProperty({ type: [GameAnswerDto], description: 'Answers in the order they were given' })
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => GameAnswerDto)
  answers!: GameAnswerDto[];
}
