-- Remove the CENTER_ADMIN role. Existing CENTER_ADMIN users become ADMIN and keep their center (center_id is not touched).
UPDATE "users" SET "role" = 'ADMIN' WHERE "role" = 'CENTER_ADMIN';

-- The CENTER_ADMIN row in the role catalog; its role_permissions and user_roles rows are removed by ON DELETE CASCADE.
DELETE FROM "roles" WHERE "title" = 'CENTER_ADMIN';

-- AlterEnum
CREATE TYPE "roles_enum_new" AS ENUM ('SUPERADMIN', 'ADMIN', 'TEACHER', 'STUDENT');
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "roles_enum_new" USING ("role"::text::"roles_enum_new");
ALTER TYPE "roles_enum" RENAME TO "roles_enum_old";
ALTER TYPE "roles_enum_new" RENAME TO "roles_enum";
DROP TYPE "roles_enum_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'STUDENT';
