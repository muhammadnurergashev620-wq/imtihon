-- "Boss jangi" removed: its results are deleted and 'boss' is dropped from game_kind_enum.
DELETE FROM "game_results" WHERE "game" = 'boss';
ALTER TYPE "game_kind_enum" RENAME TO "game_kind_enum_old";
CREATE TYPE "game_kind_enum" AS ENUM ('blitz', 'guess');
ALTER TABLE "game_results" ALTER COLUMN "game" TYPE "game_kind_enum" USING ("game"::text::"game_kind_enum");
DROP TYPE "game_kind_enum_old";

-- CreateEnum
CREATE TYPE "duel_mode_enum" AS ENUM ('friend', 'ranked', 'practice');

-- CreateEnum
CREATE TYPE "duel_status_enum" AS ENUM ('waiting', 'running', 'finished', 'cancelled');

-- CreateEnum
CREATE TYPE "duel_zone_enum" AS ENUM ('head', 'body', 'miss');

-- CreateTable
CREATE TABLE "duel_matches" (
    "id" SERIAL NOT NULL,
    "mode" "duel_mode_enum" NOT NULL,
    "level" VARCHAR(2),
    "settings" JSONB NOT NULL,
    "player1_id" INTEGER NOT NULL,
    "player2_id" INTEGER,
    "winner_id" INTEGER,
    "p1_hp" INTEGER NOT NULL DEFAULT 10,
    "p2_hp" INTEGER NOT NULL DEFAULT 10,
    "p1_trophies" INTEGER NOT NULL DEFAULT 0,
    "p2_trophies" INTEGER NOT NULL DEFAULT 0,
    "summary" JSONB,
    "status" "duel_status_enum" NOT NULL DEFAULT 'waiting',
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "duel_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "duel_rounds" (
    "id" SERIAL NOT NULL,
    "match_id" INTEGER NOT NULL,
    "index" INTEGER NOT NULL,
    "word_id" INTEGER NOT NULL,
    "first_correct_user_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "duel_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "duel_shots" (
    "id" SERIAL NOT NULL,
    "match_id" INTEGER NOT NULL,
    "round_index" INTEGER NOT NULL,
    "shooter_id" INTEGER,
    "zone" "duel_zone_enum" NOT NULL,
    "damage" INTEGER NOT NULL,
    "aim_ms" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "duel_shots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "duel_stats" (
    "user_id" INTEGER NOT NULL,
    "trophies" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "shots" INTEGER NOT NULL DEFAULT 0,
    "hits" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "duel_stats_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE INDEX "duel_matches_player1_id_created_at_idx" ON "duel_matches"("player1_id", "created_at");

-- CreateIndex
CREATE INDEX "duel_matches_player2_id_created_at_idx" ON "duel_matches"("player2_id", "created_at");

-- CreateIndex
CREATE INDEX "duel_matches_status_finished_at_idx" ON "duel_matches"("status", "finished_at");

-- CreateIndex
CREATE UNIQUE INDEX "duel_rounds_match_id_index_key" ON "duel_rounds"("match_id", "index");

-- CreateIndex
CREATE INDEX "duel_rounds_word_id_idx" ON "duel_rounds"("word_id");

-- CreateIndex
CREATE INDEX "duel_shots_match_id_idx" ON "duel_shots"("match_id");

-- CreateIndex
CREATE INDEX "duel_shots_shooter_id_idx" ON "duel_shots"("shooter_id");

-- CreateIndex
CREATE INDEX "duel_stats_trophies_idx" ON "duel_stats"("trophies");

-- AddForeignKey
ALTER TABLE "duel_matches" ADD CONSTRAINT "duel_matches_player1_id_fkey" FOREIGN KEY ("player1_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_matches" ADD CONSTRAINT "duel_matches_player2_id_fkey" FOREIGN KEY ("player2_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_matches" ADD CONSTRAINT "duel_matches_winner_id_fkey" FOREIGN KEY ("winner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_rounds" ADD CONSTRAINT "duel_rounds_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "duel_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_rounds" ADD CONSTRAINT "duel_rounds_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_shots" ADD CONSTRAINT "duel_shots_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "duel_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_shots" ADD CONSTRAINT "duel_shots_shooter_id_fkey" FOREIGN KEY ("shooter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duel_stats" ADD CONSTRAINT "duel_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
