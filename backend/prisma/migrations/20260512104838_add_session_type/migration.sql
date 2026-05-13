-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('AUDIO', 'VIDEO');

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "type" "SessionType" NOT NULL DEFAULT 'AUDIO';
