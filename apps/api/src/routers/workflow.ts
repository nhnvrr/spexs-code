import { z } from 'zod'
import { WorkflowStatus } from '@repo/db'
import { router, publicProcedure } from '../trpc/context.js'

export const workflowRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.prisma.workflow.findMany({ orderBy: { createdAt: 'desc' } })
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const workflow = await ctx.prisma.workflow.findUnique({ where: { id: input.id } })
      if (!workflow) throw new Error(`Workflow with id ${input.id} not found`)
      return workflow
    }),

  create: publicProcedure
    .input(z.object({
      name: z.string().min(1),
      description: z.string().optional(),
      status: z.nativeEnum(WorkflowStatus).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.workflow.create({ data: input })
    }),

  updateStatus: publicProcedure
    .input(z.object({
      id: z.string(),
      status: z.nativeEnum(WorkflowStatus),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.workflow.update({
        where: { id: input.id },
        data: { status: input.status },
      })
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.workflow.delete({ where: { id: input.id } })
    }),
})
