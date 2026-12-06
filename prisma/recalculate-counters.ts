/**
 * Recomputes every server-managed counter from scratch (business rule 8).
 * Usage: `pnpm counters:recalculate`
 */
import 'dotenv/config';
import { recalculateAllCounters } from '../src/common/utils/counters';
import { createPrismaClient } from '../src/prisma/prisma.service';

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const prisma = createPrismaClient(url);
  try {
    await prisma.$transaction((tx) => recalculateAllCounters(tx));
    console.log('✔ counters recalculated');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
