'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Label, TextInput, Select } from '@/components/ui'
import type { TriggerNodeData } from '../utils/serialization'
import { useFlowDirection } from '../FlowDirectionContext'

const TRIGGER_OPTIONS = [
  { value: 'threshold', label: 'Threshold' },
  { value: 'variance', label: 'Variance' },
]

const METRIC_OPTIONS = [
  { value: 'daily_revenue', label: 'daily_revenue' },
  { value: 'monthly_revenue', label: 'monthly_revenue' },
  { value: 'conversion_rate', label: 'conversion_rate' },
  { value: 'active_users', label: 'active_users' },
  { value: 'error_rate', label: 'error_rate' },
  { value: 'response_time', label: 'response_time' },
  { value: 'cpu_usage', label: 'cpu_usage' },
  { value: 'memory_usage', label: 'memory_usage' },
  { value: 'request_count', label: 'request_count' },
]

const OPERATOR_OPTIONS = [
  { value: 'gt', label: '> greater than' },
  { value: 'lt', label: '< less than' },
  { value: 'gte', label: '>= greater or equal' },
  { value: 'lte', label: '<= less or equal' },
  { value: 'eq', label: '= equal' },
  { value: 'neq', label: '≠ not equal' },
]

const accent = '#c07800'

export function TriggerNode({ data, id }: NodeProps) {
  const d = data as TriggerNodeData
  const direction = useFlowDirection()

  const update = (patch: Partial<TriggerNodeData>) => {
    window.dispatchEvent(new CustomEvent('node-update', { detail: { id, patch } }))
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
        Trigger
      </p>

      <div style={{ marginBottom: '0.75rem' }}>
        <Label accent={accent} htmlFor={`${id}-type`}>
          Type
        </Label>
        <Select
          id={`${id}-type`}
          value={d.triggerType}
          onValueChange={(v) => update({ triggerType: v as 'threshold' | 'variance' })}
          options={TRIGGER_OPTIONS}
          accent={accent}
        />
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <Label accent={accent} htmlFor={`${id}-metric`}>
          Metric name
        </Label>
        <Select
          id={`${id}-metric`}
          value={d.metricName || ''}
          onValueChange={(v) => update({ metricName: v })}
          options={METRIC_OPTIONS}
          accent={accent}
          placeholder="Select a metric…"
        />
      </div>

      {d.triggerType === 'threshold' && (
        <>
          <div style={{ marginBottom: '0.75rem' }}>
            <Label accent={accent} htmlFor={`${id}-op`}>
              Operator
            </Label>
            <Select
              id={`${id}-op`}
              value={d.operator}
              onValueChange={(v) => update({ operator: v as TriggerNodeData['operator'] })}
              options={OPERATOR_OPTIONS}
              accent={accent}
            />
          </div>

          <div>
            <Label accent={accent} htmlFor={`${id}-threshold`}>
              Threshold value
            </Label>
            <TextInput
              id={`${id}-threshold`}
              type="number"
              value={d.thresholdValue}
              onChange={(e) => update({ thresholdValue: Number(e.target.value) })}
              onFocus={(e) => e.target.select()}
            />
          </div>
        </>
      )}

      {d.triggerType === 'variance' && (
        <>
          <div style={{ marginBottom: '0.75rem' }}>
            <Label accent={accent} htmlFor={`${id}-base`}>
              Base value
            </Label>
            <TextInput
              id={`${id}-base`}
              type="number"
              value={d.baseValue}
              onChange={(e) => update({ baseValue: Number(e.target.value) })}
              onFocus={(e) => e.target.select()}
            />
          </div>

          <div>
            <Label accent={accent} htmlFor={`${id}-dev`}>
              Deviation %
            </Label>
            <TextInput
              id={`${id}-dev`}
              type="number"
              value={d.deviationPercent}
              min={0}
              max={100}
              onChange={(e) => update({ deviationPercent: Number(e.target.value) })}
              onFocus={(e) => e.target.select()}
            />
          </div>
        </>
      )}

      <Handle
        type="source"
        position={direction === 'horizontal' ? Position.Right : Position.Bottom}
        style={{ backgroundColor: accent, border: 'none' }}
      />
    </div>
  )
}
