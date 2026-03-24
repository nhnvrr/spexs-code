'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Label, Textarea } from '@/components/ui'
import type { MessageNodeData } from '../utils/serialization'

const accent = '#c27f55'

export function MessageNode({ data, id }: NodeProps) {
  const d = data as MessageNodeData

  const update = (patch: Partial<MessageNodeData>) => {
    window.dispatchEvent(new CustomEvent('node-update', { detail: { id, patch } }))
  }

  return (
    <div
      style={{
        backgroundColor: '#313f48',
        border: `2px solid ${accent}`,
        borderRadius: '0.5rem',
        padding: '1rem',
        minWidth: '320px',
        color: '#fffbf5',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ backgroundColor: accent, border: 'none' }} />

      <p
        style={{
          margin: '0 0 0.85rem',
          fontWeight: 700,
          fontSize: '0.72rem',
          color: accent,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
        }}
      >
        Message
      </p>

      <div>
        <Label accent={accent} htmlFor={`${id}-msg`}>Output message</Label>
        <Textarea
          id={`${id}-msg`}
          value={d.outputMessage}
          placeholder="e.g. CPU hit {{metricValue}}% on {{metricName}}"
          onChange={(e) => update({ outputMessage: e.target.value })}
          onFocus={(e) => (e.currentTarget.style.borderColor = accent)}
          onBlur={(e) => (e.currentTarget.style.borderColor = '#4a5a66')}
        />
        <p
          style={{
            fontSize: '0.68rem',
            color: '#fffbf5',
            opacity: 0.4,
            marginTop: '0.4rem',
            lineHeight: 1.5,
          }}
        >
          Variables: {'{{metricName}}'}, {'{{metricValue}}'}, {'{{workflowName}}'},{' '}
          {'{{eventId}}'}, {'{{operator}}'}, {'{{thresholdValue}}'}, {'{{baseValue}}'},
          {' '}{'{{deviationPercent}}'}
        </p>
      </div>

      <Handle type="source" position={Position.Bottom} style={{ backgroundColor: accent, border: 'none' }} />
    </div>
  )
}
