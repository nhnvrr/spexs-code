'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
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
import { TriggerNode } from './nodes/TriggerNode'
import { MessageNode } from './nodes/MessageNode'
import { RecipientNode } from './nodes/RecipientNode'
import { serializeCanvas } from './utils/serialization'
import type { TriggerNodeData, MessageNodeData, RecipientNodeData } from './utils/serialization'

const nodeTypes = {
  triggerNode: TriggerNode,
  messageNode: MessageNode,
  recipientNode: RecipientNode,
}

function makeDefaultNodes(): Node[] {
  return [
    {
      id: 'trigger-1',
      type: 'triggerNode',
      position: { x: 80, y: 40 },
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
      position: { x: 80, y: 360 },
      data: { outputMessage: '' } satisfies MessageNodeData,
    },
    {
      id: 'recipient-1',
      type: 'recipientNode',
      position: { x: 80, y: 620 },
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

function initNodesFromWorkflow(w: EditWorkflowBuilderProps['initialWorkflow']): Node[] {
  const triggerData: TriggerNodeData = {
    triggerType: w.triggerType as 'threshold' | 'variance',
    metricName: w.metricName ?? '',
    operator: (w.operator as TriggerNodeData['operator']) ?? 'gt',
    thresholdValue: w.thresholdValue ?? 0,
    baseValue: w.baseValue ?? 0,
    deviationPercent: w.deviationPercent ?? 10,
  }

  const nodes: Node[] = [
    { id: 'trigger-1', type: 'triggerNode', position: { x: 80, y: 40 }, data: triggerData },
    {
      id: 'message-1',
      type: 'messageNode',
      position: { x: 80, y: 360 },
      data: { outputMessage: w.outputMessage } satisfies MessageNodeData,
    },
  ]

  w.recipients.forEach((r, i) => {
    nodes.push({
      id: `recipient-${i + 1}`,
      type: 'recipientNode',
      position: { x: 80, y: 620 + i * 200 },
      data: { channel: r.channel as 'email' | 'in_app', target: r.target } satisfies RecipientNodeData,
    })
  })

  return nodes
}

function initEdgesFromWorkflow(w: EditWorkflowBuilderProps['initialWorkflow']): Edge[] {
  const edges: Edge[] = [
    { id: 'e-trigger-message', source: 'trigger-1', target: 'message-1' },
  ]
  w.recipients.forEach((_, i) => {
    edges.push({
      id: `e-message-recipient-${i + 1}`,
      source: 'message-1',
      target: `recipient-${i + 1}`,
    })
  })
  return edges
}

export function WorkflowBuilder(props: Props) {
  const router = useRouter()
  const isEdit = props.mode === 'edit'
  const initial = isEdit ? (props as EditWorkflowBuilderProps).initialWorkflow : undefined

  const [name, setName] = useState(initial?.name ?? '')
  const [active, setActive] = useState(initial?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  const [nodes, setNodes, onNodesChange] = useNodesState(
    isEdit && initial ? initNodesFromWorkflow(initial) : makeDefaultNodes()
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    isEdit && initial ? initEdgesFromWorkflow(initial) : makeDefaultEdges()
  )

  const createMutation = trpc.workflow.create.useMutation({
    onSuccess: () => router.push('/'),
    onError: (e) => setError(e.message),
  })

  const updateMutation = trpc.workflow.update.useMutation({
    onSuccess: () => router.push('/'),
    onError: (e) => setError(e.message),
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  // Handle node data updates via custom events from node components
  useEffect(() => {
    function onNodeUpdate(e: Event) {
      const { id, patch } = (e as CustomEvent).detail as { id: string; patch: Record<string, unknown> }
      setNodes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n))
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
    [setEdges]
  )

  const addRecipient = () => {
    const recipientIds = nodes.filter((n) => n.type === 'recipientNode').map((n) => n.id)
    const nextIndex = recipientIds.length + 1
    const id = `recipient-${nextIndex}`
    const yOffset = 620 + (nextIndex - 1) * 200
    setNodes((prev) => [
      ...prev,
      {
        id,
        type: 'recipientNode',
        position: { x: 80, y: yOffset },
        data: { channel: 'email', target: '' } satisfies RecipientNodeData,
      },
    ])
    setEdges((prev) => [
      ...prev,
      { id: `e-message-${id}`, source: 'message-1', target: id },
    ])
  }

  const handleSave = () => {
    setError(null)
    const payload = serializeCanvas(name, active, nodes)
    if (!payload) {
      setError('Canvas is missing trigger or message node.')
      return
    }

    const parsed = CreateWorkflowSchema.safeParse(payload)
    if (!parsed.success) {
      const msgs = parsed.error.errors.map((e) => e.message).join(', ')
      setError(msgs)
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#101922' }}>
      {/* Toolbar */}
      <div
        style={{
          backgroundColor: '#1c2a35',
          borderBottom: '1px solid #313f48',
          padding: '0.75rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Workflow name"
          style={{
            backgroundColor: '#101922',
            border: '1px solid #4a5a66',
            borderRadius: '0.375rem',
            color: '#fffbf5',
            padding: '0.4rem 0.75rem',
            fontSize: '0.95rem',
            flex: 1,
            minWidth: '200px',
            maxWidth: '320px',
          }}
        />

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fffbf5', fontSize: '0.9rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            style={{ accentColor: '#f8c26a', width: '1rem', height: '1rem' }}
          />
          Active
        </label>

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

        {error && (
          <span style={{ color: '#d36c62', fontSize: '0.85rem', maxWidth: '300px' }}>{error}</span>
        )}

        <button
          onClick={() => router.push('/')}
          style={{
            backgroundColor: 'transparent',
            border: '1px solid #4a5a66',
            color: '#fffbf5',
            opacity: 0.6,
            borderRadius: '0.375rem',
            padding: '0.4rem 0.75rem',
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Cancel
        </button>

        <button
          onClick={handleSave}
          disabled={isPending}
          style={{
            backgroundColor: '#f8c26a',
            border: 'none',
            color: '#101922',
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
          style={{ backgroundColor: '#101922' }}
        >
          <Background color="#1c2a35" variant={BackgroundVariant.Dots} gap={20} />
          <Controls style={{ backgroundColor: '#313f48', border: '1px solid #4a5a66' }} />
        </ReactFlow>
      </div>
    </div>
  )
}
