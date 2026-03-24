import { z } from 'zod'

export const RecipientSchema = z.object({
  channel: z.enum(['in_app', 'email']),
  target: z.string().min(1, 'Target is required'),
})

const BaseWorkflowSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  active: z.boolean().default(true),
  outputMessage: z.string().min(1, 'Output message is required'),
  recipients: z.array(RecipientSchema).min(1, 'At least one recipient is required'),
})

export const ThresholdWorkflowSchema = BaseWorkflowSchema.extend({
  triggerType: z.literal('threshold'),
  metricName: z.string().min(1, 'Metric name is required'),
  operator: z.enum(['gt', 'lt', 'gte', 'lte', 'eq', 'neq']),
  thresholdValue: z.number(),
})

export const VarianceWorkflowSchema = BaseWorkflowSchema.extend({
  triggerType: z.literal('variance'),
  metricName: z.string().min(1, 'Metric name is required'),
  baseValue: z.number(),
  deviationPercent: z.number().min(0).max(100),
})

export const CreateWorkflowSchema = z.discriminatedUnion('triggerType', [
  ThresholdWorkflowSchema,
  VarianceWorkflowSchema,
])

export const UpdateWorkflowSchema = z.discriminatedUnion('triggerType', [
  ThresholdWorkflowSchema.extend({ id: z.string() }),
  VarianceWorkflowSchema.extend({ id: z.string() }),
])

export type RecipientInput = z.infer<typeof RecipientSchema>
export type CreateWorkflowInput = z.infer<typeof CreateWorkflowSchema>
export type UpdateWorkflowInput = z.infer<typeof UpdateWorkflowSchema>
