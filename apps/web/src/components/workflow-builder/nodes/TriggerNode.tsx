'use client'

import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Label, TextInput, Select } from '@/components/ui'
import type { TriggerNodeData } from '../utils/serialization'
import { useFlowDirection } from '../FlowDirectionContext'

const TRIGGER_OPTIONS = [
  { value: 'threshold', label: 'Threshold' },
  { value: 'variance', label: 'Variance' },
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
  const metricOptions = d.metricOptions ?? []
  const metricPlaceholder = d.metricPlaceholder ?? 'Select a metric…'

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
          options={metricOptions}
          accent={accent}
          placeholder={metricPlaceholder}
        />
        {metricOptions.length === 0 && (
          <p
            style={{ margin: '0.35rem 0 0', fontSize: '0.72rem', color: '#1c1714', opacity: 0.45 }}
          >
            Load or update metrics in backend before creating the workflow.
          </p>
        )}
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
