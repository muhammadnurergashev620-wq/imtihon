import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { env } from '../src/config';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DB_URI }) });

async function main() {
  const languages = [
    { title: 'Uzbek', nativeTitle: "O'zbekcha", shortCode: 'uz', isRtl: false },
    { title: 'English', nativeTitle: 'English', shortCode: 'en', isRtl: false },
    { title: 'Russian', nativeTitle: 'Русский', shortCode: 'ru', isRtl: false },
  ];
  for (const language of languages) {
    await prisma.language.upsert({
      where: { shortCode: language.shortCode },
      create: language,
      update: {},
    });
  }

  const english = await prisma.language.findUniqueOrThrow({ where: { shortCode: 'en' } });
  const uzbek = await prisma.language.findUniqueOrThrow({ where: { shortCode: 'uz' } });

  const title = 'English - Uzbek';
  const dictionary = await prisma.dictionary.findFirst({ where: { title } });
  if (!dictionary) {
    await prisma.dictionary.create({
      data: {
        title,
        description: 'Demo dictionary',
        sourceLanguageId: english.id,
        targetLanguageId: uzbek.id,
        isActive: true,
      },
    });
  }

  console.log('Seed finished');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
