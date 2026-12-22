import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

/** Word source of a game: either lists (`listIds=1,2`) or CEFR levels (`levels=a1,a2`). */
export class QueryGameWordsDto {
  @ApiPropertyOptional({ example: '1,2', description: 'Comma separated word list ids' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(,\d+)*$/, { message: 'listIds must look like 1,2,3' })
  listIds?: string;

  @ApiPropertyOptional({ example: 'a1,a2', description: 'Comma separated CEFR levels (first meaning)' })
  @IsOptional()
  @IsString()
  @Matches(/^(a1|a2|b1|b2|c1|c2)(,(a1|a2|b1|b2|c1|c2))*$/, { message: 'levels must look like a1,b2' })
  levels?: string;

  @ApiPropertyOptional({ description: 'Defaults to the English - Uzbek dictionary' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  dictionaryId?: number;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(300)
  count: number = 60;

  @ApiPropertyOptional({ description: '"Men kimman?": only words whose first meaning has a definition' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  needDefinition?: boolean;
}
