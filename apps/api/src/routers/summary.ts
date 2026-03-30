import { z } from 'zod'
import { router, publicProcedure } from '../trpc/context.js'
import {
  runDailySummary,
  todayIn,
  type DailySummarySnapshot,
} from '../jobs/daily-summary.service.js'

export const summaryRouter = router({
  latest: publicProcedure
    .input(z.object({ timezone: z.string().default('UTC') }))
    .query(async ({ ctx, input }) => {
      const run = await ctx.prisma.dailySummaryRun.findFirst({
        where: { timezone: input.timezone },
        orderBy: { summaryDate: 'desc' },
      })
      if (!run) return null
      return {
        id: run.id,
        summaryDate: run.summaryDate,
        timezone: run.timezone,
        generatedAt: run.generatedAt,
        snapshot: JSON.parse(run.snapshot) as DailySummarySnapshot,
      }
    }),

  generate: publicProcedure
    .input(
      z.object({
        date: z.string().optional(),
        timezone: z.string().default('UTC'),
        recalculate: z.boolean().default(false),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const date = input.date ?? todayIn(input.timezone)
      const result = await runDailySummary(ctx.prisma, date, input.timezone, input.recalculate)
      return {
        status: result.status,
        summaryDate: result.run.summaryDate,
        timezone: result.run.timezone,
        generatedAt: result.run.generatedAt,
        snapshot: JSON.parse(result.run.snapshot) as DailySummarySnapshot,
      }
    }),
})
