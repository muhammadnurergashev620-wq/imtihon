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
- `GET /stats/me` (any signed-in user): rating, rank in center, status counts, streak, last 30 days, lists, last studied words and games (`games`: played, best per game, last 5).
- `GET /stats/teachers/me`, `GET /stats/teachers/me/students` (TEACHER). `liveGames`: finished live games and the average share of right answers.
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

## Games

Four games in the user panel (`/games`), for signed-in STUDENT and TEACHER users. Blitz and "Men kimman?" are played in the browser and only the result is sent to the server. The live game ("Jonli bellashuv") and the archer duel ("Kamonchilar dueli") run on the server over Socket.IO.

### Word source

- **Lists**: any mix of published system lists, own lists and "Xatolarim". **Levels**: A1–C2, taken from the word's first meaning (`meanings.cefr_level`). Words without a level are not used.
- Only words with a translation are used. Minimum pool: Blitz 4, "Men kimman?" 1 per round, duel = question count (only words with a definition).
- Options: 1 right and 3 wrong ones. Wrong options come from the same part of speech in the pool first, then the rest of the pool, then random dictionary words. Other translations of the right word never appear as wrong options.

### Learning and rating

Every answer goes through `LearningService.answer`:

- a right answer moves `new → learning` and adds 1 to `correct_streak`; at 3 right answers in a row the word becomes `mastered`;
- a wrong answer sets the streak to 0, and `mastered` goes back to `learning`;
- each change is a `StudyEvent` with the usual first-time points (+2 / +10);
- a wrong answer puts the word into the "Xatolarim" list (category "Xatolarim", `word_lists.is_mistakes`); 3 right answers in a row take it out.

Game rating: **+1 per 100 points, at most +30 per game**, for students only. Live games give no game rating, but their answers still update learning.

### Scoring

| Game | Score |
|------|-------|
| Blitz | 100 × combo multiplier per right answer. The multiplier is x2 from a 3 combo, x3 from 6, x4 from 10, x5 from 15 |
| Men kimman? | Points of the last opened clue: definition 100, part of speech + level + letters 80, example 60, first letter 40, translation 20 |
| Live | 500 + 500 × time left share, +100 at a 3 streak, +200 at a 5 streak, at most 1000 per question |

The server does not see the game itself. `POST /games/results` recomputes the highest possible score from the answers and returns 400 if the client sent more.

### Endpoints

- `GET /games/sources`: ready categories with published lists, own lists and "Xatolarim"
- `GET /games/words?listIds=1,2|levels=a1,b1&count=60&needDefinition=true`: `{ dictionaryId, words, extras }`
- `GET /games/pool-size?...`: `{ count }`
- `POST /games/results`: `{ game, score, durationSec, settings, answers: [{ wordId, isCorrect }] }`. Returns `{ result, isRecord, previousBest, ratingAdded }`
- `GET /games/results/me?game=`: recent games, best score per game and today's total
- `GET /games/leaderboard?game=&period=week|all`: best score per player, own center (or everybody without a center), top 10 + own place
- `GET /games/mistakes`, `POST /games/mistakes/save` (`{ wordIds, title }`, creates a new list)
- `POST /live-games` (TEACHER): `{ wordListIds, questionCount (0 = all, up to 100), secondsPerQuestion: 10|15|20|30, direction, title? }`. Own lists only; returns `{ id, code, questionCount }`
- `GET /live-games/mine` (TEACHER), `POST /live-games/:id/replay` (TEACHER, new code), `GET /live-games/:id/results` (host or player)

### Live game socket (`/live` namespace)

The client connects to `http://<api-host>/live` with `auth: { token }` (the same JWT). A bad token gets `auth:error` and is disconnected. Every client event gets an ack `{ ok: true, ... }` or `{ ok: false, error }`.

| Client → server | Who | Body |
|-----------------|-----|------|
| `host:join` | teacher | `{ gameId }`. Returns the full state (also after a reload) |
| `host:start`, `host:next`, `host:end` | teacher | Start needs at least 1 player. `host:end` in the lobby cancels the game |
| `host:kick` | teacher | `{ userId }` |
| `player:join` | student | `{ code }`. Returns the full state. "Bunday o'yin topilmadi" / "O'yin boshlangan" |
| `player:answer` | student | `{ index, option }`. Only the first answer counts; answers after the time are refused |
| `player:leave` | student | |

