-- CreateEnum
CREATE TYPE "TriggerType" AS ENUM ('threshold', 'variance');

-- CreateEnum
CREATE TYPE "Operator" AS ENUM ('gt', 'lt', 'gte', 'lte', 'eq', 'neq');

-- CreateEnum
CREATE TYPE "RecipientChannel" AS ENUM ('in_app', 'email');

-- CreateTable
CREATE TABLE "Workflow" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "triggerType" "TriggerType" NOT NULL,
    "metricName" TEXT,
    "operator" "Operator",
    "thresholdValue" DOUBLE PRECISION,
    "baseValue" DOUBLE PRECISION,
    "deviationPercent" DOUBLE PRECISION,
    "outputMessage" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workflow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recipient" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "channel" "RecipientChannel" NOT NULL,
    "target" TEXT NOT NULL,

    CONSTRAINT "Recipient_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Recipient" ADD CONSTRAINT "Recipient_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
