import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import type { PrismaClient, WorkflowEvent } from '@repo/db'
import { router, publicProcedure } from '../trpc/context.js'
import { ListEventsSchema, SnoozeEventSchema, ResolveEventSchema } from '@repo/shared'

// ── Internal helper ────────────────────────────────────────────────────────
//
// Used by workflow.trigger (feat/workflow-triggers).
// Enforces the anti-duplicate rule: only one OPEN event per workflow at a time.
// Returns a discriminated result instead of throwing so callers can handle
// snooze conflicts differently from plain duplicate conflicts.

export type OpenEventResult =
  | { ok: true; event: WorkflowEvent }
  | { ok: false; reason: 'conflict' | 'snoozed' }

export async function openEvent(
  prisma: PrismaClient,
  workflowId: string,
  triggerSnapshot: Record<string, unknown>,
): Promise<OpenEventResult> {
  const existing = await prisma.workflowEvent.findFirst({
    where: { workflowId, status: 'OPEN' },
  })

  if (existing) {
    const now = new Date()
    if (existing.snoozedUntil && existing.snoozedUntil > now) {
      return { ok: false, reason: 'snoozed' }
    }
    return { ok: false, reason: 'conflict' }
  }

  const event = await prisma.workflowEvent.create({
    data: {
      workflowId,
      triggerSnapshot: JSON.stringify(triggerSnapshot),
    },
  })
  return { ok: true, event }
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
        include: {
          workflow: { select: { name: true } },
          _count: { select: { comments: true } },
        },
      }),
      ctx.prisma.workflowEvent.count({ where }),
    ])
    return { data, total, page, pageSize }
  }),

  getById: publicProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    const event = await ctx.prisma.workflowEvent.findUnique({
      where: { id: input.id },
      include: {
        workflow: true,
        comments: { orderBy: { createdAt: 'asc' } },
      },
    })
    if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' })
    return event
  }),

  resolve: publicProcedure.input(ResolveEventSchema).mutation(async ({ ctx, input }) => {
    const event = await ctx.prisma.workflowEvent.findUnique({ where: { id: input.id } })
    if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' })
    if (event.status === 'RESOLVED') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Event is already resolved' })
    }

    const now = new Date()
    const withComment = input.author && input.comment

    if (withComment) {
      const [updated] = await ctx.prisma.$transaction([
        ctx.prisma.workflowEvent.update({
          where: { id: input.id },
          data: { status: 'RESOLVED', resolvedAt: now, snoozedUntil: null },
        }),
        ctx.prisma.eventComment.create({
          data: { eventId: input.id, author: input.author!, comment: input.comment! },
        }),
      ])
      return updated
    }

    return ctx.prisma.workflowEvent.update({
      where: { id: input.id },
      data: { status: 'RESOLVED', resolvedAt: now, snoozedUntil: null },
    })
  }),

  snooze: publicProcedure.input(SnoozeEventSchema).mutation(async ({ ctx, input }) => {
    const event = await ctx.prisma.workflowEvent.findUnique({ where: { id: input.id } })
    if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' })
    if (event.status !== 'OPEN') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only open events can be snoozed' })
    }
    const snoozedUntil = new Date(Date.now() + input.minutes * 60_000)
    return ctx.prisma.workflowEvent.update({
      where: { id: input.id },
      data: { snoozedUntil },
    })
  }),
})
