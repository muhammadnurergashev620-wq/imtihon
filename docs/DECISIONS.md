# Decisions

Choices made without asking, as allowed by the brief. Each entry says what was decided and why.

## Source of truth and stack

| # | Decision | Reason |
|---|---|---|
| D1 | No `docs/schema.dbml` was provided. Section 3 of the brief is the source of truth, and the `ASSUMPTION` items there are used as written. | Confirmed with the user. |
| D2 | NestJS **11** instead of 12. | NestJS 12 ships ESM-only (`"type": "module"`), which conflicts with Jest/ts-jest and Prisma's CJS client output. The brief allows "11 (or current stable)". |
| D3 | TypeScript **5.9** pinned (`~5.9.3`). | `typescript@latest` is 7.x (native compiler), which is not yet supported by ts-jest, the Nest CLI or typescript-eslint. |
| D4 | Prisma **7.10.1** pinned (`~7.10.1`) with the `prisma-client` generator, `moduleFormat = "cjs"`, output `src/generated/prisma` (git-ignored). The datasource URL lives in `prisma.config.ts`, and the client uses `@prisma/adapter-pg`. | Prisma 7 API. `postinstall` runs `prisma generate`. |
| D5 | **No Docker.** The project uses a local PostgreSQL (18) through `DATABASE_URL`; `lexicon_dev` and `lexicon_test` are created once by hand (README). `docker-compose.yml` and the Dockerfile were removed. | User decision (Docker is not needed in this project). |
| D6 | The global prefix is `/api` with URI versioning (`v1`), so routes are `/api/v1/...` and Swagger is at `/api/docs`. | Matches the brief. |
| D7 | **No automated tests.** Unit and e2e test suites were written, then removed together with Jest/Supertest. | User decision (tests are not needed in this project). Lint, type-check, build and a manual smoke run against a real database are the checks. |

## Schema

| # | Decision |
|---|---|
| S1 | Prisma enum names: `CefrLevel`, `LearningStatus`, `Gender`, `ThesaurusRelationType`. They map to the snake_case Postgres types `cefr_level`, `learning_status`, `gender` and `thesaurus_relation_type`. |
| S2 | `properties.categoryId` is stored as `category_id`, as the brief instructs. |
| S3 | Added table `refresh_tokens(id, user_id, token_hash UNIQUE, expires_at, revoked_at, created_at)`. This is the only extra table. |
| S4 | Composite uniques: `permissions(resource, action)`, `parts_of_speech(language_id, title)`, `words(dictionary_id, part_of_speech_id, normalized_value)`, `relation_rules(language_id, source_pos, target_pos, relation_type)`, `property_categories(language_id, title)`, `properties(category_id, value)`, `pronunciation_categories(language_id, title)`, `phone_numbers(user_id, phone_number)`. |
| S5 | B-tree indexes on every FK and every `normalized_value`. GIN `gin_trgm_ops` indexes on `words`, `translations`, `collocations` and `meanings.normalized_value` are added through raw SQL in the init migration. |
| S6 | CHECK constraints in the migration: a permission cannot be both teacher-only and student-only, no self relation in `meaning_relations`, and counters are never negative. These are constraints only; no columns change. |
| S7 | `onDelete` **Restrict**: languages (from dictionaries, POS, categories, domains and rules), dictionaries (from words and word_list_categories), parts of speech (from words), pronunciation_categories (from pronunciations), property_categories (from properties), and `domains.parent_id`. Deleting a referenced row returns 409. |
| S8 | `onDelete` **Cascade**: owned children (user → phones, profiles, tokens, roles, overrides, lists, progress; word → meanings, pronunciations, translations, list items, progress; meaning → translations, examples, collocations, joins, relations; category → lists → items), all join tables, and `word_list_categories.parent_id`, because a user's own sub-folders go with the folder. |
| S9 | `translations.dictionary_id` cascades from the dictionary. In practice this cannot fire, because a dictionary that has words is restricted. |
| S10 | `relation_rules` POS FKs cascade: removing a POS removes the rules that mention it. Rules are configuration, not data. |
| S11 | `domains.parent_id` uses Restrict, so a domain with children cannot be deleted. Domains are shared lookup data, and silently losing a subtree would be surprising. |

## Business rules

