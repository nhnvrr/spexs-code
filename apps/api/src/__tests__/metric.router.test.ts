import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createCallerFactory } from '../trpc/context.js'
import { appRouter } from '../router.js'
import type { Context } from '../trpc/context.js'

vi.mock('../notifications/email.adapter.js', () => ({
  sendEmail: vi.fn().mockResolvedValue(undefined),
}))

const createCaller = createCallerFactory(appRouter)

function createMockContext(): Context {
  return {
    prisma: {
      metric: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
      workflow: {
        findMany: vi.fn(),
      },
      workflowEvent: {
        findFirst: vi.fn(),
        create: vi.fn(),
      },
    } as unknown as Context['prisma'],
  }
}

const mockMetric = {
  id: 'm1',
  name: 'cpu_usage',
  value: 95,
  createdAt: new Date('2026-03-24T08:00:00.000Z'),
  updatedAt: new Date('2026-03-24T10:00:00.000Z'),
}

const mockWorkflow = {
  id: 'w1',
  name: 'High CPU Alert',
  active: true,
  triggerType: 'threshold' as const,
  metricName: 'cpu_usage',
  operator: 'gt' as const,
  thresholdValue: 90,
  baseValue: null,
  deviationPercent: null,
  outputMessage: 'CPU at {{metricValue}}%',
  recipients: [
    { id: 'r1', workflowId: 'w1', channel: 'email' as const, target: 'ops@example.com' },
  ],
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('metricRouter', () => {
  let ctx: Context

  beforeEach(() => {
    ctx = createMockContext()
  })

  it('upserts a metric and triggers matching active workflows', async () => {
    vi.mocked(ctx.prisma.metric.upsert).mockResolvedValue(mockMetric as never)
    vi.mocked(ctx.prisma.workflow.findMany).mockResolvedValue([mockWorkflow] as never)
    vi.mocked(ctx.prisma.workflowEvent.findFirst).mockResolvedValue(null)
    vi.mocked(ctx.prisma.workflowEvent.create).mockResolvedValue({
      id: 'e1',
      workflowId: 'w1',
      status: 'OPEN',
      triggeredAt: new Date(),
      resolvedAt: null,
      triggerSnapshot: '{}',
    } as never)

    const caller = createCaller(ctx)
    const result = await caller.metric.upsert({ name: 'cpu_usage', value: 95 })

    expect(ctx.prisma.metric.upsert).toHaveBeenCalledWith({
      where: { name: 'cpu_usage' },
      update: { value: 95 },
      create: { name: 'cpu_usage', value: 95 },
    })
    expect(ctx.prisma.workflow.findMany).toHaveBeenCalledWith({
      where: { active: true, metricName: 'cpu_usage' },
      include: { recipients: true },
    })
    expect(ctx.prisma.workflowEvent.create).toHaveBeenCalled()
    expect(result.checkedWorkflows).toBe(1)
    expect(result.triggeredWorkflowIds).toEqual(['w1'])
    expect(result.alreadyOpenWorkflowIds).toEqual([])
  })

  it('does not trigger workflows when the updated value does not match the rule', async () => {
    vi.mocked(ctx.prisma.metric.upsert).mockResolvedValue({
      ...mockMetric,
      value: 50,
    } as never)
    vi.mocked(ctx.prisma.workflow.findMany).mockResolvedValue([mockWorkflow] as never)

    const caller = createCaller(ctx)
    const result = await caller.metric.upsert({ name: 'cpu_usage', value: 50 })

    expect(ctx.prisma.workflowEvent.create).not.toHaveBeenCalled()
    expect(result.triggeredWorkflowIds).toEqual([])
    expect(result.alreadyOpenWorkflowIds).toEqual([])
  })
})
