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

  const roles = [
    { title: 'SUPERADMIN', description: 'Full access' },
    { title: 'ADMIN', description: 'Manages users, centers and dictionaries' },
    { title: 'CENTER_ADMIN', description: 'Manages teachers and students of one center' },
    { title: 'TEACHER', description: 'Edits words and sees own students' },
    { title: 'STUDENT', description: 'Learns words' },
  ];
  for (const role of roles) {
    await prisma.role.upsert({ where: { title: role.title }, create: role, update: {} });
  }

  const permissions = [
    { resource: 'users', action: 'manage', roles: ['ADMIN'] },
    { resource: 'centers', action: 'manage', roles: ['ADMIN'] },
    { resource: 'center', action: 'read', roles: ['ADMIN', 'CENTER_ADMIN'] },
    { resource: 'center', action: 'update', roles: ['ADMIN', 'CENTER_ADMIN'] },
    { resource: 'center-users', action: 'manage', roles: ['ADMIN', 'CENTER_ADMIN'] },
    { resource: 'stats', action: 'read', roles: ['ADMIN', 'CENTER_ADMIN'] },
    { resource: 'dictionary', action: 'read', roles: ['ADMIN', 'CENTER_ADMIN', 'TEACHER', 'STUDENT'] },
    { resource: 'dictionary', action: 'manage', roles: ['ADMIN', 'TEACHER'] },
    { resource: 'teacher-stats', action: 'read', roles: ['TEACHER'] },
    { resource: 'progress', action: 'manage', roles: ['TEACHER', 'STUDENT'] },
    { resource: 'word-lists', action: 'manage', roles: ['TEACHER', 'STUDENT'] },
  ];
  for (const item of permissions) {
    let permission = await prisma.permission.findFirst({
      where: { resource: item.resource, action: item.action },
    });
    if (!permission) {
      permission = await prisma.permission.create({
        data: {
          resource: item.resource,
          action: item.action,
          isTeacherOnly: item.roles.length === 1 && item.roles[0] === 'TEACHER',
          isStudentOnly: false,
        },
      });
    }
    for (const title of item.roles) {
      const role = await prisma.role.findUniqueOrThrow({ where: { title } });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        create: { roleId: role.id, permissionId: permission.id },
        update: {},
      });
    }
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