| # | Decision |
|---|---|
| B1 | `normalize()` applies NFKC, unifies apostrophe variants (`ʻ ʼ ‘ ’ ‛ ´ ` ′ ＇` → `'`), collapses whitespace, trims and lowercases. Only the server writes `normalized_value`. `meanings.normalized_value` is filled too. |
| B2 | Rule 3 also covers changes. A dictionary's `source_language_id` cannot change once it has words (409). The `languageId` of a POS, category or domain is immutable. A word's POS cannot change while its meanings have properties or relations (409). |
| B3 | `words.dictionary_id` and `translations.meaning_id` are immutable. Translations are created under `/meanings/:id/translations`, and the word and dictionary are derived from the meaning. |
| B4 | Rule 5: assigning a property requires a `pos_property_categories` link between the word's POS and the property's category. That link already guarantees the same language. Two more operations are refused while data depends on them: unlinking a category that meanings use (409), and switching a category to mutually exclusive while some meaning has two of its properties (409). Concurrent exclusive assignments are serialised with `SELECT … FOR UPDATE` on the meaning. |
| B5 | Rule 6: both meanings must be in the same language (the source language of their dictionaries). A rule must match the **requested** direction `(lang, sourcePOS, targetPOS, type)`. The inverse row is then stored automatically and needs no rule of its own. Deleting removes both rows. Deleting a rule keeps existing relations. |
| B6 | Rule 7: on a move, the node is appended at the end of its new siblings. |
| B7 | Rule 8: category `list_count` and `word_count` include **direct lists only** (ASSUMPTION from the brief). Moving a list moves its count. Deleting a word first decrements every affected list and category in the same transaction. Deleting a category cascades, and its parent's counts do not change because they only count direct lists. `pnpm counters:recalculate` recomputes everything. |
| B8 | Rule 10: `reorder` endpoints take the full ordered list of sibling ids and reject missing, foreign or duplicate ids (400). Positions are rewritten as 1..n in one transaction. Items are reordered by word id. |
| B9 | Rule 11: effective permissions are the union of role permissions, then `is_allowed=false` overrides remove and `true` overrides add, then teacher-only and student-only permissions are dropped for users without the matching profile. They are loaded on every request, so changes apply immediately. |
| B10 | Rule 12: the owner may always act on their own word lists, progress, profile and phones (given the base permission `word-lists:manage` or `progress:manage`). Acting on someone else's needs `word-lists:manage-any`, `progress:manage-any`, `users:read` or `users:update`. Nested ids are checked against the parent in the URL, so a phone id must belong to `:userId`. |
| B11 | Rule 13: Prisma global `omit` hides `users.password` and `refresh_tokens.token_hash`. Only login and change-password opt back in. |
| B12 | Dictionary visibility: users without `dictionaries:read-inactive` see only active dictionaries **and their content** (words, meanings, search, full view). Hidden resources return 404, not 403. |

## Access control (ASSUMPTION)

- Permissions are `resource:action` strings defined in `permission-catalog.ts` and seeded. Content resources are grouped: `words:*` covers meanings, translations, examples, collocations and meaning properties. Assigning a domain to a meaning needs `words:update`.
- **admin** gets every permission in the catalog. It is a normal role, so a permission created later through the API must be attached to admin explicitly.
- **teacher** gets all content reads and writes, `dictionaries:read-inactive`, `files:upload-audio`, `students:read`, `students:update`, `users:read`, and its own lists and progress.
- **student** gets content reads, its own lists and progress, and `files:upload-image`.
- Registration creates a user with a student profile (rating 0) and the `student` role.
- No seeded permission is teacher-only or student-only. The flags are fully supported and tested.

## Auth

- Access token: JWT HS256, `JWT_ACCESS_TTL` (default 15 min), payload `{ sub, username }`.
- Refresh token: 256-bit random, base64url, only its SHA-256 is stored, TTL `REFRESH_TOKEN_TTL_DAYS`. Every refresh rotates the token. Reusing a revoked token revokes all of the user's tokens. Logout revokes one token, and change-password revokes all of them.
- Passwords use argon2id (m=19 MiB, t=2, p=1). Login with an unknown username still runs a hash, to equalise timing.
- `/auth/register|login|refresh|change-password` are limited to 10 requests/min per IP. Everything else uses `THROTTLE_LIMIT` per `THROTTLE_TTL_MS`. Throttling is disabled when `NODE_ENV=test`.

## API

- Lists return `{ data, meta: { page, limit, total, totalPages } }`, with `limit` capped at 100. `sortBy` is whitelisted per endpoint, and `order` is `asc|desc`.
- Small child collections (a word's meanings, a meaning's translations, examples and collocations, list items, roles of a user) are returned as plain arrays. They are bounded and ordered by position.
- Join tables use `PUT /parent/:id/child/:childId` (idempotent assign) and `DELETE` (remove).
- Uploads: `POST /files/images` (JPEG/PNG/WebP, `MAX_IMAGE_SIZE_MB`) and `POST /files/audio` (MP3/OGG/WAV/M4A/WebM, `MAX_AUDIO_SIZE_MB`). The type is detected from magic bytes, not from the client's MIME type, and names are generated UUIDs. Files are served from `/uploads/...`. `pronunciations.audio` only accepts paths of the form `/uploads/audio/<name>.<ext>`.
- Search: one raw SQL query each for words and translations, ranked exact → prefix (`LIKE 'q%'`, escaped) → trigram (`%` operator, default threshold 0.3), then by similarity. Each hit carries `match: exact|prefix|fuzzy`.