| Server → client | Payload |
|-----------------|---------|
| `lobby:update` | `{ gameId, code, title, players: [{ userId, name, online }] }` |
| `game:started` | `{ total }` |
| `question:show` | `{ index, total, prompt, partOfSpeech, options, seconds, endsAt, serverNow }` (no answer) |
| `question:progress` (host) | `{ answered, total, counts }` |
| `question:reveal` | `{ index, correctIndex, correctText, counts, top5, isLast }` |
| `player:result` (each player) | `{ answered, isCorrect, points, score, rank, players, gapToNext }` |
| `game:finished` | `{ gameId, table, total }` |
| `game:cancelled` | `{ reason }` |
| `player:kicked`, `session:replaced` | `{}` |

Rules:

- Timing is done on the server. The question closes when the time ends or when every player has answered.
- An unused lobby is cancelled after 30 minutes. A host who drops has 2 minutes to come back, otherwise the game is cancelled. A player who drops has 30 seconds in the lobby, and stays in a running game.
- Opening the game on a second device drops the first one (`session:replaced`).
- At the end the game, players and every answer (unanswered ones included) are saved to `live_games`, `live_game_players` and `live_game_answers`.

**Limit:** running games live in the memory of one server process (`LiveGamesStore`). A restart loses running games, and the API cannot be run as several instances behind a load balancer without moving this state to a shared store (Redis adapter + shared state).

## Kamonchilar dueli (`/duel` namespace)

A 1-on-1 game: answer the word question, then aim at the opponent and shoot. Code: `src/modules/duel/`.

### Rules

