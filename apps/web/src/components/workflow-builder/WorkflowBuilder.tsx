'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { FlowDirectionContext, type FlowDirection } from './FlowDirectionContext'
import {
  ReactFlow,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  Background,
  BackgroundVariant,
  Controls,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { trpc } from '@/lib/trpc'
import { CreateWorkflowSchema } from '@repo/shared'
import { TextInput, Checkbox } from '@/components/ui'
import { TriggerNode } from './nodes/TriggerNode'
import { MessageNode } from './nodes/MessageNode'
import { RecipientNode } from './nodes/RecipientNode'
import { serializeCanvas } from './utils/serialization'
import type {
  TriggerNodeData,
  MessageNodeData,
  RecipientNodeData,
  MetricOption,
} from './utils/serialization'

const EMPTY_METRICS: Array<{ name: string }> = []

function sameMetricOptions(left: MetricOption[] | undefined, right: MetricOption[]): boolean {
  if (!left) return right.length === 0
  if (left.length !== right.length) return false

  return left.every((option, index) => {
    const next = right[index]
    return next !== undefined && option.value === next.value && option.label === next.label
  })
}

const nodeTypes = {
  triggerNode: TriggerNode,
  messageNode: MessageNode,
  recipientNode: RecipientNode,
}

// Node widths/heights (approximate) used for layout calculations
const NODE_W = { trigger: 280, message: 600, recipient: 280 }
const H_GAP = 140 // horizontal gap between nodes
const V_GAP = 100 // vertical gap between nodes
const NODE_H = { trigger: 320, message: 260, recipient: 160 }

function nodePositions(dir: FlowDirection, recipientCount = 1) {
  if (dir === 'horizontal') {
    const msgX = NODE_W.trigger + H_GAP
    const recX = msgX + NODE_W.message + H_GAP
    const recSpacing = NODE_H.recipient + 40
    return {
      trigger: { x: 0, y: 0 },
      message: { x: msgX, y: 0 },
      recipients: Array.from({ length: recipientCount }, (_, i) => ({
        x: recX,
        y: i * recSpacing,
      })),
    }
  }
  // vertical
  const msgY = NODE_H.trigger + V_GAP
  const recSpacing = NODE_H.recipient + 40
  return {
    trigger: { x: 60, y: 0 },
    message: { x: 60, y: msgY },
    recipients: Array.from({ length: recipientCount }, (_, i) => ({
      x: 60,
      y: msgY + NODE_H.message + V_GAP + i * recSpacing,
    })),
  }
}

function makeDefaultNodes(dir: FlowDirection = 'horizontal'): Node[] {
  const pos = nodePositions(dir)
  return [
    {
      id: 'trigger-1',
      type: 'triggerNode',
      position: pos.trigger,
      data: {
        triggerType: 'threshold',
        metricName: '',
        operator: 'gt',
        thresholdValue: 0,
        baseValue: 0,
        deviationPercent: 10,
      } satisfies TriggerNodeData,
    },
    {
      id: 'message-1',
      type: 'messageNode',
      position: pos.message,
      data: { outputMessage: '', triggerType: 'threshold' } satisfies MessageNodeData,
    },
    {
      id: 'recipient-1',
      type: 'recipientNode',
      position: pos.recipients[0],
      data: { channel: 'email', target: '' } satisfies RecipientNodeData,
    },
  ]
}

function makeDefaultEdges(): Edge[] {
  return [
    { id: 'e-trigger-message', source: 'trigger-1', target: 'message-1' },
    { id: 'e-message-recipient-1', source: 'message-1', target: 'recipient-1' },
  ]
}

interface WorkflowBuilderProps {
  mode: 'create'
  initialWorkflow?: undefined
}

interface EditWorkflowBuilderProps {
  mode: 'edit'
  initialWorkflow: {
    id: string
    name: string
    active: boolean
    triggerType: string
    metricName: string | null
    operator: string | null
    thresholdValue: number | null
    baseValue: number | null
    deviationPercent: number | null
    outputMessage: string
    recipients: { channel: string; target: string }[]
  }
}

type Props = WorkflowBuilderProps | EditWorkflowBuilderProps

function initNodesFromWorkflow(
  w: EditWorkflowBuilderProps['initialWorkflow'],
  dir: FlowDirection = 'horizontal',
): Node[] {
  const pos = nodePositions(dir, w.recipients.length)
  const triggerData: TriggerNodeData = {
    triggerType: w.triggerType as 'threshold' | 'variance',
    metricName: w.metricName ?? '',
    operator: (w.operator as TriggerNodeData['operator']) ?? 'gt',
    thresholdValue: w.thresholdValue ?? 0,
    baseValue: w.baseValue ?? 0,
    deviationPercent: w.deviationPercent ?? 10,
  }

  const nodes: Node[] = [
    { id: 'trigger-1', type: 'triggerNode', position: pos.trigger, data: triggerData },
    {
      id: 'message-1',
      type: 'messageNode',
      position: pos.message,
      data: {
        outputMessage: w.outputMessage,
        triggerType: w.triggerType as 'threshold' | 'variance',
      } satisfies MessageNodeData,
    },
  ]

  w.recipients.forEach((r, i) => {
    nodes.push({
      id: `recipient-${i + 1}`,
      type: 'recipientNode',
      position: pos.recipients[i] ?? pos.recipients[0],
      data: {
        channel: r.channel as 'email' | 'in_app',
        target: r.target,
      } satisfies RecipientNodeData,
    })
  })

  return nodes
}

function initEdgesFromWorkflow(w: EditWorkflowBuilderProps['initialWorkflow']): Edge[] {
  const edges: Edge[] = [{ id: 'e-trigger-message', source: 'trigger-1', target: 'message-1' }]
  w.recipients.forEach((_, i) => {
    edges.push({
      id: `e-message-recipient-${i + 1}`,
      source: 'message-1',
      target: `recipient-${i + 1}`,
    })
  })
  return edges
}

function getDirection(): FlowDirection {
  if (typeof window === 'undefined') return 'horizontal'
  return window.innerWidth < 640 ? 'vertical' : 'horizontal'
}

export function WorkflowBuilder(props: Props) {
  const router = useRouter()
  const isEdit = props.mode === 'edit'
  const initial = isEdit ? (props as EditWorkflowBuilderProps).initialWorkflow : undefined
  const { data: metricsData, isLoading: metricsLoading } = trpc.metric.list.useQuery()
  const metrics = metricsData ?? EMPTY_METRICS

  const [direction, setDirection] = useState<FlowDirection>(getDirection)

  useEffect(() => {
    const handler = () => setDirection(getDirection())
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  const [name, setName] = useState(initial?.name ?? '')
  const [active, setActive] = useState(initial?.active ?? true)

  const [nodes, setNodes, onNodesChange] = useNodesState(
    isEdit && initial ? initNodesFromWorkflow(initial, direction) : makeDefaultNodes(direction),
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    isEdit && initial ? initEdgesFromWorkflow(initial) : makeDefaultEdges(),
  )

  const createMutation = trpc.workflow.create.useMutation({
    onSuccess: () => router.push('/'),
    onError: (e) => toast.error(e.message),
  })

  const updateMutation = trpc.workflow.update.useMutation({
    onSuccess: () => router.push('/'),
    onError: (e) => toast.error(e.message),
  })

  const isPending = createMutation.isPending || updateMutation.isPending
  const metricOptions = useMemo<MetricOption[]>(
    () =>
      [...metrics]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((metric) => ({ value: metric.name, label: metric.name })),
    [metrics],
  )
  const metricPlaceholder = metricsLoading
    ? 'Loading metrics…'
    : metricOptions.length === 0
      ? 'No metrics available'
      : 'Select a metric…'

  useEffect(() => {
    setNodes((prev) => {
      let changed = false

      const next = prev.map((node) => {
        if (node.type !== 'triggerNode') return node

        const data = node.data as TriggerNodeData
        if (
          sameMetricOptions(data.metricOptions, metricOptions) &&
          data.metricPlaceholder === metricPlaceholder
        ) {
          return node
        }

        changed = true
        return {
          ...node,
          data: {
            ...data,
            metricOptions,
            metricPlaceholder,
          },
        }
      })

      return changed ? next : prev
    })
  }, [metricOptions, metricPlaceholder, setNodes])

  // Handle node data updates via custom events from node components
  useEffect(() => {
    function onNodeUpdate(e: Event) {
      const { id, patch } = (e as CustomEvent).detail as {
        id: string
        patch: Record<string, unknown>
      }
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id === id) return { ...n, data: { ...n.data, ...patch } }
          // Keep message node in sync with trigger type
          if (n.type === 'messageNode' && patch.triggerType) {
            return { ...n, data: { ...n.data, triggerType: patch.triggerType } }
          }
          return n
        }),
      )
    }
    function onNodeRemove(e: Event) {
      const { id } = (e as CustomEvent).detail as { id: string }
      setNodes((prev) => prev.filter((n) => n.id !== id))
      setEdges((prev) => prev.filter((ed) => ed.source !== id && ed.target !== id))
    }
    window.addEventListener('node-update', onNodeUpdate)
    window.addEventListener('node-remove', onNodeRemove)
    return () => {
      window.removeEventListener('node-update', onNodeUpdate)
      window.removeEventListener('node-remove', onNodeRemove)
    }
  }, [setNodes, setEdges])

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  )

  const addRecipient = () => {
    const recipientIds = nodes.filter((n) => n.type === 'recipientNode').map((n) => n.id)
    const nextIndex = recipientIds.length + 1
    const id = `recipient-${nextIndex}`
    const pos = nodePositions(direction, nextIndex)
    const newPos = pos.recipients[nextIndex - 1]
    setNodes((prev) => [
      ...prev,
      {
        id,
        type: 'recipientNode',
        position: newPos,
        data: { channel: 'email', target: '' } satisfies RecipientNodeData,
      },
    ])
    setEdges((prev) => [...prev, { id: `e-message-${id}`, source: 'message-1', target: id }])
  }

  const handleSave = () => {
    const payload = serializeCanvas(name, active, nodes)
    if (!payload) {
      toast.error('Canvas is missing trigger or message node.')
      return
    }

    const parsed = CreateWorkflowSchema.safeParse(payload)
    if (!parsed.success) {
      parsed.error.errors.forEach((e) => toast.error(e.message))
      return
    }

    if (isEdit && initial) {
      updateMutation.mutate({ ...parsed.data, id: initial.id })
    } else {
      createMutation.mutate(parsed.data)
    }
  }

  const memoizedNodeTypes = useMemo(() => nodeTypes, [])

  return (
    <FlowDirectionContext.Provider value={direction}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100vh - 52px)',
          backgroundColor: '#f8f6f3',
        }}
      >
        {/* Toolbar */}
        <div
          style={{
            backgroundColor: '#edeae5',
            borderBottom: '1px solid #d6d0ca',
            padding: '0.75rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Workflow name"
            style={{ flex: 1, minWidth: '200px', maxWidth: '320px', fontSize: '0.95rem' }}
          />

          <Checkbox checked={active} onCheckedChange={setActive} label="Active" />

          <button
            onClick={addRecipient}
            style={{
              backgroundColor: 'transparent',
              border: '1px solid #5fa77b',
              color: '#5fa77b',
              borderRadius: '0.375rem',
              padding: '0.4rem 0.75rem',
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            + Add recipient
          </button>

          <div style={{ flex: 1 }} />

          <button
            onClick={() => router.push('/')}
            style={{
              height: '34px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f3eee8',
              border: '1px solid #d4c7b8',
              color: '#4f4339',
              borderRadius: '0.45rem',
              padding: '0 0.8rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={isPending}
            style={{
              backgroundColor: '#c07800',
              border: 'none',
              color: '#1c1714',
              fontWeight: 700,
              borderRadius: '0.375rem',
              padding: '0.4rem 1rem',
              fontSize: '0.85rem',
              cursor: isPending ? 'not-allowed' : 'pointer',
              opacity: isPending ? 0.7 : 1,
            }}
          >
            {isPending ? 'Saving…' : isEdit ? 'Update' : 'Create'}
          </button>
        </div>

        {/* Canvas */}
        <div style={{ flex: 1 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={memoizedNodeTypes}
            fitView
            fitViewOptions={{ padding: 0.35 }}
            colorMode="light"
          >
            <Background color="#d6d0ca" variant={BackgroundVariant.Dots} gap={20} size={1.5} />
            <Controls />
          </ReactFlow>
        </div>
      </div>
    </FlowDirectionContext.Provider>
  )
}
