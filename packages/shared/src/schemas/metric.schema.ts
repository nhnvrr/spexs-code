import { z } from 'zod'

export const UpsertMetricSchema = z.object({
  name: z.string().min(1, 'Metric name is required'),
  value: z.number(),
})

export type UpsertMetricInput = z.infer<typeof UpsertMetricSchema>
