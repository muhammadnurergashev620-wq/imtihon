# Lexicon API

REST API for a multilingual dictionary and vocabulary learning platform.
Built with NestJS 11, Prisma 7 (`@prisma/adapter-pg`) and PostgreSQL.

- Base URL: `http://localhost:3000/api/v1`
- Swagger UI: `http://localhost:3000/api/docs` (OpenAPI JSON at `/api/docs-json`)
- Health: `GET /api/v1/health`

## Requirements

- Node.js 24 LTS and pnpm 11
- PostgreSQL 16 or newer, with the `pg_trgm` extension available (it ships with the standard `postgresql-contrib` package)

## Setup

### 1. Create the database (once)

Connect to PostgreSQL as an administrator, for example with `sudo -u postgres psql`, and run:

```sql
CREATE ROLE lexicon LOGIN PASSWORD 'change-me-local-only' CREATEDB;
CREATE DATABASE lexicon_dev OWNER lexicon;
```

`CREATEDB` lets `prisma migrate dev` create its temporary shadow database. The first migration runs `CREATE EXTENSION pg_trgm`. If the `lexicon` role is not allowed to create extensions, run this once as an administrator:

```sql
\c lexicon_dev
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### 2. Install and run

```bash
cp .env.example .env          # then edit DATABASE_URL, JWT_ACCESS_SECRET, SEED_ADMIN_PASSWORD
pnpm install                  # also runs `prisma generate`
pnpm prisma migrate dev       # creates all 32 tables, indexes and constraints
pnpm prisma generate
pnpm prisma db seed           # permissions, roles, first admin, demo data
pnpm start:dev
```

Log in with `POST /api/v1/auth/login`, using `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` from `.env`. Then click **Authorize** in Swagger and paste the `accessToken`.

For production: `pnpm build && pnpm prisma migrate deploy && pnpm start:prod`.

## Scripts

| Command | What it does |
|---|---|
| `pnpm start:dev` | Start with watch mode |
| `pnpm build` / `pnpm start:prod` | Compile to `dist/` and run it |
| `pnpm lint` | ESLint (type-aware), zero warnings allowed |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm format` | Prettier |
| `pnpm prisma db seed` | Idempotent seed. Set `SEED_DEMO=false` to skip demo content |
| `pnpm counters:recalculate` | Recompute `word_count` and `list_count` from the data |

## Environment

See `.env.example`. Startup fails if any variable is invalid.

| Variable | Default | Notes |
|---|---|---|
| `DATABASE_URL` | — | `postgresql://…` |
| `JWT_ACCESS_SECRET` | — | At least 32 characters |
| `JWT_ACCESS_TTL` | `15m` | |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | |
| `CORS_ORIGINS` | — | Comma-separated list; `*` allows any origin |
| `THROTTLE_TTL_MS`, `THROTTLE_LIMIT` | `60000`, `120` | Auth endpoints are limited to 10/min |
| `UPLOAD_DIR` | `./uploads` | Served at `/uploads/...` |
| `MAX_IMAGE_SIZE_MB`, `MAX_AUDIO_SIZE_MB` | `5`, `10` | |
| `SEED_ADMIN_*` | — | The first admin, created by the seed |

## Architecture

The project is a modular monolith with one feature module per aggregate. Each controller only handles HTTP, each service holds the business rules and transactions, and services call `PrismaService` directly.

```
src/
  config/        env schema (class-validator)
  prisma/        PrismaService (driver adapter, global omit of secrets)
  common/        guards (JWT, permissions), filter, decorators, pagination, utils
                 (normalize, position, tree, counters, password, access)
  modules/       auth, users, access-control, languages, dictionaries, grammar, words,
                 pronunciations, domains, thesaurus, word-lists, progress, search, files, health
prisma/          schema.prisma, migrations/, seed.ts, recalculate-counters.ts
docs/            PLAN.md, DECISIONS.md
```

## API conventions

- **Auth.** Send `Authorization: Bearer <accessToken>`. Every route requires it unless marked public (register, login, refresh, health). Refresh tokens rotate on every use, and reusing a revoked token revokes all of the user's sessions.
- **Permissions.** Permissions are `resource:action` strings. A user's effective permissions are their role permissions, then their user overrides (`is_allowed` grants or denies), then the teacher-only and student-only restrictions. Seeded roles: `admin` (everything), `teacher` (content management), `student` (read active dictionaries, own lists and progress).
- **Lists.** Use `?page=1&limit=20&sortBy=…&order=asc|desc` (limit 100 or less). The response is `{ data, meta: { page, limit, total, totalPages } }`.
- **Errors.** Every error has the shape `{ statusCode, error, message, details?, path, timestamp }`. Prisma errors map as follows: unique conflict gives 409, an FK in use gives 409, and a missing record gives 404.
- **Ordering.** New rows are appended at the end. `POST …/reorder` with `{ ids: [...] }` (every sibling id, in the new order) rewrites the positions in one transaction.
- **Search.** `GET /search?q=olma&dictionaryId=1` returns words and translations, ranked exact, then prefix, then trigram similarity. Each hit carries `match`.
- **Full word.** `GET /words/:id/full` returns meanings with translations, examples, collocations, properties, domains and relations, plus pronunciations.
- **Uploads.** `POST /files/images` and `POST /files/audio` take multipart field `file`. The type is checked from the file content, the name is generated, and the returned `path` is what you store.

The business rules and every assumption are documented in [`docs/DECISIONS.md`](docs/DECISIONS.md).
