# Decisions

| # | Decision |
|---|---|
| D1 | Stack: NestJS 11, Prisma 7.10 (`prisma-client` generator, output `generated/prisma`, `@prisma/adapter-pg`), PostgreSQL, TypeScript 5.9. The code style follows the user's MarketPlace project. |
| D2 | Roles: `users.role` column with the `Roles` enum (SUPERADMIN, ADMIN, TEACHER, STUDENT), default STUDENT, added in migration `20261206150000_add_user_role`. The JWT holds `{ sub, role }`. The `roles` / `permissions` tables stay as plain CRUD and are not used by the guards. |
| D3 | The SUPERADMIN is created on startup by `PrismaService` when none exists. If a user with `SUPERADMIN_USERNAME` already exists, it is promoted and its password is set from the env. |
| D4 | Auth: signup (STUDENT with a student profile), signin, me. One access token, bcrypt passwords. No refresh tokens. |
| D5 | Access: content reads for any signed-in user, content writes for ADMIN and TEACHER; users, roles, permissions, phone numbers, students and teachers for ADMIN; word lists and progress are always scoped to the current user. |
| D6 | Each table is its own module (for example words, meanings and translations are separate modules) because that is what `nest g resource` produces. |
| D7 | `normalizedValue` is `value.trim().toLowerCase()`. `dictionaries.word_count`, `word_lists.word_count`, `word_list_categories.word_count` and `list_count` are updated in the same transaction when words, lists or items are added or removed. Deleting a word does not update word-list counters. |
| D8 | No search module and no file upload; `audio` and `profile_image` are plain text (URL) fields. |
| D9 | No Docker, no automated tests (user decision). |
