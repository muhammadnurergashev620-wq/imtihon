import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { AppConfig } from '../config/env.validation';

/**
 * Fields that must never leave the database layer (business rule 13).
 * Code that really needs them (login, refresh) opts in with `omit: { field: false }`.
 */
export const GLOBAL_OMIT = {
  user: { password: true },
  refreshToken: { tokenHash: true },
} as const satisfies Prisma.GlobalOmitConfig;

export function createPrismaClient(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }), omit: GLOBAL_OMIT });
}

/** Prisma client or an interactive-transaction client. */
export type Db = PrismaClient | Prisma.TransactionClient;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService<AppConfig, true>) {
    super({
      adapter: new PrismaPg({ connectionString: config.get('DATABASE_URL', { infer: true }) }),
      omit: GLOBAL_OMIT,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
