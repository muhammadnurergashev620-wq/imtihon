import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsInt } from 'class-validator';

export class OrderWordListItemsDto {
  @ApiProperty({ example: [3, 1, 2], description: 'All word ids of the list in the new order' })
  @IsArray()
  @ArrayMaxSize(500)
  @IsInt({ each: true })
  wordIds!: number[];
}
