import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/types/auth-user';
import { applyOrder, nextPosition } from '../../common/utils/position';
import { assertNoCycle, buildTree } from '../../common/utils/tree';
import type { Db } from '../../prisma/prisma.service';
import { PrismaService } from '../../prisma/prisma.service';
import { findMeaningContext } from '../words/word-context';
import {
  CreateDomainDto,
  DomainQueryDto,
  ReorderDomainsDto,
  UpdateDomainDto,
} from './dto/domain.dto';

@Injectable()
export class DomainsService {
  constructor(private readonly prisma: PrismaService) {}

  list(query: DomainQueryDto) {
    const where: Prisma.DomainWhereInput = {
      ...(query.languageId ? { languageId: query.languageId } : {}),
      ...(query.parentId ? { parentId: query.parentId } : {}),
      ...(query.rootOnly ? { parentId: null } : {}),
    };
    return paginate(
      query,
      (page) =>
        this.prisma.domain.findMany({
          where,
          orderBy: [{ [query.sortBy]: query.order }, { id: 'asc' }],
          ...page,
        }),
      () => this.prisma.domain.count({ where }),
    );
  }

  async tree(languageId: number) {
    const rows = await this.prisma.domain.findMany({
      where: { languageId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });
    return buildTree(rows);
  }

  async get(id: number) {
    const domain = await this.prisma.domain.findUnique({ where: { id } });
    if (!domain) throw new NotFoundException('Domain not found');
    return domain;
  }

  async create(dto: CreateDomainDto) {
    if (!(await this.prisma.language.count({ where: { id: dto.languageId } }))) {
      throw new BadRequestException('Language does not exist');
    }
    const parentId = dto.parentId ?? null;
    return this.prisma.$transaction(async (tx) => {
      await assertParentInLanguage(tx, parentId, dto.languageId);
      const position = await nextPosition(() =>
        tx.domain.aggregate({
          where: { languageId: dto.languageId, parentId },
          _max: { position: true },
        }),
      );
      return tx.domain.create({ data: { ...dto, parentId, position } });
    });
  }

  /** Rule 7: a move keeps the language and must not create a cycle; the node is appended to its new siblings. */
  async update(id: number, dto: UpdateDomainDto) {
    return this.prisma.$transaction(async (tx) => {
      const domain = await tx.domain.findUnique({ where: { id } });
      if (!domain) throw new NotFoundException('Domain not found');

      const data: Prisma.DomainUncheckedUpdateInput = {
        title: dto.title,
        description: dto.description,
      };
      if (dto.parentId !== undefined && dto.parentId !== domain.parentId) {
        const parentId = dto.parentId;
        await assertParentInLanguage(tx, parentId, domain.languageId);
        await assertNoCycle(id, parentId, async (nodeId) => {
          const node = await tx.domain.findUnique({
            where: { id: nodeId },
            select: { parentId: true },
          });
          return node?.parentId ?? null;
        });
        data.parentId = parentId;
        data.position = await nextPosition(() =>
          tx.domain.aggregate({
            where: { languageId: domain.languageId, parentId },
            _max: { position: true },
          }),
        );
      }
      return tx.domain.update({ where: { id }, data });
    });
  }

  /** Restricted: a domain with children cannot be deleted (409); meaning links cascade. */
  async delete(id: number): Promise<void> {
    await this.prisma.domain.delete({ where: { id } });
  }

  reorder(dto: ReorderDomainsDto) {
    return this.prisma.$transaction(async (tx) => {
      const where = { languageId: dto.languageId, parentId: dto.parentId };
      const current = await tx.domain.findMany({ where, select: { id: true, position: true } });
      await applyOrder(current, dto.ids, (id, position) =>
        tx.domain.update({ where: { id }, data: { position } }),
      );
      return tx.domain.findMany({ where, orderBy: { position: 'asc' } });
    });
  }

  // ───────────── Meaning ↔ domain ─────────────

  async listMeaningDomains(user: AuthUser, meaningId: number) {
    await findMeaningContext(this.prisma, user, meaningId);
    const rows = await this.prisma.meaningDomain.findMany({
      where: { meaningId },
      include: { domain: true },
      orderBy: { domainId: 'asc' },
    });
    return rows.map((row) => row.domain);
  }

  /** Rule 3: the domain must be in the dictionary's source language. */
  async assignMeaningDomain(user: AuthUser, meaningId: number, domainId: number): Promise<void> {
    const meaning = await findMeaningContext(this.prisma, user, meaningId);
    const domain = await this.get(domainId);
    if (domain.languageId !== meaning.word.dictionary.sourceLanguageId) {
      throw new BadRequestException("Domain does not belong to the dictionary's source language");
    }
    await this.prisma.meaningDomain.upsert({
      where: { meaningId_domainId: { meaningId, domainId } },
      create: { meaningId, domainId },
      update: {},
    });
  }

  async removeMeaningDomain(user: AuthUser, meaningId: number, domainId: number): Promise<void> {
    await findMeaningContext(this.prisma, user, meaningId);
    await this.prisma.meaningDomain.delete({
      where: { meaningId_domainId: { meaningId, domainId } },
    });
  }
}

async function assertParentInLanguage(
  db: Db,
  parentId: number | null,
  languageId: number,
): Promise<void> {
  if (parentId === null) return;
  const parent = await db.domain.findUnique({
    where: { id: parentId },
    select: { languageId: true },
  });
  if (!parent) throw new BadRequestException('Parent domain does not exist');
  if (parent.languageId !== languageId) {
    throw new BadRequestException('Parent domain belongs to a different language');
  }
}
