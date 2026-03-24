import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import type { PrismaClient, WorkflowEvent } from '@repo/db'
import { router, publicProcedure } from '../trpc/context.js'
import { ListEventsSchema } from '@repo/shared'

// ── Internal helper ────────────────────────────────────────────────────────
//
// Used by workflow.trigger (feat/workflow-triggers).
// Enforces the anti-duplicate rule: only one OPEN event per workflow at a time.

export async function openEvent(
  prisma: PrismaClient,
  workflowId: string,
  triggerSnapshot: Record<string, unknown>,
): Promise<WorkflowEvent> {
  const existing = await prisma.workflowEvent.findFirst({
    where: { workflowId, status: 'OPEN' },
  })

  if (existing) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'An open event already exists for this workflow',
    })
  }

  return prisma.workflowEvent.create({
    data: {
      workflowId,
      triggerSnapshot: JSON.stringify(triggerSnapshot),
    },
  })
}

// ── Router ─────────────────────────────────────────────────────────────────

export const eventRouter = router({
  list: publicProcedure.input(ListEventsSchema).query(async ({ ctx, input }) => {
    const { page, pageSize, workflowId, status } = input
    const where = {
      ...(workflowId ? { workflowId } : {}),
      ...(status ? { status } : {}),
    }
    const [data, total] = await Promise.all([
      ctx.prisma.workflowEvent.findMany({
        where,
        orderBy: { triggeredAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { workflow: { select: { name: true } } },
      }),
      ctx.prisma.workflowEvent.count({ where }),
    ])
    return { data, total, page, pageSize }
  }),

  getById: publicProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    const event = await ctx.prisma.workflowEvent.findUnique({
      where: { id: input.id },
      include: { workflow: true },
    })
    if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' })
    return event
  }),

  resolve: publicProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
    const event = await ctx.prisma.workflowEvent.findUnique({ where: { id: input.id } })
    if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' })
    if (event.status === 'RESOLVED') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Event is already resolved' })
    }
    return ctx.prisma.workflowEvent.update({
      where: { id: input.id },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    })
  }),
})
