import { BadRequestException, Injectable } from '@nestjs/common';
import { ThesaurusRelationType } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMeaningRelationDto } from './dto/create-meaning-relation.dto';

@Injectable()
export class MeaningRelationsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateMeaningRelationDto) {
    if (dto.sourceMeaningId === dto.targetMeaningId) {
      throw new BadRequestException('A meaning cannot be related to itself');
    }
    return this.prisma.meaningRelation.create({ data: dto });
  }

  findAll(meaningId?: number) {
    return this.prisma.meaningRelation.findMany({
      where: meaningId ? { sourceMeaningId: meaningId } : {},
      include: { targetMeaning: true },
    });
  }

  remove(sourceMeaningId: number, targetMeaningId: number, relationType: ThesaurusRelationType) {
    return this.prisma.meaningRelation.delete({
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
