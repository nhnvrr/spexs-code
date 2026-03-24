-- CreateTable
CREATE TABLE "DailySummaryRun" (
    "id" TEXT NOT NULL,
    "summaryDate" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "snapshot" TEXT NOT NULL,

    CONSTRAINT "DailySummaryRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DailySummaryRun_summaryDate_idx" ON "DailySummaryRun"("summaryDate");

-- CreateIndex
CREATE UNIQUE INDEX "DailySummaryRun_summaryDate_timezone_key" ON "DailySummaryRun"("summaryDate", "timezone");
