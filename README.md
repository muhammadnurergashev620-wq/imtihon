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
pnpm prisma db seed           # languages, a demo dictionary, 5 roles and the permission catalog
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

## Running all three apps

| App | Folder | URL |
|---|---|---|
| Backend | `~/Desktop/imtixon` | `http://localhost:3000/api` |
| User panel | `~/Desktop/tilmoch-user` | `http://localhost:5173` |
| Admin panel | `~/Desktop/tilmoch-admin` | `http://localhost:5174` |

```bash
cd ~/Desktop/imtixon && PORT=3000 pnpm start:dev
cd ~/Desktop/tilmoch-user && npm run dev
cd ~/Desktop/tilmoch-admin && npm run dev
```

Frontend env (`.env.example` in each folder):

| Variable | User panel | Admin panel |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api` | `http://localhost:3000/api` |
| `VITE_USER_APP_URL` | — | `http://localhost:5173` (the "Saytga qaytish" link) |
| `VITE_LOGIN` / `VITE_PASSWORD` | optional login form prefill | optional login form prefill |

Backend env also has `CORS_ORIGINS=http://localhost:5173,http://localhost:5174`.
The panels store their tokens under different keys: `tilmoch_user_token` and `tilmoch_admin_token`.

## Auth and roles

- `POST /api/auth/register` creates a STUDENT without a center.
- `POST /api/auth/login` (user panel) accepts only STUDENT and TEACHER, others get 403.
- `POST /api/auth/admin-login` (admin panel) accepts SUPERADMIN, ADMIN, CENTER_ADMIN and TEACHER, STUDENT gets 403.
- `GET|PATCH /api/auth/me`, `POST /api/auth/change-password`.
- Register and both logins are limited to 10 requests per minute per IP. `helmet` is on.
- The token carries `sub`, `role` and `centerId`. Every request reloads the user, so a blocked user (`isActive=false`) or a deleted user gets 401 even with an old token. Blocked users cannot log in (403).

| Role | Panel | Can do |
|---|---|---|
| SUPERADMIN | admin | everything; the only one who can change another SUPERADMIN |
| ADMIN | admin | dictionary data, all users, centers, center admins, roles/permissions, global stats |
| CENTER_ADMIN | admin | only its own center: create, update, block and delete its TEACHER and STUDENT users (the server sets `centerId`), edit the center (not `isActive`), center stats; read-only dictionary data. Other centers' data returns 404 |
| TEACHER | admin + user | dictionary data (write), own students' stats (`/stats/teachers/me`) |
| STUDENT | user | search, word page, own lists, progress and stats |

Center admins are created only by SUPERADMIN/ADMIN (`POST /centers/:id/admins` or `POST /users` with `role=CENTER_ADMIN`).

| Resources | Read | Write |
|---|---|---|
| languages, dictionaries, parts-of-speech, domains, words (`GET /`, `GET /:id`, `GET /words/:id/full`) | public | ADMIN, TEACHER |
| other dictionary resources | any signed-in user | ADMIN, TEACHER |
| users | ADMIN, CENTER_ADMIN (own center) | ADMIN, CENTER_ADMIN (own center) |
| centers | ADMIN, CENTER_ADMIN (own center) | ADMIN; CENTER_ADMIN may edit its center |
| roles, permissions, phone-numbers, students, teachers | ADMIN | ADMIN |
| word-list-categories, word-lists, progress | own data only | own data only |

## Rating rule

Changing a word status with `PUT /progress/:wordId`:

- moving to `learning` gives **+2**, moving to `mastered` gives **+10**;
- points are given only the first time a user reaches that status for that word (repeating `learning → mastered → learning → mastered` does not add points again);
- nothing is subtracted when a word goes back to `new` or `learning`.

Each change is saved as a `StudyEvent` (`fromStatus`, `toStatus`, `createdAt`); stats and streaks are built from these events. The rating is stored in `students.rating`.

## Statistics

- `GET /stats/overview?centerId=&dictionaryId=&from=&to=` (ADMIN, CENTER_ADMIN; for CENTER_ADMIN the center is forced). Default period: last 30 days, max one year.
- `GET /stats/centers/:id` (ADMIN, CENTER_ADMIN own center).
- `GET /stats/me` (any signed-in user): rating, rank in center, status counts, streak, last 30 days, lists, last studied words.
- `GET /stats/teachers/me`, `GET /stats/teachers/me/students` (TEACHER).
- `GET /stats/students/:id` (ADMIN; CENTER_ADMIN and TEACHER only for students of their center).

Days are grouped by the server's local date.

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
- `GET /words?sort=newest` orders by `createdAt`
- `PATCH /users/:id/active` (`{ isActive }`), `POST /users/:id/reset-password` (`{ newPassword }`), `GET /users?centerId=&role=&search=`
- `GET|POST /centers/:id/admins`, `DELETE /centers/:id/admins/:userId`, `GET /centers/:id/teachers|students?search=&page=&limit=`. `DELETE /centers/:id` returns 409 while the center has users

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
