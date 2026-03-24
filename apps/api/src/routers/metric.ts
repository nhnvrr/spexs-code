import { UpsertMetricSchema } from '@repo/shared'
import { router, publicProcedure } from '../trpc/context.js'
import { triggerWorkflowWithMetric } from './workflow.js'

export const metricRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    return ctx.prisma.metric.findMany({
      orderBy: { updatedAt: 'desc' },
    })
  }),

  upsert: publicProcedure.input(UpsertMetricSchema).mutation(async ({ ctx, input }) => {
    const metric = await ctx.prisma.metric.upsert({
      where: { name: input.name },
      update: { value: input.value },
      create: {
        name: input.name,
        value: input.value,
      },
    })

    const workflows = await ctx.prisma.workflow.findMany({
      where: {
        active: true,
        metricName: metric.name,
      },
      include: { recipients: true },
    })

    const results = await Promise.all(
      workflows.map(async (workflow) => ({
        workflowId: workflow.id,
        workflowName: workflow.name,
        result: await triggerWorkflowWithMetric(ctx.prisma, workflow, metric),
      })),
    )

    return {
      metric,
      checkedWorkflows: workflows.length,
      triggeredWorkflowIds: results
        .filter((entry) => entry.result.status === 'triggered')
        .map((entry) => entry.workflowId),
      alreadyOpenWorkflowIds: results
        .filter((entry) => entry.result.status === 'already_open')
        .map((entry) => entry.workflowId),
    }
  }),
})
