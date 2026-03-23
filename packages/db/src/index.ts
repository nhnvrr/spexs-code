import { PrismaClient } from "@prisma/client";

export { PrismaClient };
export type { Workflow } from "@prisma/client";
export { WorkflowStatus } from "@prisma/client";

let prisma: PrismaClient | undefined;

export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

export default getPrismaClient;
