-- Additive upgrade for the schema in this downloaded project snapshot.
-- Review against an actual production schema dump first; execute ONLY on a backed-up staging clone.
-- No historical rows are removed. Legacy attempts without snapshots remain legacy.
BEGIN;
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "MockSession"
    ADD COLUMN "durationSeconds" INTEGER NOT NULL DEFAULT 2700,
    ADD COLUMN "correctMark" INTEGER NOT NULL DEFAULT 5,
    ADD COLUMN "incorrectMark" INTEGER NOT NULL DEFAULT -1;
ALTER TABLE "SessionQuestion"
    ADD COLUMN "questionSnapshot" JSONB,
    ADD COLUMN "position" INTEGER,
    ADD COLUMN "markedForReview" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "answeredAt" TIMESTAMP(3);
CREATE INDEX "SessionQuestion_mockSessionId_position_idx" ON "SessionQuestion"("mockSessionId", "position");
CREATE INDEX "SessionQuestion_practiceSessionId_questionId_idx" ON "SessionQuestion"("practiceSessionId", "questionId");
CREATE TABLE "RateLimitBucket" (
    "key" TEXT NOT NULL,
    "window" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key", "window")
);
CREATE INDEX "RateLimitBucket_window_idx" ON "RateLimitBucket"("window");
CREATE TABLE "RewardEvent" (
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "xp" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RewardEvent_pkey" PRIMARY KEY ("userId", "key"),
    CONSTRAINT "RewardEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "DailyChallengeAttempt" (
    "userId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "questionSnapshot" JSONB NOT NULL,
    "selectedOption" INTEGER,
    "answeredAt" TIMESTAMP(3),
    CONSTRAINT "DailyChallengeAttempt_pkey" PRIMARY KEY ("userId", "day"),
    CONSTRAINT "DailyChallengeAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DailyChallengeAttempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
ALTER TABLE "Question"
    ADD COLUMN "sourceUrl" TEXT,
    ADD COLUMN "sourcePermission" TEXT,
    ADD COLUMN "reviewedAt" TIMESTAMP(3),
    ADD COLUMN "reviewedById" TEXT;
COMMIT;
