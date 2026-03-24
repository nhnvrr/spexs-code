import type { Node } from '@xyflow/react'
import type { CreateWorkflowInput } from '@repo/shared'

export type MetricOption = {
  value: string
  label: string
}

export type TriggerNodeData = {
  triggerType: 'threshold' | 'variance'
  metricName: string
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'neq'
  thresholdValue: number
  baseValue: number
  deviationPercent: number
  metricOptions?: MetricOption[]
  metricPlaceholder?: string
}

export type MessageNodeData = {
  outputMessage: string
  triggerType?: 'threshold' | 'variance'
}

export type RecipientNodeData = {
  channel: 'in_app' | 'email'
  target: string
}

export function serializeCanvas(
  name: string,
  active: boolean,
  nodes: Node[],
): CreateWorkflowInput | null {
  const triggerNode = nodes.find((n) => n.type === 'triggerNode')
  const messageNode = nodes.find((n) => n.type === 'messageNode')
  const recipientNodes = nodes.filter((n) => n.type === 'recipientNode')

  if (!triggerNode || !messageNode) return null

  const td = triggerNode.data as TriggerNodeData
  const md = messageNode.data as MessageNodeData
  const recipients = recipientNodes.map((n) => {
    const d = n.data as RecipientNodeData
    return { channel: d.channel, target: d.target }
  })

  if (td.triggerType === 'threshold') {
    return {
      name,
      active,
      triggerType: 'threshold',
      metricName: td.metricName,
      operator: td.operator,
      thresholdValue: td.thresholdValue,
      outputMessage: md.outputMessage,
      recipients,
    }
  } else {
    return {
      name,
      active,
      triggerType: 'variance',
      metricName: td.metricName,
      baseValue: td.baseValue,
      deviationPercent: td.deviationPercent,
      outputMessage: md.outputMessage,
      recipients,
    }
  }
}
