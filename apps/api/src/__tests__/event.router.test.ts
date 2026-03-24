import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createCallerFactory } from '../trpc/context.js'
import { appRouter } from '../router.js'
import { openEvent } from '../routers/event.js'
import type { Context } from '../trpc/context.js'

const createCaller = createCallerFactory(appRouter)

function createMockContext(): Context {
  return {
    prisma: {
      workflowEvent: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      workflow: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      recipient: {
        deleteMany: vi.fn(),
      },
    } as unknown as Context['prisma'],
  }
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
  createdAt: new Date(),
  updatedAt: new Date(),
}

const mockEvent = {
  id: 'e1',
  workflowId: 'w1',
  status: 'OPEN' as const,
  triggeredAt: new Date(),
  resolvedAt: null,
  snoozedUntil: null,
  triggerSnapshot: JSON.stringify({ triggerType: 'threshold', metricValue: 95 }),
}

describe('eventRouter', () => {
  let ctx: Context

  beforeEach(() => {
    ctx = createMockContext()
  })

  describe('getById', () => {
    it('returns event with workflow', async () => {
      vi.mocked(ctx.prisma.workflowEvent.findUnique).mockResolvedValue({
        ...mockEvent,
        workflow: mockWorkflow,
      } as never)
      const caller = createCaller(ctx)
      const result = await caller.event.getById({ id: 'e1' })
      expect(result.id).toBe('e1')
      expect(result.workflow.id).toBe('w1')
    })

    it('throws NOT_FOUND if missing', async () => {
      vi.mocked(ctx.prisma.workflowEvent.findUnique).mockResolvedValue(null)
      const caller = createCaller(ctx)
      await expect(caller.event.getById({ id: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
  })

  describe('resolve', () => {
    it('marks event as RESOLVED and sets resolvedAt', async () => {
      vi.mocked(ctx.prisma.workflowEvent.findUnique).mockResolvedValue(mockEvent as never)
      vi.mocked(ctx.prisma.workflowEvent.update).mockResolvedValue({
        ...mockEvent,
        status: 'RESOLVED',
        resolvedAt: new Date(),
      } as never)
      const caller = createCaller(ctx)
      const result = await caller.event.resolve({ id: 'e1' })
      expect(ctx.prisma.workflowEvent.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'RESOLVED', resolvedAt: expect.any(Date) }),
        }),
      )
      expect(result.status).toBe('RESOLVED')
    })

    it('throws NOT_FOUND if event missing', async () => {
      vi.mocked(ctx.prisma.workflowEvent.findUnique).mockResolvedValue(null)
      const caller = createCaller(ctx)
      await expect(caller.event.resolve({ id: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })

    it('throws BAD_REQUEST if already resolved', async () => {
      vi.mocked(ctx.prisma.workflowEvent.findUnique).mockResolvedValue({
        ...mockEvent,
        status: 'RESOLVED',
        resolvedAt: new Date(),
      } as never)
      const caller = createCaller(ctx)
      await expect(caller.event.resolve({ id: 'e1' })).rejects.toMatchObject({
        code: 'BAD_REQUEST',
      })
    })
  })
})

describe('openEvent helper', () => {
  let prisma: Context['prisma']

  beforeEach(() => {
    prisma = createMockContext().prisma
  })

  it('creates an OPEN event when no open event exists', async () => {
    vi.mocked(prisma.workflowEvent.findFirst).mockResolvedValue(null)
    vi.mocked(prisma.workflowEvent.create).mockResolvedValue(mockEvent as never)

    const result = await openEvent(prisma, 'w1', { triggerType: 'threshold', metricValue: 95 })
    expect(prisma.workflowEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workflowId: 'w1',
          triggerSnapshot: JSON.stringify({ triggerType: 'threshold', metricValue: 95 }),
        }),
      }),
    )
    expect(result).toMatchObject({ ok: true })
    if (result.ok) expect(result.event.status).toBe('OPEN')
  })

  it('returns conflict result if an open event already exists', async () => {
    vi.mocked(prisma.workflowEvent.findFirst).mockResolvedValue(mockEvent as never)
    const result = await openEvent(prisma, 'w1', { triggerType: 'threshold', metricValue: 95 })
    expect(result).toMatchObject({ ok: false, reason: 'conflict' })
    expect(prisma.workflowEvent.create).not.toHaveBeenCalled()
  })

  it('returns snoozed result if the open event is within snooze window', async () => {
    const snoozedEvent = { ...mockEvent, snoozedUntil: new Date(Date.now() + 600_000) }
    vi.mocked(prisma.workflowEvent.findFirst).mockResolvedValue(snoozedEvent as never)
    const result = await openEvent(prisma, 'w1', { triggerType: 'threshold', metricValue: 95 })
    expect(result).toMatchObject({ ok: false, reason: 'snoozed' })
    expect(prisma.workflowEvent.create).not.toHaveBeenCalled()
  })
})
