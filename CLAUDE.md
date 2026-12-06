# CLAUDE.md

Lexicon API — NestJS 11 + Prisma 7 + PostgreSQL. See `docs/PLAN.md` and `docs/DECISIONS.md`.

## Commands

```bash
docker compose up -d                # PostgreSQL (lexicon_dev + lexicon_test)
pnpm install
pnpm prisma migrate dev             # apply migrations to lexicon_dev
pnpm prisma generate                # client is generated to src/generated/prisma (git-ignored)
pnpm prisma db seed                 # roles, permissions, admin, demo data
pnpm start:dev

pnpm lint                           # eslint --max-warnings 0
pnpm typecheck                      # tsc --noEmit
pnpm build
pnpm test                           # unit tests (no DB)
pnpm test:e2e                       # e2e tests; resets lexicon_test via migrate reset
pnpm counters:recalculate           # recompute word_count / list_count
```

## Conventions

- Prisma pinned to 7.x. Never install unpinned `prisma`. Import client from `src/generated/prisma/client`.
- Config is in `prisma.config.ts` (datasource URL, migrations path, seed command); schema has no `url`.
- Controller = HTTP only; Service = business rules + transactions; use `PrismaService` directly.
- `normalizedValue` is always computed with `normalize()` from `src/common/utils/normalize.ts`; never accepted from clients.
- Counters (`wordCount`, `listCount`) are changed only through helpers in `src/common/utils/counters.ts` inside the same transaction.
- `position` appended via `nextPosition()`, reordered via `reorder()` in `src/common/utils/position.ts`.
- Every route is protected by default; use `@Public()` to opt out and `@RequirePermissions('resource:action')` to require permissions.
- Lists return `{ data, meta }` via `paginate()`; sorting fields are whitelisted per DTO.
- Errors: `{ statusCode, error, message, details?, path, timestamp }` from `AllExceptionsFilter`.
- Conventional commits, small and per phase. Do not push.
