import { PrismaClient, getPrismaClient } from '@repo/db'
import { initTRPC } from '@trpc/server'

export interface Context {
  prisma: PrismaClient
}

export function createContext(): Context {
  return { prisma: getPrismaClient() }
}

// tRPC instance typed with the API's context
const t = initTRPC.context<Context>().create()

export const router = t.router
export const publicProcedure = t.procedure
export const createCallerFactory = t.createCallerFactory
