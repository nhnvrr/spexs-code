import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createCallerFactory } from '../trpc/context.js'
import { appRouter } from '../router.js'
import type { Context } from '../trpc/context.js'
import { sendEmail } from '../notifications/email.adapter.js'

vi.mock('../notifications/email.adapter.js', () => ({
  sendEmail: vi.fn().mockResolvedValue(undefined),
}))

const createCaller = createCallerFactory(appRouter)

function createMockContext(): Context {
  return {
    prisma: {
      workflow: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      workflowEvent: {
        findFirst: vi.fn(),
        create: vi.fn(),
      },
      metric: {
        findUnique: vi.fn(),
        upsert: vi.fn(),
      },
      recipient: {
        deleteMany: vi.fn(),
      },
      $transaction: vi.fn((ops: unknown[]) => Promise.all(ops)),
    } as unknown as Context['prisma'],
  }
}

const mockRecipient = {
  id: 'r1',
  workflowId: '1',
  channel: 'email' as const,
  target: 'ops@example.com',
}

const mockWorkflow = {
  id: '1',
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

const mockWorkflowWithRecipients = {
  ...mockWorkflow,
  recipients: [mockRecipient],
}

const mockMetric = {
  id: 'm1',
  name: 'cpu_usage',
  value: 95,
  createdAt: new Date('2026-03-24T08:00:00.000Z'),
  updatedAt: new Date('2026-03-24T10:00:00.000Z'),
}

const mockWorkflowWithCount = {
  ...mockWorkflow,
  _count: { recipients: 1 },
}

describe('workflowRouter', () => {
  let ctx: Context

  beforeEach(() => {
    ctx = createMockContext()
    vi.mocked(sendEmail).mockClear()
  })

  describe('list', () => {
    it('returns workflows with recipient count', async () => {
      vi.mocked(ctx.prisma.workflow.findMany).mockResolvedValue([mockWorkflowWithCount] as never)
      const caller = createCaller(ctx)
      const result = await caller.workflow.list()
      expect(result).toEqual([mockWorkflowWithCount])
      expect(ctx.prisma.workflow.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ include: { _count: { select: { recipients: true } } } }),
      )
    })
  })

  describe('getById', () => {
    it('returns workflow with recipients', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(
        mockWorkflowWithRecipients as never,
      )
      const caller = createCaller(ctx)
      const result = await caller.workflow.getById({ id: '1' })
      expect(result).toEqual(mockWorkflowWithRecipients)
    })

    it('throws NOT_FOUND if missing', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(null)
      const caller = createCaller(ctx)
      await expect(caller.workflow.getById({ id: 'x' })).rejects.toMatchObject({
        code: 'NOT_FOUND',
      })
    })
  })

  describe('create', () => {
    it('creates a threshold workflow', async () => {
      vi.mocked(ctx.prisma.workflow.create).mockResolvedValue(mockWorkflowWithRecipients as never)
      const caller = createCaller(ctx)
      const input = {
        name: 'High CPU Alert',
        active: true,
        triggerType: 'threshold' as const,
        metricName: 'cpu_usage',
        operator: 'gt' as const,
        thresholdValue: 90,
        outputMessage: 'CPU at {{metricValue}}%',
        recipients: [{ channel: 'email' as const, target: 'ops@example.com' }],
      }
      const result = await caller.workflow.create(input)
      expect(result).toEqual(mockWorkflowWithRecipients)
      expect(ctx.prisma.workflow.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            triggerType: 'threshold',
            operator: 'gt',
            thresholdValue: 90,
            baseValue: null,
            deviationPercent: null,
          }),
        }),
      )
    })

    it('creates a variance workflow', async () => {
      const mockVariance = {
        ...mockWorkflow,
        triggerType: 'variance' as const,
        metricName: 'revenue',
        operator: null,
        thresholdValue: null,
        baseValue: 10000,
        deviationPercent: 20,
        recipients: [mockRecipient],
      }
      vi.mocked(ctx.prisma.workflow.create).mockResolvedValue(mockVariance as never)
      const caller = createCaller(ctx)
      const input = {
        name: 'Revenue Anomaly',
        active: true,
        triggerType: 'variance' as const,
        metricName: 'revenue',
        baseValue: 10000,
        deviationPercent: 20,
        outputMessage: 'Revenue deviated {{deviationPercent}}%',
        recipients: [{ channel: 'email' as const, target: 'finance@example.com' }],
      }
      const result = await caller.workflow.create(input)
      expect(result).toEqual(mockVariance)
      expect(ctx.prisma.workflow.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            triggerType: 'variance',
            operator: null,
            thresholdValue: null,
            baseValue: 10000,
            deviationPercent: 20,
          }),
        }),
      )
    })

    it('rejects empty name', async () => {
      const caller = createCaller(ctx)
      await expect(
        caller.workflow.create({
          name: '',
          active: true,
          triggerType: 'threshold',
          metricName: 'cpu',
          operator: 'gt',
          thresholdValue: 90,
          outputMessage: 'test',
          recipients: [{ channel: 'email', target: 'a@b.com' }],
        }),
      ).rejects.toThrow()
    })
  })

  describe('update', () => {
    it('replaces recipients on update', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(mockWorkflow as never)
      vi.mocked(ctx.prisma.recipient.deleteMany).mockResolvedValue({ count: 1 })
      vi.mocked(ctx.prisma.workflow.update).mockResolvedValue(mockWorkflowWithRecipients as never)
      const caller = createCaller(ctx)
      await caller.workflow.update({
        id: '1',
        name: 'Updated',
        active: true,
        triggerType: 'threshold',
        metricName: 'cpu_usage',
        operator: 'gt',
        thresholdValue: 95,
        outputMessage: 'CPU at {{metricValue}}%',
        recipients: [{ channel: 'email', target: 'new@example.com' }],
      })
      expect(ctx.prisma.recipient.deleteMany).toHaveBeenCalledWith({ where: { workflowId: '1' } })
      expect(ctx.prisma.workflow.update).toHaveBeenCalled()
    })

    it('throws NOT_FOUND if workflow missing', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(null)
      const caller = createCaller(ctx)
      await expect(
        caller.workflow.update({
          id: 'x',
          name: 'Test',
          active: true,
          triggerType: 'threshold',
          metricName: 'cpu',
          operator: 'gt',
          thresholdValue: 90,
          outputMessage: 'test',
          recipients: [{ channel: 'email', target: 'a@b.com' }],
        }),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })
  })

  describe('toggleActive', () => {
    it('flips active from true to false', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(mockWorkflow as never)
      vi.mocked(ctx.prisma.workflow.update).mockResolvedValue({
        ...mockWorkflow,
        active: false,
      } as never)
      const caller = createCaller(ctx)
      const result = await caller.workflow.toggleActive({ id: '1' })
      expect(ctx.prisma.workflow.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { active: false },
      })
      expect(result.active).toBe(false)
    })

    it('flips active from false to true', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue({
        ...mockWorkflow,
        active: false,
      } as never)
      vi.mocked(ctx.prisma.workflow.update).mockResolvedValue({
        ...mockWorkflow,
        active: true,
      } as never)
      const caller = createCaller(ctx)
      const result = await caller.workflow.toggleActive({ id: '1' })
      expect(ctx.prisma.workflow.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { active: true },
      })
      expect(result.active).toBe(true)
    })

    it('throws NOT_FOUND if workflow missing', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(null)
      const caller = createCaller(ctx)
      await expect(caller.workflow.toggleActive({ id: 'x' })).rejects.toMatchObject({
        code: 'NOT_FOUND',
      })
    })
  })

  describe('trigger', () => {
    it('opens an event using the stored metric value when the condition matches', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(
        mockWorkflowWithRecipients as never,
      )
      vi.mocked(ctx.prisma.metric.findUnique).mockResolvedValue(mockMetric as never)
      vi.mocked(ctx.prisma.workflowEvent.findFirst).mockResolvedValue(null)
      vi.mocked(ctx.prisma.workflowEvent.create).mockResolvedValue({
        id: 'e1',
        workflowId: '1',
        status: 'OPEN',
        triggeredAt: new Date(),
        resolvedAt: null,
        triggerSnapshot: '{}',
      } as never)

      const caller = createCaller(ctx)
      const result = await caller.workflow.trigger({ id: '1' })
      const createArgs = vi.mocked(ctx.prisma.workflowEvent.create).mock.calls[0]?.[0] as {
        data: { triggerSnapshot: string }
      }
      const snapshot = JSON.parse(createArgs.data.triggerSnapshot) as Record<string, unknown>

      expect(ctx.prisma.metric.findUnique).toHaveBeenCalledWith({ where: { name: 'cpu_usage' } })
      expect(ctx.prisma.workflowEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            workflowId: '1',
          }),
        }),
      )
      expect(snapshot).toMatchObject({
        metricName: 'cpu_usage',
        metricValue: 95,
        metricUpdatedAt: mockMetric.updatedAt.toISOString(),
        operator: 'gt',
        thresholdValue: 90,
      })
      expect(result.message).toContain('95')
      expect(sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Alert: High CPU Alert - cpu_usage',
        }),
      )
    })

    it('rejects when the stored metric value does not satisfy the workflow', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(
        mockWorkflowWithRecipients as never,
      )
      vi.mocked(ctx.prisma.metric.findUnique).mockResolvedValue({
        ...mockMetric,
        value: 70,
      } as never)

      const caller = createCaller(ctx)

      await expect(caller.workflow.trigger({ id: '1' })).rejects.toMatchObject({
        code: 'PRECONDITION_FAILED',
      })
      expect(ctx.prisma.workflowEvent.create).not.toHaveBeenCalled()
    })

    it('rejects when the workflow metric has no stored value', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(
        mockWorkflowWithRecipients as never,
      )
      vi.mocked(ctx.prisma.metric.findUnique).mockResolvedValue(null)

      const caller = createCaller(ctx)

      await expect(caller.workflow.trigger({ id: '1' })).rejects.toMatchObject({
        code: 'PRECONDITION_FAILED',
      })
    })
  })

  describe('preview', () => {
    it('uses the stored metric value in the preview snapshot', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(mockWorkflow as never)
      vi.mocked(ctx.prisma.metric.findUnique).mockResolvedValue(mockMetric as never)

      const caller = createCaller(ctx)
      const result = await caller.workflow.preview({ id: '1' })

      expect(result.snapshot).toMatchObject({
        metricName: 'cpu_usage',
        metricValue: 95,
        metricUpdatedAt: mockMetric.updatedAt.toISOString(),
      })
      expect(result.message).toContain('95')
    })
  })

  describe('delete', () => {
    it('deletes a workflow', async () => {
      vi.mocked(ctx.prisma.workflow.delete).mockResolvedValue(mockWorkflow as never)
      const caller = createCaller(ctx)
      await caller.workflow.delete({ id: '1' })
      expect(ctx.prisma.workflow.delete).toHaveBeenCalledWith({ where: { id: '1' } })
    })
  })
})
