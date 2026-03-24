import { notFound } from 'next/navigation'
import { TRPCClientError } from '@trpc/client'
import { trpcServer } from '@/lib/trpc-server'
import { WorkflowBuilder } from '@/components/workflow-builder/WorkflowBuilder'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditWorkflowPage({ params }: Props) {
  const { id } = await params

  let workflow
  try {
    workflow = await trpcServer.workflow.getById.query({ id })
  } catch (e) {
    if (e instanceof TRPCClientError && e.data?.code === 'NOT_FOUND') {
      notFound()
    }
    throw e
  }

  return (
    <WorkflowBuilder
      mode="edit"
      initialWorkflow={{
        id: workflow.id,
        name: workflow.name,
        active: workflow.active,
        triggerType: workflow.triggerType,
        metricName: workflow.metricName,
        operator: workflow.operator,
        thresholdValue: workflow.thresholdValue,
        baseValue: workflow.baseValue,
        deviationPercent: workflow.deviationPercent,
        outputMessage: workflow.outputMessage,
        recipients: workflow.recipients.map((r: { channel: string; target: string }) => ({
          channel: r.channel,
          target: r.target,
        })),
      }}
    />
  )
}
