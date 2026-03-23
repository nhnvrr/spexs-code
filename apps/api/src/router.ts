import { router } from './trpc/context.js'
import { workflowRouter } from './routers/workflow.js'

export const appRouter = router({
  workflow: workflowRouter,
})

export type AppRouter = typeof appRouter
