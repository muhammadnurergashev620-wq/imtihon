-- CreateEnum
CREATE TYPE "roles_enum" AS ENUM ('SUPERADMIN', 'ADMIN', 'TEACHER', 'STUDENT');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "roles_enum" NOT NULL DEFAULT 'STUDENT';
