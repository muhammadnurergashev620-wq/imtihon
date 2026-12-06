# Lexicon API

REST API for a multilingual dictionary and vocabulary learning platform.
NestJS 11, Prisma 7 (`@prisma/adapter-pg`) and PostgreSQL.

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`

## Setup

Requirements: Node.js 24, pnpm 11 and PostgreSQL with a `lexicon_dev` database. The first migration runs `CREATE EXTENSION pg_trgm`, which ships with `postgresql-contrib`.

```bash
cp .env.example .env          # set DB_URI and the secrets
pnpm install                  # also runs prisma generate (client in generated/prisma)
pnpm prisma migrate dev       # creates the tables
pnpm prisma db seed           # languages uz, en, ru and a demo English - Uzbek dictionary
pnpm start:dev
```

On startup the app creates the SUPERADMIN from `SUPERADMIN_USERNAME` / `SUPERADMIN_PASSWORD` if no SUPERADMIN exists.

| Variable | Example |
|---|---|
| `PORT` | `3000` |
| `DB_URI` | `postgresql://postgres:postgres@localhost:5432/lexicon_dev` |
| `SUPERADMIN_USERNAME` / `SUPERADMIN_PASSWORD` | `admin` / `admin123` |
| `ACCESS_TOKEN_KEY` | `secret123` |
| `ACCESS_TOKEN_TIME` | `7d` |

## Auth and roles

- `POST /api/auth/signup` creates a STUDENT and returns `accessToken`.
- `POST /api/auth/signin` returns `accessToken`. In Swagger click **Authorize** and paste it.
- `GET /api/auth/me`

Roles: `SUPERADMIN` (everything), `ADMIN`, `TEACHER`, `STUDENT`.

| Resources | Read | Write |
|---|---|---|
| languages, dictionaries, parts-of-speech, property-categories, properties, words, meanings, translations, examples, collocations, pronunciation-categories, pronunciations, domains, relation-rules, meaning-relations | any signed-in user | ADMIN, TEACHER |
| users, roles, permissions, phone-numbers, students, teachers | ADMIN | ADMIN |
| word-list-categories, word-lists, progress | own data only | own data only |

## Endpoints

Each resource has `POST /`, `GET /?page=1&limit=10`, `GET /:id`, `PATCH /:id`, `DELETE /:id`. Lists return `{ data, total }`.

Extra routes:

- `GET /words/:id/full`: a word with meanings, translations, examples, collocations, properties, domains, relations and pronunciations. `GET /words?search=` searches by value.
- `GET|PUT|DELETE /users/:id/roles/:roleId`, `GET|PUT|DELETE /users/:id/permissions/:permissionId`
- `GET|PUT|DELETE /roles/:id/permissions/:permissionId`
- `GET|PUT|DELETE /parts-of-speech/:id/property-categories/:categoryId`
- `GET|PUT|DELETE /meanings/:id/properties/:propertyId`, `GET|PUT|DELETE /meanings/:id/domains/:domainId`
- `DELETE /meaning-relations/:sourceMeaningId/:targetMeaningId/:relationType`
- `GET|POST /word-lists/:id/items`, `DELETE /word-lists/:id/items/:wordId`
- `GET /progress`, `GET|PUT|DELETE /progress/:wordId`

## Structure

```
src/
  main.ts                 App.main()
  app.service.ts          bootstrap: prefix, validation, filter, Swagger
  app.module.ts
  config/index.ts         env
  config/database/        PrismaModule, PrismaService (creates SUPERADMIN)
  common/                 decorator, guard, filter, enum
  infrastructure/lib/     Crypt (bcrypt), Token (JWT)
  modules/<name>/         module, controller, service, dto
prisma/                   schema.prisma, migrations, seed.ts
generated/prisma/         Prisma client (git-ignored)
```
