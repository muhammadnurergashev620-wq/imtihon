# Lexicon API — Implementation Plan

Multilingual dictionary and vocabulary learning REST API.
Stack: NestJS 11, Prisma 7 (driver adapter `@prisma/adapter-pg`), PostgreSQL, JWT.

Base path: `/api/v1`. Swagger: `/api/docs`. Health: `/api/v1/health`.

## Modules

| Module | Tables | Responsibility |
|---|---|---|
| `auth` | refresh_tokens | register (student), login, refresh (rotation + reuse detection), logout, me, change password |
| `users` | users, phone_numbers, students, teachers | user CRUD, own profile, phone numbers, student/teacher profiles |
| `access-control` | roles, permissions, role_permissions, user_roles, user_permissions | RBAC, effective permission resolution, guards |
| `languages` | languages | CRUD |
| `dictionaries` | dictionaries | CRUD, language validation, active filter |
| `grammar` | parts_of_speech, property_categories, properties, pos_property_categories | CRUD, POS ↔ category links |
| `words` | words, meanings, translations, examples, collocations, meaning_properties | word content, `/words/:id/full` |
| `pronunciations` | pronunciation_categories, pronunciations | CRUD |
| `domains` | domains, meaning_domains | domain tree, meaning assignment |
| `thesaurus` | meaning_relations, relation_rules | rule-checked relations with symmetric/inverse maintenance |
| `word-lists` | word_list_categories, word_lists, word_list_items | per-user learning lists with counters |
| `progress` | user_word_progress | per-user learning status |
| `search` | — | exact → prefix → trigram search over words and translations |
| `files` | — | audio/image upload behind `StorageService` |
| `health` | — | terminus DB ping |

## Endpoints (summary)

Auth (`/auth`): `POST register`, `POST login`, `POST refresh`, `POST logout`, `GET me`, `POST change-password`.

Users: `GET/POST /users`, `GET/PATCH/DELETE /users/:id`, `PATCH /users/me`,
`GET/POST /users/:userId/phone-numbers`, `PATCH/DELETE /users/:userId/phone-numbers/:id`,
`GET/POST /students`, `GET/PATCH/DELETE /students/:userId`, same for `/teachers`.

Access control: CRUD `/roles`, `/permissions`;
`PUT/DELETE /roles/:id/permissions/:permissionId`;
`GET /users/:userId/roles`, `PUT/DELETE /users/:userId/roles/:roleId`;
`GET /users/:userId/permissions` (overrides), `PUT/DELETE /users/:userId/permissions/:permissionId`;
`GET /users/:userId/effective-permissions`.

Languages, dictionaries: CRUD.

Grammar: CRUD `/parts-of-speech` (+ `POST /parts-of-speech/reorder`),
`PUT/DELETE /parts-of-speech/:id/property-categories/:categoryId`,
CRUD `/property-categories` (+ reorder), CRUD `/properties` (+ reorder).

Words: CRUD `/words`, `GET /words/:id/full`;
`GET/POST /words/:wordId/meanings`, `GET/PATCH/DELETE /meanings/:id`, `POST /words/:wordId/meanings/reorder`;
`GET/POST /meanings/:meaningId/translations`, `GET/PATCH/DELETE /translations/:id`, reorder;
`GET/POST /meanings/:meaningId/examples`, `GET/PATCH/DELETE /examples/:id`;
`GET/POST /meanings/:meaningId/collocations`, `GET/PATCH/DELETE /collocations/:id`, reorder;
`GET /meanings/:meaningId/properties`, `PUT/DELETE /meanings/:meaningId/properties/:propertyId`.

Pronunciations: CRUD `/pronunciation-categories` (+ reorder), CRUD `/pronunciations`.

Domains: CRUD `/domains` (+ reorder), `GET /meanings/:meaningId/domains`, `PUT/DELETE /meanings/:meaningId/domains/:domainId`.

Thesaurus: CRUD `/relation-rules`; `GET/POST /meanings/:meaningId/relations`, `DELETE /meanings/:meaningId/relations/:targetMeaningId/:type`.

Word lists: CRUD `/word-list-categories` (+ reorder), CRUD `/word-lists` (+ reorder),
`GET/POST /word-lists/:id/items`, `DELETE /word-lists/:id/items/:wordId`, `POST /word-lists/:id/items/reorder`.

Progress: `GET /progress`, `GET /progress/summary`, `PUT /progress/:wordId`, `DELETE /progress/:wordId` (own);
`GET /users/:userId/progress`, `PUT/DELETE /users/:userId/progress/:wordId` (with `progress:manage-any`).

Search: `GET /search?q=&dictionaryId=`. Files: `POST /files/audio`, `POST /files/images`. Health: `GET /health`.

## Business rules → where enforced

| # | Rule | Location |
|---|---|---|
| 1 | normalized_value from shared `normalize()` | `common/utils/normalize.ts`, all services writing `normalizedValue` |
| 2 | dictionary languages exist; monolingual allowed | `DictionariesService` |
| 3 | POS / pronunciation category / property category / domain language = dictionary source language | `WordsService`, `PronunciationsService`, `MeaningPropertiesService`, `MeaningDomainsService` |
| 4 | translation derives dictionary/word from meaning | `TranslationsService` |
| 5 | meaning properties: category linked to POS; mutually exclusive categories | `MeaningPropertiesService` |
| 6 | relations: matching rule, no self, symmetric/inverse maintenance | `ThesaurusService` |
| 7 | trees: same scope, no cycles | `common/utils/tree.ts`, `DomainsService`, `WordListCategoriesService` |
| 8 | counters updated in same transaction; recalc script | `common/utils/counters.ts`, `prisma/recalculate-counters.ts` |
| 9 | list item word in category's dictionary | `WordListsService` |
| 10 | position append + transactional reorder | `common/utils/position.ts` |
| 11 | effective permissions with overrides and profile restrictions | `AccessControlService` |
| 12 | ownership checks | `OwnershipService` helpers in each owned module |
| 13 | never return hashes | Prisma global `omit` + DTO responses |

## Phases

1. Scaffold, config, Prisma schema, first migration, health, error handling
2. Auth, users, access control
3. Languages, dictionaries, grammar
4. Words and all word content, pronunciations, uploads
5. Domains, thesaurus
6. Word lists, progress
7. Search, demo seed (uz, en, ru; one en→uz dictionary), README

Each phase ends with: `pnpm lint && pnpm typecheck && pnpm build`, then a commit. The project has no automated tests (user decision, see DECISIONS D7).
