import { initTRPC } from "@trpc/server";

// Generic init — context is typed per-app (see apps/api/src/trpc/context.ts)
const t = initTRPC.create();

export const router = t.router;
export const publicProcedure = t.procedure;
export const middleware = t.middleware;
