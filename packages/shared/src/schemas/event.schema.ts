import { z } from 'zod'

export const ListEventsSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  workflowId: z.string().optional(),
  status: z.enum(['OPEN', 'RESOLVED']).optional(),
})

export type ListEventsInput = z.infer<typeof ListEventsSchema>
