import { BadRequestException, Injectable } from '@nestjs/common';
import { ThesaurusRelationType } from '../../../generated/prisma/client';
import { PrismaService } from '../../config/database/prisma.service';
import { CreateMeaningRelationDto } from './dto/create-meaning-relation.dto';
import { QueryMeaningRelationDto } from './dto/query-meaning-relation.dto';

@Injectable()
export class MeaningRelationsService {
  constructor(private readonly db: PrismaService) {}

  create(dto: CreateMeaningRelationDto) {
    if (dto.sourceMeaningId === dto.targetMeaningId) {
      throw new BadRequestException('A meaning cannot be related to itself');
    }
    return this.db.meaningRelation.create({ data: dto });
  }

  async findAll(query: QueryMeaningRelationDto) {
    const { page, limit } = query;
    const where = { sourceMeaningId: query.sourceMeaningId };
    const [data, total] = await this.db.$transaction([
      this.db.meaningRelation.findMany({
        where,
        include: { targetMeaning: true },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.db.meaningRelation.count({ where }),
    ]);
    return { data, total };
  }

  remove(sourceMeaningId: number, targetMeaningId: number, relationType: ThesaurusRelationType) {
    return this.db.meaningRelation.delete({
      where: {
        sourceMeaningId_targetMeaningId_relationType: {
          sourceMeaningId,
          targetMeaningId,
          relationType,
        },
      },
    });
  }
}
