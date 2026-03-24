'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { RecipientNodeData } from '../utils/serialization'

const cardStyle: React.CSSProperties = {
  backgroundColor: '#313f48',
  border: '2px solid #5fa77b',
  borderRadius: '0.5rem',
  padding: '1rem',
  minWidth: '260px',
  color: '#fffbf5',
}

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#5fa77b',
  fontWeight: 600,
  marginBottom: '0.25rem',
  display: 'block',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  backgroundColor: '#101922',
  border: '1px solid #4a5a66',
  borderRadius: '0.25rem',
  color: '#fffbf5',
  padding: '0.35rem 0.5rem',
  fontSize: '0.85rem',
  marginBottom: '0.5rem',
  boxSizing: 'border-box',
}

export function RecipientNode({ data, id }: NodeProps) {
  const d = data as RecipientNodeData
  const update = (patch: Partial<RecipientNodeData>) => {
    const event = new CustomEvent('node-update', { detail: { id, patch } })
    window.dispatchEvent(event)
  }

  const remove = () => {
    const event = new CustomEvent('node-remove', { detail: { id } })
    window.dispatchEvent(event)
  }

  return (
    <div style={cardStyle}>
      <Handle type="target" position={Position.Top} style={{ backgroundColor: '#5fa77b' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: '0.8rem', color: '#5fa77b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Recipient
        </p>
        <button
          onClick={remove}
          style={{ background: 'none', border: 'none', color: '#d36c62', cursor: 'pointer', fontSize: '1rem', padding: '0 0.25rem' }}
          title="Remove recipient"
        >
          ×
        </button>
      </div>

      <label style={labelStyle}>Channel</label>
      <select
        style={{ ...inputStyle }}
        value={d.channel}
        onChange={(e) => update({ channel: e.target.value as 'in_app' | 'email' })}
      >
        <option value="email">Email</option>
        <option value="in_app">In-app</option>
      </select>

      <label style={labelStyle}>Target</label>
      <input
        style={{ ...inputStyle, marginBottom: 0 }}
        value={d.target}
        placeholder={d.channel === 'email' ? 'user@example.com' : 'user-id'}
        onChange={(e) => update({ target: e.target.value })}
      />
    </div>
  )
}
