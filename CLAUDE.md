# CLAUDE.md

Lexicon API — NestJS 11 + Prisma 7 + PostgreSQL. Style follows the user's MarketPlace project. See `docs/DECISIONS.md`.

## Commands

```bash
pnpm install                        # also runs prisma generate (generated/prisma, git-ignored)
pnpm prisma migrate dev
pnpm prisma db seed
pnpm start:dev                      # Swagger at http://localhost:3000/api/docs

pnpm lint
pnpm typecheck
pnpm build                          # output in dist/src/main.js
```

## Conventions

- Keep the code simple. No code comments.
- Bootstrap lives in `src/app.service.ts` (`App.main()`); env comes from `src/config/index.ts`.
- Modules live in `src/modules/<name>/` (module, controller, service, `dto/`), created with `nest g resource modules/<name> --no-spec --type rest --crud`. Delete the generated `entities/` folder.
- Services use `PrismaService` (`private readonly db: PrismaService`) directly and return plain data. Lists return `{ data, total }` with `page` and `limit` from the module's query DTO.
- Controllers use `@UseGuards(AuthGuard, RolesGuard)` and `@AccessRoles(...)`; SUPERADMIN passes every role check. `@UserId()` gives the current user id.
- `src/common` only has `decorator`, `guard`, `filter` and `enum`; `src/infrastructure/lib` only has `Crypt.ts` and `Token.ts`.
- Every DTO field has `@ApiProperty()` or `@ApiPropertyOptional()`.
- Prisma pinned to 7.x. Never install unpinned `prisma`.
- No automated tests and no Docker (user decision).
- Conventional commits. Do not push.
