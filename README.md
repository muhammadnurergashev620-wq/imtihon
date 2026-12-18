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
pnpm seed:system-lists        # ready-made EN-UZ word lists (see "System word lists")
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
| `VITE_LOGIN` / `VITE_PASSWORD` | optional login form prefill | optional login form prefill |

Backend env also has `CORS_ORIGINS=http://localhost:5173,http://localhost:5174`.
The panels store their tokens under different keys: `tilmoch_user_token` and `tilmoch_admin_token`.

## Auth and roles

- There is no self-registration: every account (students and teachers too) is created by SUPERADMIN/ADMIN with `POST /api/users`.
- `POST /api/auth/login` (user panel) accepts only STUDENT and TEACHER, others get 403.
- `POST /api/auth/admin-login` (admin panel) accepts SUPERADMIN, ADMIN and TEACHER (limited menu), STUDENT gets 403.
- `GET|PATCH /api/auth/me`, `POST /api/auth/change-password`.
- Both logins are limited to 10 requests per minute per IP. `helmet` is on.
- The token carries `sub`, `role` and `centerId`. Every request reloads the user, so a blocked user (`isActive=false`) or a deleted user gets 401 even with an old token. Blocked users cannot log in (403).

| Role | Panel | Can do |
|---|---|---|
| SUPERADMIN | admin | everything; creates, changes and deletes centers and ADMINs and attaches each ADMIN to a center |
| ADMIN | admin | dictionary data, users (TEACHER/STUDENT), roles/permissions; statistics and center pages **only of its own center** |
| TEACHER | admin + user | dictionary data (write), own students' stats (`/stats/teachers/me`) |
| STUDENT | user | search, word page, own lists, progress and stats |

Every ADMIN belongs to exactly one learning center (`users.center_id`), set by SUPERADMIN (`POST /users` with `role: ADMIN` requires `centerId`; `PATCH /users/:id { centerId }` moves it). For an ADMIN:

- `GET /stats/overview` always returns its own center (`?centerId` is ignored); `GET /stats/centers/:id` and `GET /stats/students/:id` work only for its center;
- `GET /centers` lists only its center; `GET /centers/:id` and `/centers/:id/teachers|students|admins` return 403 for other centers;
- `POST|PATCH|DELETE /centers` are SUPERADMIN only, and only SUPERADMIN can change, block or delete an ADMIN;
- an ADMIN without a center gets 403 on statistics and centers.

The center is read from the database on every request, so a new center applies without logging in again. A TEACHER sees only the students of its own center (same `centerId`).

| Resources | Read | Write |
|---|---|---|
| languages, dictionaries, parts-of-speech, domains, words (`GET /`, `GET /:id`, `GET /words/:id/full`) | public | ADMIN, TEACHER |
| other dictionary resources | any signed-in user | ADMIN, TEACHER |
| users | ADMIN | ADMIN |
| centers, stats (except `/stats/me`, `/stats/teachers/me`) | SUPERADMIN; ADMIN own center only | SUPERADMIN |
| roles, permissions, phone-numbers, students, teachers | ADMIN | ADMIN |
| word-list-categories, word-lists, progress | own data only | own data only |

## Rating rule

Changing a word status with `PUT /progress/:wordId`:

- moving to `learning` gives **+2**, moving to `mastered` gives **+10**;
- points are given only the first time a user reaches that status for that word (repeating `learning → mastered → learning → mastered` does not add points again);
- nothing is subtracted when a word goes back to `new` or `learning`.

Each change is saved as a `StudyEvent` (`fromStatus`, `toStatus`, `createdAt`); stats and streaks are built from these events. The rating is stored in `students.rating`.

## Statistics

