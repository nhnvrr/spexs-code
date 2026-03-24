'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { MessageNodeData } from '../utils/serialization'

const cardStyle: React.CSSProperties = {
  backgroundColor: '#313f48',
  border: '2px solid #c27f55',
  borderRadius: '0.5rem',
  padding: '1rem',
  minWidth: '260px',
  color: '#fffbf5',
}

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#c27f55',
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
  boxSizing: 'border-box',
  resize: 'vertical',
  minHeight: '80px',
}

const hintStyle: React.CSSProperties = {
  fontSize: '0.7rem',
  color: '#fffbf5',
  opacity: 0.4,
  marginTop: '0.35rem',
}

export function MessageNode({ data, id }: NodeProps) {
  const d = data as MessageNodeData
  const update = (patch: Partial<MessageNodeData>) => {
    const event = new CustomEvent('node-update', { detail: { id, patch } })
    window.dispatchEvent(event)
  }

  return (
    <div style={cardStyle}>
      <Handle type="target" position={Position.Top} style={{ backgroundColor: '#c27f55' }} />

      <p style={{ margin: '0 0 0.75rem', fontWeight: 700, fontSize: '0.8rem', color: '#c27f55', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Message
      </p>

      <label style={labelStyle}>Output message</label>
      <textarea
        style={inputStyle}
        value={d.outputMessage}
        placeholder="e.g. CPU hit {{metricValue}}% on {{metricName}}"
        onChange={(e) => update({ outputMessage: e.target.value })}
      />
      <p style={hintStyle}>
        Variables: {'{{metricName}}'}, {'{{metricValue}}'}, {'{{workflowName}}'}, {'{{eventId}}'},
        {'{{operator}}'}, {'{{thresholdValue}}'}, {'{{baseValue}}'}, {'{{deviationPercent}}'}
      </p>

      <Handle type="source" position={Position.Bottom} style={{ backgroundColor: '#c27f55' }} />
    </div>
  )
}
