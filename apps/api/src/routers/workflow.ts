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
import type { Workflow, Recipient, Metric, WorkflowEvent, PrismaClient } from '@repo/db'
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

function getMetricNameOrThrow(workflow: Workflow): string {
  if (!workflow.metricName) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'Workflow has no metric configured',
    })
  }

  return workflow.metricName
}

function getThresholdOperatorOrThrow(workflow: Workflow): NonNullable<Workflow['operator']> {
  if (!workflow.operator) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'Threshold workflow has no operator configured',
    })
  }

  return workflow.operator
}

function getRequiredNumber(value: number | null, message: string): number {
  if (value === null) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message,
    })
  }

  return value
}

async function getMetricOrThrow(prisma: PrismaClient, workflow: Workflow): Promise<Metric> {
  const metricName = getMetricNameOrThrow(workflow)
  const metric = await prisma.metric.findUnique({
    where: { name: metricName },
  })

  if (!metric) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: `Metric "${metricName}" has no stored value`,
    })
  }

  return metric
}

function calculateDeltaPercent(metricValue: number, baseValue: number): number {
  if (baseValue === 0) {
    return metricValue === 0 ? 0 : Number.POSITIVE_INFINITY
  }

  const rawDelta = (Math.abs(metricValue - baseValue) / Math.abs(baseValue)) * 100
  return Number(rawDelta.toFixed(2))
}

function matchesThreshold(workflow: Workflow, metricValue: number): boolean {
  const thresholdValue = getRequiredNumber(
    workflow.thresholdValue,
    'Threshold workflow has no threshold value configured',
  )
  const operator = getThresholdOperatorOrThrow(workflow)

  switch (operator) {
    case 'gt':
      return metricValue > thresholdValue
    case 'lt':
      return metricValue < thresholdValue
    case 'gte':
      return metricValue >= thresholdValue
    case 'lte':
      return metricValue <= thresholdValue
    case 'eq':
      return metricValue === thresholdValue
    case 'neq':
      return metricValue !== thresholdValue
  }
}

function matchesVariance(workflow: Workflow, metricValue: number): boolean {
  const baseValue = getRequiredNumber(
    workflow.baseValue,
    'Variance workflow has no base value configured',
  )
  const deviationPercent = getRequiredNumber(
    workflow.deviationPercent,
    'Variance workflow has no deviation percent configured',
  )

  return calculateDeltaPercent(metricValue, baseValue) >= deviationPercent
}

function matchesWorkflow(workflow: Workflow, metricValue: number): boolean {
  if (workflow.triggerType === 'threshold') {
    return matchesThreshold(workflow, metricValue)
  }

  return matchesVariance(workflow, metricValue)
}

function buildSnapshot(workflow: Workflow, metric: Metric): Record<string, unknown> {
  const base: Record<string, unknown> = {
    workflowName: workflow.name,
    metricName: getMetricNameOrThrow(workflow),
    metricValue: metric.value,
    metricUpdatedAt: metric.updatedAt.toISOString(),
  }
  if (workflow.triggerType === 'threshold') {
    return {
      ...base,
      operator: getThresholdOperatorOrThrow(workflow),
      thresholdValue: getRequiredNumber(
        workflow.thresholdValue,
        'Threshold workflow has no threshold value configured',
      ),
    }
  }
  const baseValue = getRequiredNumber(
    workflow.baseValue,
    'Variance workflow has no base value configured',
  )
  return {
    ...base,
    baseValue,
    deviationPercent: getRequiredNumber(
      workflow.deviationPercent,
      'Variance workflow has no deviation percent configured',
    ),
    deltaPercent: calculateDeltaPercent(metric.value, baseValue),
  }
}

function buildEmailSubject(workflow: Pick<Workflow, 'name' | 'metricName'>): string {
  return workflow.metricName
    ? `Alert: ${workflow.name} - ${workflow.metricName}`
    : `Alert: ${workflow.name}`
}

function fireNotifications(
  workflow: Pick<Workflow, 'name' | 'metricName'>,
  recipients: Recipient[],
  message: string,
): void {
  void Promise.allSettled(
    recipients.map((r) => {
      if (r.channel === 'email') {
        return sendEmail({
          to: r.target,
          subject: buildEmailSubject(workflow),
          text: message,
        })
      }
      // in_app: MVP — local toast feedback only, no server-side delivery
      console.log(`[notify:in_app] → ${r.target}: ${message}`)
      return Promise.resolve()
    }),
  )
}

export type WorkflowWithRecipients = Workflow & { recipients: Recipient[] }

export async function triggerWorkflowWithMetric(
  prisma: PrismaClient,
  workflow: WorkflowWithRecipients,
  metric: Metric,
): Promise<
  | {
      status: 'triggered'
      event: WorkflowEvent
      message: string
      snapshot: Record<string, unknown>
    }
  | { status: 'already_open' }
  | { status: 'snoozed' }
  | { status: 'not_matched' }
> {
  if (!matchesWorkflow(workflow, metric.value)) {
    return { status: 'not_matched' }
  }

  const snapshot = buildSnapshot(workflow, metric)
  const openResult = await openEvent(prisma, workflow.id, snapshot)

  if (!openResult.ok) {
    return openResult.reason === 'snoozed' ? { status: 'snoozed' } : { status: 'already_open' }
  }

  const { event } = openResult
  const message = interpolate(workflow.outputMessage, { ...snapshot, eventId: event.id })
  fireNotifications(workflow, workflow.recipients, message)

  return { status: 'triggered', event, message, snapshot }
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
    const [, updated] = await ctx.prisma.$transaction([
      ctx.prisma.recipient.deleteMany({ where: { workflowId: id } }),
      ctx.prisma.workflow.update({
        where: { id },
        data: { ...data, recipients: { create: recipients } },
        include: { recipients: true },
      }),
    ])
    return updated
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

  trigger: publicProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
    const workflow = await ctx.prisma.workflow.findUnique({
      where: { id: input.id },
      include: { recipients: true },
    })
    if (!workflow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })
    if (!workflow.active) {
      throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Workflow is inactive' })
    }

    const metric = await getMetricOrThrow(ctx.prisma, workflow)
    const result = await triggerWorkflowWithMetric(ctx.prisma, workflow, metric)

    if (result.status === 'not_matched') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: `Metric "${metric.name}" value ${metric.value} does not satisfy this workflow trigger`,
      })
    }

    if (result.status === 'already_open') {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'An open event already exists for this workflow',
      })
    }

    if (result.status === 'snoozed') {
      throw new TRPCError({
        code: 'CONFLICT',
        message:
          'This event is currently snoozed — notifications are suppressed until the snooze window ends',
      })
    }

    return {
      event: result.event,
      message: result.message,
      hasInAppRecipient: workflow.recipients.some((r) => r.channel === 'in_app'),
    }
  }),

  preview: publicProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    const workflow = await ctx.prisma.workflow.findUnique({ where: { id: input.id } })
    if (!workflow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' })

    const metric = await getMetricOrThrow(ctx.prisma, workflow)
    const snapshot = buildSnapshot(workflow, metric)
    const message = interpolate(workflow.outputMessage, snapshot)

    return { message, snapshot }
  }),

  delete: publicProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
    return ctx.prisma.workflow.delete({ where: { id: input.id } })
  }),
})
