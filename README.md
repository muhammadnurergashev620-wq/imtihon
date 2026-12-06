# Lexicon API

REST API for a multilingual dictionary and vocabulary learning platform.
Built with NestJS 11, Prisma 7 and PostgreSQL.

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`

## Requirements

- Node.js 24 and pnpm 11
- PostgreSQL with a `lexicon_dev` database (the first migration runs `CREATE EXTENSION pg_trgm`, which ships with `postgresql-contrib`)

## Setup

```bash
cp .env.example .env          # set DATABASE_URL and JWT_SECRET
pnpm install                  # also runs prisma generate
pnpm prisma migrate dev       # creates the tables
pnpm start:dev
```

## Environment

| Variable | Example |
|---|---|
| `PORT` | `3000` |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/lexicon_dev` |
| `JWT_SECRET` | `secret123` |
| `JWT_EXPIRES_IN` | `7d` |

## Using the API

1. `POST /api/auth/register` creates a user (with a student profile) and returns `accessToken`.
2. `POST /api/auth/login` with `username` and `password` returns `accessToken`.
3. In Swagger, click **Authorize** and paste the token. Every route except register and login needs it.

Resources (each has `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id`):
users, phone-numbers, students, teachers, roles, permissions, languages, dictionaries,
parts-of-speech, property-categories, properties, words, meanings, translations, examples,
collocations, pronunciation-categories, pronunciations, domains, relation-rules,
word-list-categories, word-lists.

Extra routes:

- `GET /words/:id/full` returns a word with meanings, translations, examples, collocations, properties, domains, relations and pronunciations.
- `PUT|DELETE /users/:id/roles/:roleId` and `PUT|DELETE /users/:id/permissions/:permissionId`
- `PUT|DELETE /roles/:id/permissions/:permissionId`
- `PUT|DELETE /parts-of-speech/:id/property-categories/:categoryId`
- `PUT|DELETE /meanings/:id/properties/:propertyId` and `PUT|DELETE /meanings/:id/domains/:domainId`
- `POST /meaning-relations`, `GET /meaning-relations?meaningId=`, `DELETE /meaning-relations/:sourceMeaningId/:targetMeaningId/:relationType`
- `GET|POST /word-lists/:id/items`, `DELETE /word-lists/:id/items/:wordId`
- `GET /progress`, `PUT|DELETE /progress/:wordId` (current user)
- `GET /search?q=apple&dictionaryId=1`
- `POST /files/upload` (multipart field `file`) returns `{ path }`; files are served from `/uploads/...`.

## Project structure

```
src/
  main.ts            Swagger, validation, global prefix /api
  app.module.ts
  config/            configuration.ts
  prisma/            PrismaService
  common/            @Public(), JwtAuthGuard, PrismaExceptionFilter
  auth/ users/ words/ ...   one folder per resource
prisma/              schema.prisma, migrations/
```
