import { HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { PrismaService } from '../../prisma/prisma.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('pings the database', async () => {
    const health = {
      check: jest.fn((checks: Array<() => unknown>) => Promise.all(checks.map((c) => c()))),
    };
    const indicator = { pingCheck: jest.fn().mockResolvedValue({ database: { status: 'up' } }) };
    const controller = new HealthController(
      health as unknown as HealthCheckService,
      indicator as unknown as PrismaHealthIndicator,
      {} as PrismaService,
    );
    await controller.check();
    expect(indicator.pingCheck).toHaveBeenCalledWith('database', {}, { timeout: 3000 });
  });
});
