/**
 * Idempotent seed: permission catalog, roles (admin/teacher/student), first admin
 * from .env, and demo content (uz, en, ru; one en→uz dictionary).
 * Run with `pnpm prisma db seed`.
 */
import 'dotenv/config';
import { recalculateAllCounters } from '../src/common/utils/counters';
import { normalize } from '../src/common/utils/normalize';
import { hashPassword } from '../src/common/utils/password';
import { PrismaClient } from '../src/generated/prisma/client';
import { CefrLevel, ThesaurusRelationType } from '../src/generated/prisma/enums';
import {
  ALL_PERMISSIONS,
  ROLE_DEFINITIONS,
  splitPermission,
} from '../src/modules/access-control/permission-catalog';
import { createPrismaClient } from '../src/prisma/prisma.service';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env variable ${name}`);
  return value;
}

async function seedAccessControl(prisma: PrismaClient): Promise<void> {
  for (const key of ALL_PERMISSIONS) {
    const { resource, action } = splitPermission(key);
    await prisma.permission.upsert({
      where: { resource_action: { resource, action } },
      create: { resource, action, isTeacherOnly: false, isStudentOnly: false },
      update: {},
    });
  }
  const permissions = await prisma.permission.findMany();
  const idOf = new Map(permissions.map((p) => [`${p.resource}:${p.action}`, p.id]));

  for (const [title, definition] of Object.entries(ROLE_DEFINITIONS)) {
    const role = await prisma.role.upsert({
      where: { title },
      create: { title, description: definition.description },
      update: { description: definition.description },
    });
    await prisma.rolePermission.createMany({
      data: definition.permissions.map((key) => ({
        roleId: role.id,
        permissionId: idOf.get(key)!,
      })),
      skipDuplicates: true,
    });
  }
  console.log(
    `✔ ${ALL_PERMISSIONS.length} permissions, ${Object.keys(ROLE_DEFINITIONS).length} roles`,
  );
}

async function seedAdmin(prisma: PrismaClient): Promise<void> {
  const username = requireEnv('SEED_ADMIN_USERNAME');
  const existing = await prisma.user.findUnique({ where: { username } });
  const admin =
    existing ??
    (await prisma.user.create({
      data: {
        username,
        password: await hashPassword(requireEnv('SEED_ADMIN_PASSWORD')),
        firstName: process.env.SEED_ADMIN_FIRST_NAME ?? 'System',
        lastName: process.env.SEED_ADMIN_LAST_NAME ?? 'Admin',
        gender: 'male',
        birthDate: new Date('1990-01-01'),
      },
    }));
  const role = await prisma.role.findUniqueOrThrow({ where: { title: 'admin' } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: role.id } },
    create: { userId: admin.id, roleId: role.id },
    update: {},
  });
  console.log(`✔ admin "${username}" ${existing ? 'already existed' : 'created'}`);
}

interface DemoWord {
  value: string;
  pos: string;
  ipaUk: string;
  ipaUs: string;
  meanings: Array<{
    value: string;
    shortValue?: string;
    cefr?: CefrLevel;
    translations: string[];
    examples?: Array<[string, string]>;
    collocations?: string[];
    properties?: string[];
    domains?: string[];
  }>;
}

const DEMO_WORDS: DemoWord[] = [
  {
    value: 'apple',
    pos: 'noun',
    ipaUk: '/ˈæp.əl/',
    ipaUs: '/ˈæp.əl/',
    meanings: [
      {
        value: 'a round fruit with red, yellow or green skin and firm white flesh',
        shortValue: 'fruit',
        cefr: CefrLevel.a1,
        translations: ['olma'],
        examples: [['She ate an apple for lunch.', 'everyday']],
        collocations: ['apple pie', 'apple juice'],
        properties: ['countable'],
        domains: ['Fruit'],
      },
    ],
  },
  {
    value: 'fruit',
    pos: 'noun',
    ipaUk: '/fruːt/',
    ipaUs: '/fruːt/',
    meanings: [
      {
        value: 'the soft part containing seeds that is produced by a plant, eaten as food',
        cefr: CefrLevel.a1,
        translations: ['meva'],
        examples: [['Fresh fruit is good for you.', 'everyday']],
        collocations: ['fresh fruit'],
        properties: ['uncountable'],
        domains: ['Food'],
      },
    ],
  },
  {
    value: 'book',
    pos: 'noun',
    ipaUk: '/bʊk/',
    ipaUs: '/bʊk/',
    meanings: [
      {
        value: 'a set of printed pages fastened together inside a cover',
        cefr: CefrLevel.a1,
        translations: ['kitob'],
        examples: [['I am reading a good book.', 'everyday']],
        collocations: ['read a book'],
        properties: ['countable'],
      },
    ],
  },
  {
    value: 'computer',
    pos: 'noun',
    ipaUk: '/kəmˈpjuː.tər/',
    ipaUs: '/kəmˈpjuː.t̬ɚ/',
    meanings: [
      {
        value: 'an electronic machine that stores and processes information',
        cefr: CefrLevel.a1,
        translations: ['kompyuter'],
        properties: ['countable'],
        domains: ['Technology'],
      },
    ],
  },
  {
    value: 'big',
    pos: 'adjective',
    ipaUk: '/bɪɡ/',
    ipaUs: '/bɪɡ/',
    meanings: [
      {
        value: 'large in size or amount',
        cefr: CefrLevel.a1,
        translations: ['katta'],
        examples: [['They live in a big house.', 'everyday']],
      },
    ],
  },
  {
    value: 'large',
    pos: 'adjective',
    ipaUk: '/lɑːdʒ/',
    ipaUs: '/lɑːrdʒ/',
    meanings: [
      { value: 'big in size or amount', cefr: CefrLevel.a2, translations: ['yirik', 'katta'] },
    ],
  },
  {
    value: 'small',
    pos: 'adjective',
    ipaUk: '/smɔːl/',
    ipaUs: '/smɑːl/',
    meanings: [
      {
        value: 'little in size or amount',
        cefr: CefrLevel.a1,
        translations: ['kichik', 'kichkina'],
      },
    ],
  },
  {
    value: 'run',
    pos: 'verb',
    ipaUk: '/rʌn/',
    ipaUs: '/rʌn/',
    meanings: [
      {
        value: 'to move quickly on your feet',
        cefr: CefrLevel.a1,
        translations: ['yugurmoq'],
        examples: [['He runs every morning.', 'everyday']],
        collocations: ['run fast'],
      },
      {
        value: 'to manage a business or organization',
        cefr: CefrLevel.b1,
        translations: ['boshqarmoq'],
        examples: [['She runs a small company.', 'business']],
      },
    ],
  },
  {
    value: "o'clock",
    pos: 'adverb',
    ipaUk: '/əˈklɒk/',
    ipaUs: '/əˈklɑːk/',
    meanings: [
      {
        value: 'used after a number to say what time it is',
        cefr: CefrLevel.a1,
        translations: ['soat'],
      },
    ],
  },
];

async function seedDemo(prisma: PrismaClient): Promise<void> {
  const languages = {
    uz: await prisma.language.upsert({
      where: { shortCode: 'uz' },
      create: { title: 'Uzbek', nativeTitle: 'Oʻzbekcha', shortCode: 'uz', isRtl: false },
      update: {},
    }),
    en: await prisma.language.upsert({
      where: { shortCode: 'en' },
      create: { title: 'English', nativeTitle: 'English', shortCode: 'en', isRtl: false },
      update: {},
    }),
    ru: await prisma.language.upsert({
      where: { shortCode: 'ru' },
      create: { title: 'Russian', nativeTitle: 'Русский', shortCode: 'ru', isRtl: false },
      update: {},
    }),
  };

  const dictionaryTitle = 'English–Uzbek';
  if (await prisma.dictionary.findFirst({ where: { title: dictionaryTitle } })) {
    console.log('✔ demo content already present');
    return;
  }

  // Parts of speech
  const posTitles: Record<keyof typeof languages, Array<[string, string]>> = {
    en: [
      ['noun', 'n.'],
      ['verb', 'v.'],
      ['adjective', 'adj.'],
      ['adverb', 'adv.'],
    ],
    uz: [
      ['ot', 'ot'],
      ["fe'l", "fe'l"],
      ['sifat', 'sif.'],
      ['ravish', 'rav.'],
    ],
    ru: [
      ['существительное', 'сущ.'],
      ['глагол', 'гл.'],
      ['прилагательное', 'прил.'],
      ['наречие', 'нар.'],
    ],
  };
  const pos: Record<string, number> = {};
  for (const [code, list] of Object.entries(posTitles) as Array<
    [keyof typeof languages, Array<[string, string]>]
  >) {
    for (const [index, [title, shortTitle]] of list.entries()) {
      const row = await prisma.partOfSpeech.create({
        data: { languageId: languages[code].id, title, shortTitle, position: index + 1 },
      });
      pos[`${code}:${title}`] = row.id;
    }
  }

  // Grammar properties (English)
  const countability = await prisma.propertyCategory.create({
    data: {
      languageId: languages.en.id,
      title: 'countability',
      isMutuallyExclusive: true,
      position: 1,
    },
  });
  const register = await prisma.propertyCategory.create({
    data: {
      languageId: languages.en.id,
      title: 'register',
      isMutuallyExclusive: false,
      position: 2,
    },
  });
  const props: Record<string, number> = {};
  for (const [index, value] of ['countable', 'uncountable'].entries()) {
    props[value] = (
      await prisma.property.create({
        data: { categoryId: countability.id, value, position: index + 1 },
      })
    ).id;
  }
  for (const [index, value] of ['formal', 'informal', 'slang'].entries()) {
    props[value] = (
      await prisma.property.create({
        data: { categoryId: register.id, value, position: index + 1 },
      })
    ).id;
  }
  await prisma.posPropertyCategory.createMany({
    data: [
      { partOfSpeechId: pos['en:noun'], propertyCategoryId: countability.id },
      { partOfSpeechId: pos['en:noun'], propertyCategoryId: register.id },
      { partOfSpeechId: pos['en:verb'], propertyCategoryId: register.id },
      { partOfSpeechId: pos['en:adjective'], propertyCategoryId: register.id },
    ],
  });

  // Pronunciation categories
  const uk = await prisma.pronunciationCategory.create({
    data: { languageId: languages.en.id, title: 'British English', position: 1 },
  });
  const us = await prisma.pronunciationCategory.create({
    data: { languageId: languages.en.id, title: 'American English', position: 2 },
  });

  // Domains (English tree)
  const food = await prisma.domain.create({
    data: { languageId: languages.en.id, title: 'Food', position: 1 },
  });
  const domains: Record<string, number> = {
    Food: food.id,
    Fruit: (
      await prisma.domain.create({
        data: { languageId: languages.en.id, parentId: food.id, title: 'Fruit', position: 1 },
      })
    ).id,
    Technology: (
      await prisma.domain.create({
        data: { languageId: languages.en.id, title: 'Technology', position: 2 },
      })
    ).id,
  };

  // Relation rules (English)
  const rules: Array<[string, string, ThesaurusRelationType]> = [
    ['noun', 'noun', 'synonym'],
    ['noun', 'noun', 'antonym'],
    ['noun', 'noun', 'hypernym'],
    ['noun', 'noun', 'hyponym'],
    ['noun', 'noun', 'meronym'],
    ['noun', 'noun', 'holonym'],
    ['verb', 'verb', 'synonym'],
    ['verb', 'verb', 'antonym'],
    ['adjective', 'adjective', 'synonym'],
    ['adjective', 'adjective', 'antonym'],
  ];
  await prisma.relationRule.createMany({
    data: rules.map(([source, target, relationType]) => ({
      languageId: languages.en.id,
      sourcePartOfSpeechId: pos[`en:${source}`],
      targetPartOfSpeechId: pos[`en:${target}`],
      relationType,
    })),
  });

  // Dictionary and words
  const dictionary = await prisma.dictionary.create({
    data: {
      title: dictionaryTitle,
      description: 'Demo English → Uzbek dictionary',
      sourceLanguageId: languages.en.id,
      targetLanguageId: languages.uz.id,
      wordCount: 0,
      isActive: true,
    },
  });

  const firstMeaning: Record<string, number> = {};
  for (const demo of DEMO_WORDS) {
    const word = await prisma.word.create({
      data: {
        dictionaryId: dictionary.id,
        partOfSpeechId: pos[`en:${demo.pos}`],
        value: demo.value,
        normalizedValue: normalize(demo.value),
        pronunciations: {
          create: [
            { categoryId: uk.id, value: demo.ipaUk },
            { categoryId: us.id, value: demo.ipaUs },
          ],
        },
      },
    });
    for (const [mIndex, m] of demo.meanings.entries()) {
      const meaning = await prisma.meaning.create({
        data: {
          wordId: word.id,
          value: m.value,
          normalizedValue: normalize(m.value),
          shortValue: m.shortValue ?? null,
          cefrLevel: m.cefr ?? null,
          position: mIndex + 1,
          translations: {
            create: m.translations.map((value, tIndex) => ({
              dictionaryId: dictionary.id,
              wordId: word.id,
              value,
              normalizedValue: normalize(value),
              position: tIndex + 1,
            })),
          },
          examples: { create: (m.examples ?? []).map(([value, usage]) => ({ value, usage })) },
          collocations: {
            create: (m.collocations ?? []).map((value, cIndex) => ({
              value,
              normalizedValue: normalize(value),
              position: cIndex + 1,
            })),
          },
          properties: { create: (m.properties ?? []).map((name) => ({ propertyId: props[name] })) },
          domains: { create: (m.domains ?? []).map((name) => ({ domainId: domains[name] })) },
        },
      });
      firstMeaning[demo.value] ??= meaning.id;
    }
  }

  // Thesaurus: both directions, as ThesaurusService would store them.
  const relation = (
    a: string,
    b: string,
    type: ThesaurusRelationType,
    inverse: ThesaurusRelationType,
  ) => [
    { sourceMeaningId: firstMeaning[a], targetMeaningId: firstMeaning[b], relationType: type },
    { sourceMeaningId: firstMeaning[b], targetMeaningId: firstMeaning[a], relationType: inverse },
  ];
  await prisma.meaningRelation.createMany({
    data: [
      ...relation('big', 'large', 'synonym', 'synonym'),
      ...relation('big', 'small', 'antonym', 'antonym'),
      ...relation('fruit', 'apple', 'hypernym', 'hyponym'),
    ],
    skipDuplicates: true,
  });

  await recalculateAllCounters(prisma);
  console.log(
    `✔ demo content: 3 languages, dictionary "${dictionaryTitle}" with ${DEMO_WORDS.length} words`,
  );
}

async function main(): Promise<void> {
  const prisma = createPrismaClient(requireEnv('DATABASE_URL'));
  try {
    await seedAccessControl(prisma);
    await seedAdmin(prisma);
    if (process.env.SEED_DEMO !== 'false') await seedDemo(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
