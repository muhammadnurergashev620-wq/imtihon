-- DropForeignKey
ALTER TABLE "refresh_tokens" DROP CONSTRAINT "refresh_tokens_user_id_fkey";

-- AlterTable
ALTER TABLE "dictionaries" ALTER COLUMN "word_count" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "domains" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "meanings" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "parts_of_speech" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "pronunciation_categories" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "properties" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "property_categories" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "translations" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "word_list_categories" ALTER COLUMN "list_count" SET DEFAULT 0,
ALTER COLUMN "word_count" SET DEFAULT 0,
ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "word_list_items" ALTER COLUMN "position" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "word_lists" ALTER COLUMN "word_count" SET DEFAULT 0,
ALTER COLUMN "position" SET DEFAULT 1;

-- DropTable
DROP TABLE "refresh_tokens";
