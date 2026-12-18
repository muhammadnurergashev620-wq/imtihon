-- System (ready-made) word lists: categories without an owner, managed by SUPERADMIN/ADMIN.

-- AlterTable
ALTER TABLE "word_list_categories" ADD COLUMN     "cefr_level" "cefr_level",
ADD COLUMN     "icon" VARCHAR(16),
ADD COLUMN     "is_system" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "slug" VARCHAR(64),
ALTER COLUMN "user_id" DROP NOT NULL;

-- A system category has no owner; a personal category always has one.
ALTER TABLE "word_list_categories" ADD CONSTRAINT "word_list_categories_owner_check"
  CHECK (("is_system" AND "user_id" IS NULL) OR (NOT "is_system" AND "user_id" IS NOT NULL));

-- AlterTable
ALTER TABLE "word_lists" ADD COLUMN     "is_published" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "slug" VARCHAR(64),
ADD COLUMN     "source_list_id" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "word_list_categories_slug_key" ON "word_list_categories"("slug");

-- CreateIndex
CREATE INDEX "word_list_categories_is_system_idx" ON "word_list_categories"("is_system");

-- CreateIndex
CREATE UNIQUE INDEX "word_lists_slug_key" ON "word_lists"("slug");

-- CreateIndex
CREATE INDEX "word_lists_source_list_id_idx" ON "word_lists"("source_list_id");

-- AddForeignKey
ALTER TABLE "word_lists" ADD CONSTRAINT "word_lists_source_list_id_fkey" FOREIGN KEY ("source_list_id") REFERENCES "word_lists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
