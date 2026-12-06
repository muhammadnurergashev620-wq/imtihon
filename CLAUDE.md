# CLAUDE.md

Lexicon API — NestJS 11 + Prisma 7 + PostgreSQL. See `docs/DECISIONS.md`.

## Commands

```bash
pnpm install                        # also runs prisma generate (client in src/generated/prisma, git-ignored)
pnpm prisma migrate dev             # apply migrations to lexicon_dev
pnpm start:dev                      # Swagger at http://localhost:3000/api/docs

pnpm lint
pnpm typecheck
pnpm build
```

## Conventions

- Keep the code simple, like a beginner-friendly NestJS project. No code comments.
- One folder per resource in `src/<name>/` (module, controller, service, `dto/create-*.dto.ts`, `dto/update-*.dto.ts`), as `nest g resource` creates it.
- Services use `PrismaService` directly. No base classes, repositories, mappers, utils, helpers or types folders.
- `src/common` only has `@Public()`, `JwtAuthGuard` and `PrismaExceptionFilter`.
- Every DTO field has `@ApiProperty()` or `@ApiPropertyOptional()`; every controller has `@ApiTags()` and, if protected, `@ApiBearerAuth()`.
- Prisma pinned to 7.x. Never install unpinned `prisma`. Import the client from `src/generated/prisma/client`.
- No automated tests and no Docker (user decision).
- Conventional commits. Do not push.
