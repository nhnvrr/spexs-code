'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { TriggerNodeData } from '../utils/serialization'

const OPERATORS = ['gt', 'lt', 'gte', 'lte', 'eq', 'neq'] as const
const OPERATOR_LABELS: Record<string, string> = {
  gt: '>', lt: '<', gte: '>=', lte: '<=', eq: '=', neq: '≠',
}

const cardStyle: React.CSSProperties = {
  backgroundColor: '#313f48',
  border: '2px solid #f8c26a',
  borderRadius: '0.5rem',
  padding: '1rem',
  minWidth: '260px',
  color: '#fffbf5',
}

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#f8c26a',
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

export function TriggerNode({ data, id }: NodeProps) {
  const d = data as TriggerNodeData
  const update = (patch: Partial<TriggerNodeData>) => {
    const event = new CustomEvent('node-update', { detail: { id, patch } })
    window.dispatchEvent(event)
  }

  return (
    <div style={cardStyle}>
      <p style={{ margin: '0 0 0.75rem', fontWeight: 700, fontSize: '0.8rem', color: '#f8c26a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Trigger
      </p>

      <label style={labelStyle}>Type</label>
      <select
        style={{ ...inputStyle }}
        value={d.triggerType}
        onChange={(e) => update({ triggerType: e.target.value as 'threshold' | 'variance' })}
      >
        <option value="threshold">Threshold</option>
        <option value="variance">Variance</option>
      </select>

      <label style={labelStyle}>Metric name</label>
      <input
        style={inputStyle}
        value={d.metricName}
        placeholder="e.g. cpu_usage"
        onChange={(e) => update({ metricName: e.target.value })}
      />

      {d.triggerType === 'threshold' && (
        <>
          <label style={labelStyle}>Operator</label>
          <select
            style={{ ...inputStyle }}
            value={d.operator}
            onChange={(e) => update({ operator: e.target.value as TriggerNodeData['operator'] })}
          >
            {OPERATORS.map((op) => (
              <option key={op} value={op}>{OPERATOR_LABELS[op]} ({op})</option>
            ))}
          </select>

          <label style={labelStyle}>Threshold value</label>
          <input
            style={inputStyle}
            type="number"
            value={d.thresholdValue}
            onChange={(e) => update({ thresholdValue: Number(e.target.value) })}
          />
        </>
      )}

      {d.triggerType === 'variance' && (
        <>
          <label style={labelStyle}>Base value</label>
          <input
            style={inputStyle}
            type="number"
            value={d.baseValue}
            onChange={(e) => update({ baseValue: Number(e.target.value) })}
          />

          <label style={labelStyle}>Deviation %</label>
          <input
            style={inputStyle}
            type="number"
            value={d.deviationPercent}
            min={0}
            max={100}
            onChange={(e) => update({ deviationPercent: Number(e.target.value) })}
          />
        </>
      )}

      <Handle type="source" position={Position.Bottom} style={{ backgroundColor: '#f8c26a' }} />
    </div>
  )
}
