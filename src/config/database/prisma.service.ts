import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../generated/prisma/client';
import { Roles } from '../../common/enum';
import { Crypt } from '../../infrastructure/lib/Crypt';
import { env } from '../index';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const adapter = new PrismaPg({ connectionString: env.DB_URI });
    super({ adapter, omit: { user: { password: true } } });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Database connected');

    const superAdmin = await this.user.findFirst({ where: { role: Roles.SUPERADMIN } });
    if (!superAdmin) {
      const password = await Crypt.hash(env.SUPERADMIN.PASSWORD);
      await this.user.upsert({
        where: { username: env.SUPERADMIN.USERNAME },
        create: {
          username: env.SUPERADMIN.USERNAME,
          password,
          firstName: 'Super',
          lastName: 'Admin',
          gender: 'male',
          birthDate: new Date('2000-01-01'),
          role: Roles.SUPERADMIN,
        },
        update: { password, role: Roles.SUPERADMIN },
      });
      this.logger.log('Super admin created');
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
