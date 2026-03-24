import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { router, publicProcedure } from '../trpc/context.js'
import {
  CreateWorkflowSchema,
  UpdateWorkflowSchema,
  interpolate,
  type ThresholdWorkflowSchema,
  type VarianceWorkflowSchema,
} from '@repo/shared'
import type { z as Zod } from 'zod'
import type { Workflow, Recipient } from '@repo/db'
import { openEvent } from './event.js'
import { sendEmail } from '../notifications/email.adapter.js'

type ThresholdInput = Zod.infer<typeof ThresholdWorkflowSchema>
type VarianceInput = Zod.infer<typeof VarianceWorkflowSchema>

type WorkflowData = {
  name: string
  active: boolean
  outputMessage: string
  triggerType: 'threshold' | 'variance'
  metricName: string
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'neq' | null
  thresholdValue: number | null
  baseValue: number | null
  deviationPercent: number | null
}

function toWorkflowData(
  input: Omit<ThresholdInput, 'recipients'> | Omit<VarianceInput, 'recipients'>,
): WorkflowData {
  if (input.triggerType === 'threshold') {
    const t = input as Omit<ThresholdInput, 'recipients'>
    return {
      name: t.name,
      active: t.active,
      outputMessage: t.outputMessage,
      triggerType: 'threshold',
      metricName: t.metricName,
      operator: t.operator,
      thresholdValue: t.thresholdValue,
      baseValue: null,
      deviationPercent: null,
    }
  } else {
    const v = input as Omit<VarianceInput, 'recipients'>
    return {
      name: v.name,
      active: v.active,
      outputMessage: v.outputMessage,
      triggerType: 'variance',
      metricName: v.metricName,
      operator: null,
      thresholdValue: null,
      baseValue: v.baseValue,
      deviationPercent: v.deviationPercent,
    }
  }
}

function buildSnapshot(workflow: Workflow, metricValue: number): Record<string, unknown> {
  const base: Record<string, unknown> = {
    workflowName: workflow.name,
    metricName: workflow.metricName ?? '',
    metricValue,
  }
  if (workflow.triggerType === 'threshold') {
    return { ...base, operator: workflow.operator, thresholdValue: workflow.thresholdValue }
  }
  return { ...base, baseValue: workflow.baseValue, deviationPercent: workflow.deviationPercent }
}

function fireNotifications(workflowName: string, recipients: Recipient[], message: string): void {
  void Promise.allSettled(
    recipients.map((r) => {
      if (r.channel === 'email') {
        return sendEmail({
          to: r.target,
          subject: `Alert: ${workflowName}`,
          text: message,
        })
      }
      // in_app: MVP — local toast feedback only, no server-side delivery
      console.log(`[notify:in_app] → ${r.target}: ${message}`)
      return Promise.resolve()
    }),
  )
}

export const workflowRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.prisma.workflow.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { recipients: true } } },
    })
  }),

  getById: publicProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    const workflow = await ctx.prisma.workflow.findUnique({
      where: { id: input.id },
      include: { recipients: true },
    })
    if (!workflow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })
    return workflow
  }),

  create: publicProcedure.input(CreateWorkflowSchema).mutation(async ({ ctx, input }) => {
    const { recipients, ...rest } = input
    const data = toWorkflowData(rest)
    return ctx.prisma.workflow.create({
      data: { ...data, recipients: { create: recipients } },
      include: { recipients: true },
    })
  }),

  update: publicProcedure.input(UpdateWorkflowSchema).mutation(async ({ ctx, input }) => {
    const { id, recipients, ...rest } = input
    const existing = await ctx.prisma.workflow.findUnique({ where: { id } })
    if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })
    const data = toWorkflowData(rest)
    await ctx.prisma.recipient.deleteMany({ where: { workflowId: id } })
    return ctx.prisma.workflow.update({
      where: { id },
      data: { ...data, recipients: { create: recipients } },
      include: { recipients: true },
    })
  }),

  toggleActive: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const workflow = await ctx.prisma.workflow.findUnique({ where: { id: input.id } })
      if (!workflow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })
      return ctx.prisma.workflow.update({
        where: { id: input.id },
        data: { active: !workflow.active },
      })
    }),

  trigger: publicProcedure
    .input(z.object({ id: z.string(), metricValue: z.number().default(0) }))
    .mutation(async ({ ctx, input }) => {
      const workflow = await ctx.prisma.workflow.findUnique({
        where: { id: input.id },
        include: { recipients: true },
      })
      if (!workflow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })
      if (!workflow.active) {
        throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Workflow is inactive' })
      }

      const snapshot = buildSnapshot(workflow, input.metricValue)
      const event = await openEvent(ctx.prisma, workflow.id, snapshot)
      const message = interpolate(workflow.outputMessage, { ...snapshot, eventId: event.id })

      fireNotifications(workflow.name, workflow.recipients, message)

      return { event, message }
    }),

  preview: publicProcedure
    .input(z.object({ id: z.string(), metricValue: z.number().default(0) }))
    .mutation(async ({ ctx, input }) => {
      const workflow = await ctx.prisma.workflow.findUnique({ where: { id: input.id } })
      if (!workflow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })

      const snapshot = buildSnapshot(workflow, input.metricValue)
      const message = interpolate(workflow.outputMessage, snapshot)

      return { message, snapshot }
    }),

  delete: publicProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
    return ctx.prisma.workflow.delete({ where: { id: input.id } })
  }),
})
