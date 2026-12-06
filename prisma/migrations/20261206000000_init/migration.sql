-- CreateEnum
CREATE TYPE "cefr_level" AS ENUM ('a1', 'a2', 'b1', 'b2', 'c1', 'c2');

-- CreateEnum
CREATE TYPE "learning_status" AS ENUM ('new', 'learning', 'mastered');

-- CreateEnum
CREATE TYPE "gender" AS ENUM ('male', 'female');

-- CreateEnum
CREATE TYPE "thesaurus_relation_type" AS ENUM ('synonym', 'antonym', 'hypernym', 'hyponym', 'meronym', 'holonym');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(64) NOT NULL,
    "first_name" VARCHAR(32) NOT NULL,
    "last_name" VARCHAR(32) NOT NULL,
    "profile_image" VARCHAR(256),
    "gender" "gender" NOT NULL,
    "birth_date" DATE NOT NULL,
    "password" VARCHAR(128) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phone_numbers" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "phone_number" VARCHAR(32) NOT NULL,

    CONSTRAINT "phone_numbers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students" (
    "user_id" INTEGER NOT NULL,
    "rating" INTEGER NOT NULL,

    CONSTRAINT "students_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "teachers" (
    "user_id" INTEGER NOT NULL,
    "resume" TEXT,
    "years_of_experience" INTEGER NOT NULL,
    "is_head_teacher" BOOLEAN NOT NULL,

    CONSTRAINT "teachers_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(128) NOT NULL,
    "description" VARCHAR,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" SERIAL NOT NULL,
    "resource" VARCHAR(32) NOT NULL,
    "action" VARCHAR(32) NOT NULL,
    "description" VARCHAR,
    "is_teacher_only" BOOLEAN NOT NULL,
    "is_student_only" BOOLEAN NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "user_permissions" (
    "user_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "is_allowed" BOOLEAN NOT NULL,

    CONSTRAINT "user_permissions_pkey" PRIMARY KEY ("user_id","permission_id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "languages" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(64) NOT NULL,
    "native_title" VARCHAR(64) NOT NULL,
    "short_code" VARCHAR(8) NOT NULL,
    "is_rtl" BOOLEAN NOT NULL,

    CONSTRAINT "languages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dictionaries" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(128) NOT NULL,
    "description" VARCHAR,
    "source_language_id" INTEGER NOT NULL,
    "target_language_id" INTEGER NOT NULL,
    "word_count" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL,

    CONSTRAINT "dictionaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parts_of_speech" (
    "id" SERIAL NOT NULL,
    "language_id" INTEGER NOT NULL,
    "title" VARCHAR(64) NOT NULL,
    "short_title" VARCHAR(16),
    "description" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "parts_of_speech_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "words" (
    "id" SERIAL NOT NULL,
    "dictionary_id" INTEGER NOT NULL,
    "part_of_speech_id" INTEGER NOT NULL,
    "value" VARCHAR(128) NOT NULL,
    "normalized_value" VARCHAR(128) NOT NULL,

    CONSTRAINT "words_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meanings" (
    "id" SERIAL NOT NULL,
    "word_id" INTEGER NOT NULL,
    "short_value" VARCHAR(128),
    "value" VARCHAR NOT NULL,
    "normalized_value" VARCHAR,
    "notes" TEXT,
    "cefr_level" "cefr_level",
    "position" INTEGER NOT NULL,

    CONSTRAINT "meanings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "translations" (
    "id" SERIAL NOT NULL,
    "dictionary_id" INTEGER NOT NULL,
    "word_id" INTEGER NOT NULL,
    "meaning_id" INTEGER NOT NULL,
    "value" VARCHAR(512) NOT NULL,
    "normalized_value" VARCHAR(512) NOT NULL,
    "notes" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examples" (
    "id" SERIAL NOT NULL,
    "meaning_id" INTEGER NOT NULL,
    "value" TEXT NOT NULL,
    "usage" VARCHAR NOT NULL,

    CONSTRAINT "examples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collocations" (
    "id" SERIAL NOT NULL,
    "meaning_id" INTEGER NOT NULL,
    "value" VARCHAR(256) NOT NULL,
    "normalized_value" VARCHAR(256) NOT NULL,
    "notes" TEXT,
    "position" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "collocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pronunciation_categories" (
    "id" SERIAL NOT NULL,
    "language_id" INTEGER NOT NULL,
    "title" VARCHAR(128) NOT NULL,
    "description" VARCHAR,
    "position" INTEGER NOT NULL,

    CONSTRAINT "pronunciation_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pronunciations" (
    "id" SERIAL NOT NULL,
    "word_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "value" VARCHAR(128) NOT NULL,
    "audio" VARCHAR(256),

    CONSTRAINT "pronunciations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_categories" (
    "id" SERIAL NOT NULL,
    "language_id" INTEGER NOT NULL,
    "title" VARCHAR(64) NOT NULL,
    "description" TEXT,
    "is_mutually_exclusive" BOOLEAN NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "property_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER NOT NULL,
    "value" VARCHAR(64) NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pos_property_categories" (
    "part_of_speech_id" INTEGER NOT NULL,
    "property_category_id" INTEGER NOT NULL,

    CONSTRAINT "pos_property_categories_pkey" PRIMARY KEY ("part_of_speech_id","property_category_id")
);

-- CreateTable
CREATE TABLE "meaning_properties" (
    "meaning_id" INTEGER NOT NULL,
    "property_id" INTEGER NOT NULL,

    CONSTRAINT "meaning_properties_pkey" PRIMARY KEY ("meaning_id","property_id")
);

-- CreateTable
CREATE TABLE "domains" (
    "id" SERIAL NOT NULL,
    "language_id" INTEGER NOT NULL,
    "parent_id" INTEGER,
    "title" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "domains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meaning_domains" (
    "meaning_id" INTEGER NOT NULL,
    "domain_id" INTEGER NOT NULL,

    CONSTRAINT "meaning_domains_pkey" PRIMARY KEY ("meaning_id","domain_id")
);

-- CreateTable
CREATE TABLE "meaning_relations" (
    "source_meaning_id" INTEGER NOT NULL,
    "target_meaning_id" INTEGER NOT NULL,
    "relation_type" "thesaurus_relation_type" NOT NULL,

    CONSTRAINT "meaning_relations_pkey" PRIMARY KEY ("source_meaning_id","target_meaning_id","relation_type")
);

-- CreateTable
CREATE TABLE "relation_rules" (
    "id" SERIAL NOT NULL,
    "language_id" INTEGER NOT NULL,
    "source_part_of_speech_id" INTEGER NOT NULL,
    "target_part_of_speech_id" INTEGER NOT NULL,
    "relation_type" "thesaurus_relation_type" NOT NULL,

    CONSTRAINT "relation_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "word_list_categories" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "dictionary_id" INTEGER NOT NULL,
    "parent_id" INTEGER,
    "title" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "list_count" INTEGER NOT NULL,
    "word_count" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "word_list_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "word_lists" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER NOT NULL,
    "title" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "word_count" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "word_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "word_list_items" (
    "word_list_id" INTEGER NOT NULL,
    "word_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "word_list_items_pkey" PRIMARY KEY ("word_list_id","word_id")
);

-- CreateTable
CREATE TABLE "user_word_progress" (
    "user_id" INTEGER NOT NULL,
    "word_id" INTEGER NOT NULL,
    "status" "learning_status" NOT NULL DEFAULT 'new',

    CONSTRAINT "user_word_progress_pkey" PRIMARY KEY ("user_id","word_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE INDEX "phone_numbers_user_id_idx" ON "phone_numbers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "phone_numbers_user_id_phone_number_key" ON "phone_numbers"("user_id", "phone_number");

-- CreateIndex
CREATE UNIQUE INDEX "roles_title_key" ON "roles"("title");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_resource_action_key" ON "permissions"("resource", "action");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE INDEX "user_roles_role_id_idx" ON "user_roles"("role_id");

-- CreateIndex
CREATE INDEX "user_permissions_permission_id_idx" ON "user_permissions"("permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "languages_title_key" ON "languages"("title");

-- CreateIndex
CREATE UNIQUE INDEX "languages_native_title_key" ON "languages"("native_title");

-- CreateIndex
CREATE UNIQUE INDEX "languages_short_code_key" ON "languages"("short_code");

-- CreateIndex
CREATE INDEX "dictionaries_source_language_id_idx" ON "dictionaries"("source_language_id");

-- CreateIndex
CREATE INDEX "dictionaries_target_language_id_idx" ON "dictionaries"("target_language_id");

-- CreateIndex
CREATE INDEX "parts_of_speech_language_id_idx" ON "parts_of_speech"("language_id");

-- CreateIndex
CREATE UNIQUE INDEX "parts_of_speech_language_id_title_key" ON "parts_of_speech"("language_id", "title");

-- CreateIndex
CREATE INDEX "words_dictionary_id_idx" ON "words"("dictionary_id");

-- CreateIndex
CREATE INDEX "words_part_of_speech_id_idx" ON "words"("part_of_speech_id");

-- CreateIndex
CREATE INDEX "words_normalized_value_idx" ON "words"("normalized_value");

-- CreateIndex
CREATE UNIQUE INDEX "words_dictionary_id_part_of_speech_id_normalized_value_key" ON "words"("dictionary_id", "part_of_speech_id", "normalized_value");

-- CreateIndex
CREATE INDEX "meanings_word_id_idx" ON "meanings"("word_id");

-- CreateIndex
CREATE INDEX "translations_dictionary_id_idx" ON "translations"("dictionary_id");

-- CreateIndex
CREATE INDEX "translations_word_id_idx" ON "translations"("word_id");

-- CreateIndex
CREATE INDEX "translations_meaning_id_idx" ON "translations"("meaning_id");

-- CreateIndex
CREATE INDEX "translations_normalized_value_idx" ON "translations"("normalized_value");

-- CreateIndex
CREATE INDEX "examples_meaning_id_idx" ON "examples"("meaning_id");

-- CreateIndex
CREATE INDEX "collocations_meaning_id_idx" ON "collocations"("meaning_id");

-- CreateIndex
CREATE INDEX "collocations_normalized_value_idx" ON "collocations"("normalized_value");

-- CreateIndex
CREATE INDEX "pronunciation_categories_language_id_idx" ON "pronunciation_categories"("language_id");

-- CreateIndex
CREATE UNIQUE INDEX "pronunciation_categories_language_id_title_key" ON "pronunciation_categories"("language_id", "title");

-- CreateIndex
CREATE INDEX "pronunciations_word_id_idx" ON "pronunciations"("word_id");

-- CreateIndex
CREATE INDEX "pronunciations_category_id_idx" ON "pronunciations"("category_id");

-- CreateIndex
CREATE INDEX "property_categories_language_id_idx" ON "property_categories"("language_id");

-- CreateIndex
CREATE UNIQUE INDEX "property_categories_language_id_title_key" ON "property_categories"("language_id", "title");

-- CreateIndex
CREATE INDEX "properties_category_id_idx" ON "properties"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "properties_category_id_value_key" ON "properties"("category_id", "value");

-- CreateIndex
CREATE INDEX "pos_property_categories_property_category_id_idx" ON "pos_property_categories"("property_category_id");

-- CreateIndex
CREATE INDEX "meaning_properties_property_id_idx" ON "meaning_properties"("property_id");

-- CreateIndex
CREATE INDEX "domains_language_id_idx" ON "domains"("language_id");

-- CreateIndex
CREATE INDEX "domains_parent_id_idx" ON "domains"("parent_id");

-- CreateIndex
CREATE INDEX "meaning_domains_domain_id_idx" ON "meaning_domains"("domain_id");

-- CreateIndex
CREATE INDEX "meaning_relations_target_meaning_id_idx" ON "meaning_relations"("target_meaning_id");

-- CreateIndex
CREATE INDEX "relation_rules_source_part_of_speech_id_idx" ON "relation_rules"("source_part_of_speech_id");

-- CreateIndex
CREATE INDEX "relation_rules_target_part_of_speech_id_idx" ON "relation_rules"("target_part_of_speech_id");

-- CreateIndex
CREATE UNIQUE INDEX "relation_rules_language_id_source_part_of_speech_id_target__key" ON "relation_rules"("language_id", "source_part_of_speech_id", "target_part_of_speech_id", "relation_type");

-- CreateIndex
CREATE INDEX "word_list_categories_user_id_idx" ON "word_list_categories"("user_id");

-- CreateIndex
CREATE INDEX "word_list_categories_dictionary_id_idx" ON "word_list_categories"("dictionary_id");

-- CreateIndex
CREATE INDEX "word_list_categories_parent_id_idx" ON "word_list_categories"("parent_id");

-- CreateIndex
CREATE INDEX "word_lists_category_id_idx" ON "word_lists"("category_id");

-- CreateIndex
CREATE INDEX "word_list_items_word_id_idx" ON "word_list_items"("word_id");

-- CreateIndex
CREATE INDEX "user_word_progress_word_id_idx" ON "user_word_progress"("word_id");

-- AddForeignKey
ALTER TABLE "phone_numbers" ADD CONSTRAINT "phone_numbers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers" ADD CONSTRAINT "teachers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dictionaries" ADD CONSTRAINT "dictionaries_source_language_id_fkey" FOREIGN KEY ("source_language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dictionaries" ADD CONSTRAINT "dictionaries_target_language_id_fkey" FOREIGN KEY ("target_language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parts_of_speech" ADD CONSTRAINT "parts_of_speech_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "words" ADD CONSTRAINT "words_dictionary_id_fkey" FOREIGN KEY ("dictionary_id") REFERENCES "dictionaries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "words" ADD CONSTRAINT "words_part_of_speech_id_fkey" FOREIGN KEY ("part_of_speech_id") REFERENCES "parts_of_speech"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meanings" ADD CONSTRAINT "meanings_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "translations" ADD CONSTRAINT "translations_dictionary_id_fkey" FOREIGN KEY ("dictionary_id") REFERENCES "dictionaries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "translations" ADD CONSTRAINT "translations_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "translations" ADD CONSTRAINT "translations_meaning_id_fkey" FOREIGN KEY ("meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examples" ADD CONSTRAINT "examples_meaning_id_fkey" FOREIGN KEY ("meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collocations" ADD CONSTRAINT "collocations_meaning_id_fkey" FOREIGN KEY ("meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pronunciation_categories" ADD CONSTRAINT "pronunciation_categories_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pronunciations" ADD CONSTRAINT "pronunciations_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pronunciations" ADD CONSTRAINT "pronunciations_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "pronunciation_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_categories" ADD CONSTRAINT "property_categories_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "property_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pos_property_categories" ADD CONSTRAINT "pos_property_categories_part_of_speech_id_fkey" FOREIGN KEY ("part_of_speech_id") REFERENCES "parts_of_speech"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pos_property_categories" ADD CONSTRAINT "pos_property_categories_property_category_id_fkey" FOREIGN KEY ("property_category_id") REFERENCES "property_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meaning_properties" ADD CONSTRAINT "meaning_properties_meaning_id_fkey" FOREIGN KEY ("meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meaning_properties" ADD CONSTRAINT "meaning_properties_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domains" ADD CONSTRAINT "domains_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domains" ADD CONSTRAINT "domains_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "domains"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meaning_domains" ADD CONSTRAINT "meaning_domains_meaning_id_fkey" FOREIGN KEY ("meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meaning_domains" ADD CONSTRAINT "meaning_domains_domain_id_fkey" FOREIGN KEY ("domain_id") REFERENCES "domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meaning_relations" ADD CONSTRAINT "meaning_relations_source_meaning_id_fkey" FOREIGN KEY ("source_meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meaning_relations" ADD CONSTRAINT "meaning_relations_target_meaning_id_fkey" FOREIGN KEY ("target_meaning_id") REFERENCES "meanings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relation_rules" ADD CONSTRAINT "relation_rules_language_id_fkey" FOREIGN KEY ("language_id") REFERENCES "languages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relation_rules" ADD CONSTRAINT "relation_rules_source_part_of_speech_id_fkey" FOREIGN KEY ("source_part_of_speech_id") REFERENCES "parts_of_speech"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relation_rules" ADD CONSTRAINT "relation_rules_target_part_of_speech_id_fkey" FOREIGN KEY ("target_part_of_speech_id") REFERENCES "parts_of_speech"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "word_list_categories" ADD CONSTRAINT "word_list_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "word_list_categories" ADD CONSTRAINT "word_list_categories_dictionary_id_fkey" FOREIGN KEY ("dictionary_id") REFERENCES "dictionaries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "word_list_categories" ADD CONSTRAINT "word_list_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "word_list_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "word_lists" ADD CONSTRAINT "word_lists_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "word_list_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "word_list_items" ADD CONSTRAINT "word_list_items_word_list_id_fkey" FOREIGN KEY ("word_list_id") REFERENCES "word_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "word_list_items" ADD CONSTRAINT "word_list_items_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_word_progress" ADD CONSTRAINT "user_word_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_word_progress" ADD CONSTRAINT "user_word_progress_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ─────────────────────────────────────────────────────────────
-- Hand-written additions (not expressible in schema.prisma)
-- ─────────────────────────────────────────────────────────────

-- Trigram search on every normalized_value used by GET /search (and collocations).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "words_normalized_value_trgm_idx" ON "words" USING GIN ("normalized_value" gin_trgm_ops);
CREATE INDEX "translations_normalized_value_trgm_idx" ON "translations" USING GIN ("normalized_value" gin_trgm_ops);
CREATE INDEX "collocations_normalized_value_trgm_idx" ON "collocations" USING GIN ("normalized_value" gin_trgm_ops);
CREATE INDEX "meanings_normalized_value_trgm_idx" ON "meanings" USING GIN ("normalized_value" gin_trgm_ops);

-- Rule 11: a permission cannot be both teacher-only and student-only.
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_profile_flags_check"
  CHECK (NOT ("is_teacher_only" AND "is_student_only"));

-- Rule 6: no self-relations.
ALTER TABLE "meaning_relations" ADD CONSTRAINT "meaning_relations_no_self_check"
  CHECK ("source_meaning_id" <> "target_meaning_id");

-- Rule 8: server-managed counters never go negative.
ALTER TABLE "dictionaries" ADD CONSTRAINT "dictionaries_word_count_check" CHECK ("word_count" >= 0);
ALTER TABLE "word_lists" ADD CONSTRAINT "word_lists_word_count_check" CHECK ("word_count" >= 0);
ALTER TABLE "word_list_categories" ADD CONSTRAINT "word_list_categories_counts_check"
  CHECK ("list_count" >= 0 AND "word_count" >= 0);