- Each player has **10 hearts**. Head hit −2, body hit −1, miss 0.
- Questions: 10, 15 (default) or 20; time per question 8, 12 (default) or 15 s. Ranked: 15 × 12 s, rule "first", the server's level.
- Answer rule (room host chooses): **first** — the first right answer shoots, a wrong answer locks that player for the round; **both** — everyone who is right shoots, arrows fly at the same time (aiming starts after the answer phase). Time out → nobody shoots.
- A player at 0 hearts loses. When the questions end, more hearts wins. Equal hearts → up to 5 **golden questions** (always rule "first"): a hit wins, a miss goes on; after 5 it is a draw.
- Ranked words: the server level (the word's first meaning), one sequence for both players. Wrong options: same level first, then the dictionary with the same part of speech.

### Aiming

- Aiming lasts at most 4 s and starts 700 ms after `aim:start` (`startAt`). Not releasing is a miss.
- The crosshair path is a deterministic function of `{ seed, speed }` (server sends them). Same file on both sides — change both:
  - backend `src/modules/duel/duel-aim.ts`
  - frontend `tilmoch-user/src/features/games/duel/duelAim.ts`
- Path: a "breathing spiral". Distance from the centre is `46·|cos(pulse·t)|`, the angle turns with `spin·t`; `t = ms/1000·speed`, `pulse` and `spin` depend on the seed. Zones by distance: head ≤ r₁, body ≤ r₂ (target radius 50).
- Levels: A1 speed 1.0, head 10, body 24 … C2 speed 1.9, head 6, body 16 (`AIM_LEVELS`). Random release hits ≈35 % at A1, ≈23 % at C2; with timing a head shot is always possible.
- `aim:release { t }`: the client sends its `t` (ms from `startAt`). The server uses it only if it is within **±120 ms** of its own measurement, otherwise its own. A forged `t` therefore cannot pick a better moment. The server computes the zone.

### Modes and trophies

- **Do'st bilan**: room with settings, 6-digit code, link `/games/duel?room=CODE`. Both press "Tayyorman". Room closes after 10 minutes without a start. Errors: "Bunday xona topilmadi", "Xona to'lgan", "O'zingiz bilan o'ynay olmaysiz". No trophies.
- **Daraja serverlari** A1–C2: available when the level has at least 15 words. One queue per user, FIFO per level, never with yourself, the last 2 opponents are skipped if someone else waits.
- **Bot bilan mashq**: the bot answers right with probability A1 55 %, A2 62 %, B1 70 %, B2 78 %, C1 85 %, C2 90 % after 2–9 s and aims with matching accuracy. No trophies, no wins/losses.
- Trophies only for **ranked** matches against a person: win +25, loss −15 (never below 0), draw 0. Leaving (30 s without reconnect) or "Taslim bo'lish" is a loss.
- Friend and ranked matches count in wins/losses/draws and hit accuracy (`duel_stats`). Duels do not add game rating. Every human answer (practice too) goes through `LearningService.answer`, so wrong words go to "Xatolarim".
- Weekly leaderboard = trophies won by ranked matches in the last 7 days; all time = `duel_stats.trophies`.

### REST (JWT, STUDENT and TEACHER)

- `GET /duel/servers`: `[{ level, title, onlineCount, searchingCount, wordCount, available }]`
- `GET /duel/me`: `{ trophies, wins, losses, draws, winRate, shots, hits, accuracy, recent (last 5) }`
- `GET /duel/leaderboard?period=week|all`: `{ period, top (10), me }`
- `GET /duel/matches/:id`: a finished match with rounds and shots (participants only)

### Socket

Connect to `http://<api-host>/duel` with `auth: { token }`. Blocked users and other roles get `auth:error`. Every event has an ack `{ ok, error? }`. At most 10 events per second per user.

| Client → server | Body |
|-----------------|------|
| `duel:state` | — returns `{ userId, match, room, queue }` (after reload / reconnect) |
| `server:join`, `server:leave` | `{ level }` — online presence |
| `queue:join`, `queue:leave` | `{ level }` — returns `{ queued, since, serverNow }` |
| `queue:practice` | `{ level }` |
| `room:create` | `{ settings: { source, direction, questionCount, seconds, answerRule } }` → `{ room }` |
| `room:join` | `{ code }` → `{ room }` |
| `room:ready`, `room:leave` | — |
| `round:answer` | `{ index, option }` → `{ isCorrect }`. Only the first answer counts, late ones are refused |
| `aim:release` | `{ t }` |
| `match:forfeit`, `rematch:offer` | — |

| Server → client | Payload |
|-----------------|---------|
| `room:update`, `room:closed` | room / `{ reason }` |
| `match:found` | match state (players, settings, mode, level) |
| `match:start` | `{ startsIn: 3000 }` |
| `round:question` | `{ index, number, total, golden, prompt, partOfSpeech, options, seconds, endsAt, serverNow }` (no answer) |
| `round:locked` | `{ userId }` — wrong answer |
| `round:winner` | `{ index, shooterIds }` |
| `aim:start` (shooter) | `{ seed, speed, startAt, zones, durationMs, serverNow }` |
| `aim:wait` (others) | `{ shooterIds }` — shows "Raqib mo'ljallamoqda" |
| `shot:result` | `{ index, shots: [{ shooterId, targetId, zone, damage, point, aimMs, released }], hp }` |
| `round:end` | `{ correctIndex, correctText, hp }` |
| `round:golden` | — |
| `match:end` | `{ matchId, mode, winnerId, reason, players (hp, stats), trophyChange, mistakes }` |
| `rematch:offer` | `{ from }` |
| `opponent:offline`, `opponent:online`, `session:replaced`, `match:error` | |

- A dropped player has 30 s to reconnect (`duel:state` restores the match); then the opponent wins. A second device drops the first.
- "Revansh": both players send `rematch:offer` within 60 s → a new match with the same settings.
- Saved at the end: `duel_matches` (settings, hearts, trophies, summary), `duel_rounds`, `duel_shots` (bot shots with `shooter_id = null`; a bot win has `winner_id = null` and `summary.botWon = true`), `duel_stats`.

**Limit:** like the live game, rooms, queues and running matches live in the memory of **one** process (`DuelStore`). A restart loses them, and the API cannot run as several instances without a shared store (Redis adapter + shared state).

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
