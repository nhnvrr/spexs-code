import { z } from 'zod'

export const ListEventsSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  workflowId: z.string().optional(),
  status: z.enum(['OPEN', 'RESOLVED']).optional(),
})

export const SnoozeEventSchema = z.object({
  id: z.string(),
  minutes: z.number().int().min(1).max(1440),
})

export const ResolveEventSchema = z
  .object({
    id: z.string(),
    author: z.string().min(1).optional(),
    comment: z.string().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    const hasAuthor = Boolean(data.author)
    const hasComment = Boolean(data.comment)
    if (hasAuthor && !hasComment) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Comment is required when author is provided',
        path: ['comment'],
      })
    }
    if (hasComment && !hasAuthor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Author is required when comment is provided',
        path: ['author'],
      })
    }
  })

export type ListEventsInput = z.infer<typeof ListEventsSchema>
export type SnoozeEventInput = z.infer<typeof SnoozeEventSchema>
export type ResolveEventInput = z.infer<typeof ResolveEventSchema>
