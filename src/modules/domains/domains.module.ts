import { Module } from '@nestjs/common';
import { DomainsController, MeaningDomainsController } from './domains.controller';
import { DomainsService } from './domains.service';

@Module({
  controllers: [DomainsController, MeaningDomainsController],
  providers: [DomainsService],
})
export class DomainsModule {}
