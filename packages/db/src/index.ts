import { PrismaClient } from "@prisma/client";

export { PrismaClient };
export type { Workflow, Recipient } from "@prisma/client";
export { TriggerType, Operator, RecipientChannel } from "@prisma/client";

let prisma: PrismaClient | undefined;

export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

export default getPrismaClient;
