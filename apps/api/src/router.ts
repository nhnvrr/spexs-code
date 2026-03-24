import { router } from './trpc/context.js'
import { workflowRouter } from './routers/workflow.js'
import { eventRouter } from './routers/event.js'

export const appRouter = router({
  workflow: workflowRouter,
  event: eventRouter,
})

export type AppRouter = typeof appRouter