- `GET /stats/overview?centerId=&dictionaryId=&from=&to=` (ADMIN). Default period: last 30 days, max one year.
- `GET /stats/centers/:id` (ADMIN).
- `GET /stats/me` (any signed-in user): rating, rank in center, status counts, streak, last 30 days, lists, last studied words.
- `GET /stats/teachers/me`, `GET /stats/teachers/me/students` (TEACHER).
- `GET /stats/students/:id` (ADMIN; TEACHER only for students of its center).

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
- `GET|POST /word-lists/:id/items`, `DELETE /word-lists/:id/items/:wordId`, `PUT /word-lists/:id/order` (`{ wordIds }`)
- `GET /system-word-lists?dictionaryId=`, `GET /system-word-lists/:listId`, `POST /word-lists/:id/copy` (see below)
- `GET /progress`, `GET|PUT|DELETE /progress/:wordId`
- `GET /words?sort=newest` orders by `createdAt`
- `PATCH /users/:id/active` (`{ isActive }`), `POST /users/:id/reset-password` (`{ newPassword }`), `GET /users?centerId=&role=&search=`
- `GET /centers/:id/teachers|students|admins?search=&page=&limit=` (an ADMIN may be attached to a center). `DELETE /centers/:id` returns 409 while the center has users

## System word lists

Ready-made lists that SUPERADMIN/ADMIN prepare for everyone. They are stored in the same tables as personal lists:

- `word_list_categories.is_system = true` and `user_id = NULL` (a CHECK constraint keeps "system ⇔ no owner"). System categories also have `slug` (unique), `icon` and `cefr_level`.
- `word_lists.is_published`: unpublished lists are hidden from users. `word_lists.slug` is unique, `word_lists.source_list_id` points from a user's copy to the system list it came from (`SET NULL` when the system list is deleted, so copies stay).

Everything requires a JWT (no token → 401); there are no public routes.

| Route | Who | What |
|---|---|---|
| `GET /system-word-lists?dictionaryId=` | any logged-in user | system categories with their published lists |
| `GET /system-word-lists/:listId` | any logged-in user | list with words, the user's status for each word (`UserWordProgress`), progress `{ total, learning, mastered }` and `copiedListId` |
| `POST /word-lists/:id/copy` | any logged-in user | copies a published system list into the user's own category "Tayyor ro'yxatlardan". Copying again returns the existing copy (200, not 409) |
| `/word-list-categories`, `/word-lists` (CRUD) | SUPERADMIN/ADMIN for system records | `GET /word-list-categories?isSystem=true`, `POST` with `isSystem: true`. Other users only ever see and change their own records |

`GET /word-lists` without `categoryId` returns only the user's own lists, so system lists never mix with personal ones.

### Seed

Run order on a fresh database:

```bash
pnpm prisma migrate deploy            # includes 20261218130000_system_word_lists
pnpm prisma db seed                   # creates the "English - Uzbek" dictionary
pnpm seed:system-lists --dry-run      # prints what would be created, changes nothing
pnpm seed:system-lists
```

The seed works only with the EN-UZ dictionary (source `en`, target `uz`) and stops if it is missing. It is idempotent: categories and lists are found by `slug`, words by `(dictionary, part of speech, normalized value)`. Existing words are linked as they are; missing words are created with one meaning (with `cefrLevel`), translations and an optional example. Nothing is deleted and existing words, categories and lists are never changed. Running it twice creates nothing new.

### JSON format

One file per category in `prisma/data/system-lists/*.json` (files are read in name order):

```json
{
  "slug": "animals",
  "title": "Hayvonlar",
  "icon": "🐾",
  "cefrLevel": "a1",
  "position": 2,
  "description": "Uy va yovvoyi hayvonlar, qushlar",
  "lists": [
    {
      "slug": "pets-and-farm-animals",
      "title": "Uy hayvonlari",
      "description": "Uyda va fermada yashaydigan hayvonlar",
      "words": [
        { "value": "dog", "pos": "noun", "uz": "it", "meaning": "an animal kept as a pet", "example": "The dog is sleeping." },
        { "value": "hen", "pos": "noun", "uz": "makiyon tovuq", "meaning": "a female chicken", "review": true }
      ]
    }
  ]
}
```

- `pos`: `noun`, `verb`, `adjective`, `adverb`, `pronoun`, `numeral`, `preposition`, `conjunction`, `interjection`, `determiner`, `phrase` (missing English parts of speech are created).
- `uz`: one translation or an array of them; `example` is optional.
- `review: true` marks a translation that a person should check. The seed prints these words at the end.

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
prisma/                   schema.prisma, migrations, seed.ts, seed-system-lists.ts, data/system-lists/*.json
generated/prisma/         Prisma client (git-ignored)
```
