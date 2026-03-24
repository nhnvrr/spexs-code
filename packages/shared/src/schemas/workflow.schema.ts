import { z } from 'zod'

export const RecipientSchema = z.discriminatedUnion('channel', [
  z.object({ channel: z.literal('in_app'), target: z.string().default('') }),
  z.object({ channel: z.literal('email'), target: z.string().min(1, 'Target is required') }),
])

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

const INVALID_VARS: Record<'threshold' | 'variance', string[]> = {
  threshold: ['baseValue', 'deviationPercent'],
  variance: ['operator', 'thresholdValue'],
}

function validateMessageVars(
  data: { triggerType: 'threshold' | 'variance'; outputMessage: string },
  ctx: z.RefinementCtx,
) {
  const used = [...data.outputMessage.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1])
  const invalid = used.filter((v) => INVALID_VARS[data.triggerType].includes(v))
  if (invalid.length > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Message uses variables not available for ${data.triggerType}: ${invalid.map((v) => `{{${v}}}`).join(', ')}`,
      path: ['outputMessage'],
    })
  }
}

export const CreateWorkflowSchema = z
  .discriminatedUnion('triggerType', [ThresholdWorkflowSchema, VarianceWorkflowSchema])
  .superRefine(validateMessageVars)

export const UpdateWorkflowSchema = z
  .discriminatedUnion('triggerType', [
    ThresholdWorkflowSchema.extend({ id: z.string() }),
    VarianceWorkflowSchema.extend({ id: z.string() }),
  ])
  .superRefine(validateMessageVars)

export type RecipientInput = z.infer<typeof RecipientSchema>
export type CreateWorkflowInput = z.infer<typeof CreateWorkflowSchema>
export type UpdateWorkflowInput = z.infer<typeof UpdateWorkflowSchema>
