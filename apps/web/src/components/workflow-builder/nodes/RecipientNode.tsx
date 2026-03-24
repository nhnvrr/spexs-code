'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Label, TextInput, Select } from '@/components/ui'
import type { RecipientNodeData } from '../utils/serialization'
import { useFlowDirection } from '../FlowDirectionContext'

const CHANNEL_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'in_app', label: 'In-app' },
]

const accent = '#5fa77b'

export function RecipientNode({ data, id }: NodeProps) {
  const d = data as RecipientNodeData
  const direction = useFlowDirection()

  const update = (patch: Partial<RecipientNodeData>) => {
    window.dispatchEvent(new CustomEvent('node-update', { detail: { id, patch } }))
  }

  const remove = () => {
    window.dispatchEvent(new CustomEvent('node-remove', { detail: { id } }))
  }

  return (
    <div
      style={{
        backgroundColor: '#e2dcd6',
        border: `2px solid ${accent}`,
        borderRadius: '0.5rem',
        padding: '1rem',
        minWidth: '260px',
        color: '#1c1714',
      }}
    >
      <Handle
        type="target"
        position={direction === 'horizontal' ? Position.Left : Position.Top}
        style={{ backgroundColor: accent, border: 'none' }}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.85rem',
        }}
      >
        <p
          style={{
            margin: 0,
            fontWeight: 700,
            fontSize: '0.72rem',
            color: accent,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          Recipient
        </p>
        <button
          onClick={remove}
          title="Remove recipient"
          style={{
            background: 'none',
            border: 'none',
            color: '#d36c62',
            cursor: 'pointer',
            fontSize: '1.1rem',
            lineHeight: 1,
            padding: '0 0.1rem',
            opacity: 0.7,
            transition: 'opacity 0.15s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.7')}
        >
          ×
        </button>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <Label accent={accent} htmlFor={`${id}-channel`}>
          Channel
        </Label>
        <Select
          id={`${id}-channel`}
          value={d.channel}
          onValueChange={(v) => update({ channel: v as 'email' | 'in_app' })}
          options={CHANNEL_OPTIONS}
          accent={accent}
        />
      </div>

      {d.channel === 'email' ? (
        <div>
          <Label accent={accent} htmlFor={`${id}-target`}>
            Target
          </Label>
          <TextInput
            id={`${id}-target`}
            value={d.target}
            placeholder="user@example.com"
            onChange={(e) => update({ target: e.target.value })}
            onFocus={(e) => (e.currentTarget.style.borderColor = accent)}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#4a5a66')}
          />
        </div>
      ) : (
        <p
          style={{
            margin: 0,
            fontSize: '0.78rem',
            color: '#1c1714',
            opacity: 0.5,
            fontStyle: 'italic',
          }}
        >
          Delivered as in-app toast
        </p>
      )}
    </div>
  )
}
