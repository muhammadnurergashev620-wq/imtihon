import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsInt, Min } from 'class-validator';

/** Body of every `.../reorder` endpoint: all sibling ids in the desired order. */
export class ReorderDto {
  @ApiProperty({
    type: [Number],
    example: [3, 1, 2],
    description: 'Every sibling id exactly once, in the new order',
  })
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @IsInt({ each: true })
  @Min(1, { each: true })
  ids!: number[];
}

export class MessageResponseDto {
  @ApiProperty({ example: 'ok' })
  message!: string;
}
