import { router } from './trpc/context.js'
import { workflowRouter } from './routers/workflow.js'
import { eventRouter } from './routers/event.js'
import { metricRouter } from './routers/metric.js'

export const appRouter = router({
  workflow: workflowRouter,
  event: eventRouter,
  metric: metricRouter,
})

export type AppRouter = typeof appRouter
