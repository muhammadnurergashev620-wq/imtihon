# Decisions

| # | Decision |
|---|---|
| D1 | Stack: NestJS 11, Prisma 7.10 (`prisma-client` generator, `@prisma/adapter-pg`), PostgreSQL, TypeScript 5.9. |
| D2 | The code is kept simple on purpose: each module looks like `nest g resource` output, and services call `PrismaService` directly. There are no base classes, repositories, mappers, custom utils or code comments. |
| D3 | Auth is register, login and `me` with a single JWT access token (`JWT_SECRET`, `JWT_EXPIRES_IN`). Passwords are hashed with argon2. Refresh tokens and the `refresh_tokens` table were removed. |
| D4 | Every route needs a Bearer token except routes marked `@Public()` (register, login). There is no permission check per route; the roles and permissions tables are plain CRUD. |
| D5 | `normalizedValue` is `value.trim().toLowerCase()`, computed in the service. |
| D6 | Counters: `dictionaries.word_count` changes when a word is created or deleted. `word_lists.word_count`, `word_list_categories.word_count` and `list_count` change when items or lists are added or removed. Deleting a word does not update the word-list counters. |
| D7 | `position` and the counters have database defaults (1 and 0). There are no reorder endpoints. |
| D8 | Config: `src/config/configuration.ts` loaded with `ConfigModule.forRoot({ isGlobal: true, load: [configuration] })`. No env validation. |
| D9 | No Docker and no automated tests (user decision). Checks are `pnpm lint`, `pnpm typecheck`, `pnpm build` and a manual run. |
