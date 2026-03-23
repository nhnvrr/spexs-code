import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createCallerFactory } from '@trpc/server'
import { WorkflowStatus } from '@repo/db'
import { appRouter } from '../router.js'
import type { Context } from '../trpc/context.js'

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
    } as unknown as Context['prisma'],
  }
}

describe('workflowRouter', () => {
  let ctx: Context

  beforeEach(() => {
    ctx = createMockContext()
  })

  const mockWorkflow = {
    id: '1',
    name: 'My Workflow',
    description: null,
    status: WorkflowStatus.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  describe('list', () => {
    it('returns all workflows', async () => {
      vi.mocked(ctx.prisma.workflow.findMany).mockResolvedValue([mockWorkflow])
      const caller = createCaller(ctx)
      const result = await caller.workflow.list()
      expect(result).toEqual([mockWorkflow])
    })
  })

  describe('getById', () => {
    it('returns a workflow by id', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(mockWorkflow)
      const caller = createCaller(ctx)
      const result = await caller.workflow.getById({ id: '1' })
      expect(result).toEqual(mockWorkflow)
    })

    it('throws if not found', async () => {
      vi.mocked(ctx.prisma.workflow.findUnique).mockResolvedValue(null)
      const caller = createCaller(ctx)
      await expect(caller.workflow.getById({ id: 'x' })).rejects.toThrow('not found')
    })
  })

  describe('create', () => {
    it('creates a workflow', async () => {
      vi.mocked(ctx.prisma.workflow.create).mockResolvedValue(mockWorkflow)
      const caller = createCaller(ctx)
      const result = await caller.workflow.create({ name: 'My Workflow' })
      expect(ctx.prisma.workflow.create).toHaveBeenCalledWith({ data: { name: 'My Workflow' } })
      expect(result).toEqual(mockWorkflow)
    })

    it('rejects empty name', async () => {
      const caller = createCaller(ctx)
      await expect(caller.workflow.create({ name: '' })).rejects.toThrow()
    })
  })

  describe('updateStatus', () => {
    it('updates workflow status', async () => {
      const updated = { ...mockWorkflow, status: WorkflowStatus.ACTIVE }
      vi.mocked(ctx.prisma.workflow.update).mockResolvedValue(updated)
      const caller = createCaller(ctx)
      const result = await caller.workflow.updateStatus({ id: '1', status: WorkflowStatus.ACTIVE })
      expect(result.status).toBe(WorkflowStatus.ACTIVE)
    })
  })

  describe('delete', () => {
    it('deletes a workflow', async () => {
      vi.mocked(ctx.prisma.workflow.delete).mockResolvedValue(mockWorkflow)
      const caller = createCaller(ctx)
      await caller.workflow.delete({ id: '1' })
      expect(ctx.prisma.workflow.delete).toHaveBeenCalledWith({ where: { id: '1' } })
    })
  })
})
