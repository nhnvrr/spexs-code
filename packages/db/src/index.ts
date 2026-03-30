import { PrismaClient } from '@prisma/client'
export { PrismaClient, Prisma } from '@prisma/client'
export type {
  Workflow,
  Recipient,
  WorkflowEvent,
  Metric,
  DailySummaryRun,
  EventComment,
} from '@prisma/client'
export { TriggerType, Operator, RecipientChannel, EventStatus } from '@prisma/client'

let prisma: PrismaClient | undefined

export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient()
  }
  return prisma
}

export default getPrismaClient
