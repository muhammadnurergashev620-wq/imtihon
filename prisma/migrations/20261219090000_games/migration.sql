-- CreateEnum
CREATE TYPE "game_kind_enum" AS ENUM ('blitz', 'boss', 'guess');

-- CreateEnum
CREATE TYPE "live_game_status_enum" AS ENUM ('lobby', 'running', 'finished', 'cancelled');

-- AlterTable
ALTER TABLE "word_lists" ADD COLUMN     "is_mistakes" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "user_word_progress" ADD COLUMN     "correct_streak" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "game_results" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "game" "game_kind_enum" NOT NULL,
    "score" INTEGER NOT NULL,
    "correct_count" INTEGER NOT NULL,
    "wrong_count" INTEGER NOT NULL,
    "duration_sec" INTEGER NOT NULL,
    "rating_added" INTEGER NOT NULL DEFAULT 0,
    "settings" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "live_games" (
    "id" SERIAL NOT NULL,
    "host_id" INTEGER NOT NULL,
    "code" VARCHAR(6) NOT NULL,
    "title" VARCHAR(128),
    "settings" JSONB NOT NULL,
    "status" "live_game_status_enum" NOT NULL DEFAULT 'lobby',
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "live_games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "live_game_players" (
    "game_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "rank" INTEGER,

    CONSTRAINT "live_game_players_pkey" PRIMARY KEY ("game_id","user_id")
);

-- CreateTable
CREATE TABLE "live_game_answers" (
    "game_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "question_index" INTEGER NOT NULL,
    "word_id" INTEGER NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "ms" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,

    CONSTRAINT "live_game_answers_pkey" PRIMARY KEY ("game_id","user_id","question_index")
);

-- CreateIndex
CREATE INDEX "game_results_user_id_game_created_at_idx" ON "game_results"("user_id", "game", "created_at");

-- CreateIndex
CREATE INDEX "game_results_game_created_at_idx" ON "game_results"("game", "created_at");

-- CreateIndex
CREATE INDEX "live_games_host_id_created_at_idx" ON "live_games"("host_id", "created_at");

-- CreateIndex
CREATE INDEX "live_games_code_status_idx" ON "live_games"("code", "status");

-- CreateIndex
CREATE INDEX "live_game_players_user_id_idx" ON "live_game_players"("user_id");

-- CreateIndex
CREATE INDEX "live_game_answers_user_id_idx" ON "live_game_answers"("user_id");

-- CreateIndex
CREATE INDEX "live_game_answers_word_id_idx" ON "live_game_answers"("word_id");

-- CreateIndex
CREATE INDEX "meanings_cefr_level_word_id_idx" ON "meanings"("cefr_level", "word_id");

-- AddForeignKey
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_games" ADD CONSTRAINT "live_games_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_game_players" ADD CONSTRAINT "live_game_players_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "live_games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_game_players" ADD CONSTRAINT "live_game_players_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_game_answers" ADD CONSTRAINT "live_game_answers_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "live_games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_game_answers" ADD CONSTRAINT "live_game_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_game_answers" ADD CONSTRAINT "live_game_answers_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

