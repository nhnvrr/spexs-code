'use client'

import { useRef } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Label } from '@/components/ui'
import type { MessageNodeData } from '../utils/serialization'
import { useFlowDirection } from '../FlowDirectionContext'

const accent = '#c27f55'

const VARS = {
  common: [
    { key: 'workflowName', color: '#c07800' },
    { key: 'metricName', color: '#5fa77b' },
    { key: 'metricValue', color: '#5fa77b' },
    { key: 'eventId', color: '#7a9ab5' },
  ],
  threshold: [
    { key: 'operator', color: '#c27f55' },
    { key: 'thresholdValue', color: '#c27f55' },
  ],
  variance: [
    { key: 'baseValue', color: '#9b7fd4' },
    { key: 'deviationPercent', color: '#9b7fd4' },
  ],
} as const

const VAR_COLOR_MAP: Record<string, string> = {}
for (const group of Object.values(VARS)) {
  for (const v of group) VAR_COLOR_MAP[v.key] = v.color
}

const INVALID_FOR: Record<'threshold' | 'variance', string[]> = {
  threshold: ['baseValue', 'deviationPercent'],
  variance: ['operator', 'thresholdValue'],
}

function getInvalidVars(text: string, triggerType: 'threshold' | 'variance'): string[] {
  const used = [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1])
  return used.filter((v) => INVALID_FOR[triggerType].includes(v))
}

function MessagePreview({ text, invalidVars }: { text: string; invalidVars: string[] }) {
  const parts = text.split(/(\{\{\s*\w+\s*\}\})/)
  return (
    <div
      style={{
        fontSize: '0.82rem',
        lineHeight: 1.7,
        color: '#1c1714',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {parts.map((part, i) => {
        const match = part.match(/^\{\{\s*(\w+)\s*\}\}$/)
        if (match) {
          const key = match[1]
          const isInvalid = invalidVars.includes(key)
          const color = isInvalid ? '#d36c62' : (VAR_COLOR_MAP[key] ?? '#7a9ab5')
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                backgroundColor: `${color}22`,
                color,
                border: `1px solid ${color}66`,
                borderRadius: '0.25rem',
                padding: '0 0.4rem',
                fontSize: '0.75rem',
                fontFamily: 'monospace',
                lineHeight: 1.8,
                verticalAlign: 'middle',
                margin: '0 1px',
              }}
            >
              {key}
            </span>
          )
        }
        return <span key={i}>{part}</span>
      })}
    </div>
  )
}

export function MessageNode({ data, id }: NodeProps) {
  const d = data as MessageNodeData
  const triggerType = d.triggerType ?? 'threshold'
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const direction = useFlowDirection()

  const update = (patch: Partial<MessageNodeData>) =>
    window.dispatchEvent(new CustomEvent('node-update', { detail: { id, patch } }))

  const insertVar = (key: string) => {
    const el = textareaRef.current
    const token = `{{${key}}}`
    if (!el) {
      update({ outputMessage: d.outputMessage + token })
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const next = d.outputMessage.slice(0, start) + token + d.outputMessage.slice(end)
    update({ outputMessage: next })
    requestAnimationFrame(() => {
      el.focus()
      const cursor = start + token.length
      el.setSelectionRange(cursor, cursor)
    })
  }

  const typeVars = triggerType === 'threshold' ? VARS.threshold : VARS.variance
  const invalidVars = getInvalidVars(d.outputMessage, triggerType)

  return (
    <div
      style={{
        backgroundColor: '#e2dcd6',
        border: `2px solid ${accent}`,
        borderRadius: '0.5rem',
        padding: '1rem',
        minWidth: '360px',
        color: '#1c1714',
      }}
    >
      <Handle
        type="target"
        position={direction === 'horizontal' ? Position.Left : Position.Top}
        style={{ backgroundColor: accent, border: 'none' }}
      />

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

      {/* Textarea */}
      <div style={{ marginBottom: '0.5rem' }}>
        <Label accent={accent} htmlFor={`${id}-msg`}>
          Output message
        </Label>
        <textarea
          ref={textareaRef}
          id={`${id}-msg`}
          className="nodrag"
          value={d.outputMessage}
          placeholder="Click variables below to build your message…"
          onChange={(e) => update({ outputMessage: e.target.value })}
          style={{
            width: '100%',
            backgroundColor: '#f8f6f3',
            border: '1px solid #b8b0a8',
            borderRadius: '0.375rem',
            color: '#1c1714',
            padding: '0.4rem 0.6rem',
            fontSize: '0.85rem',
            boxSizing: 'border-box',
            outline: 'none',
            resize: 'vertical',
            minHeight: '68px',
            fontFamily: 'inherit',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = accent)}
          onBlur={(e) => (e.currentTarget.style.borderColor = '#b8b0a8')}
        />
      </div>

      {/* Validation warning */}
      {invalidVars.length > 0 && (
        <div
          style={{
            backgroundColor: 'rgba(211,108,98,0.1)',
            border: '1px solid rgba(211,108,98,0.4)',
            borderRadius: '0.375rem',
            padding: '0.35rem 0.6rem',
            marginBottom: '0.5rem',
            fontSize: '0.75rem',
            color: '#d36c62',
            lineHeight: 1.5,
          }}
        >
          ⚠ Variables not available for <strong>{triggerType}</strong>:{' '}
          {invalidVars.map((v) => (
            <span
              key={v}
              style={{
                fontFamily: 'monospace',
                backgroundColor: 'rgba(211,108,98,0.15)',
                padding: '0 0.3rem',
                borderRadius: '0.2rem',
                marginLeft: '0.25rem',
              }}
            >
              {`{{${v}}}`}
            </span>
          ))}
        </div>
      )}

      {/* Live preview */}
      {d.outputMessage.trim() && (
        <div
          style={{
            backgroundColor: '#edeae5',
            border: '1px solid #cac4be',
            borderRadius: '0.375rem',
            padding: '0.4rem 0.6rem',
            marginBottom: '0.75rem',
          }}
        >
          <MessagePreview text={d.outputMessage} invalidVars={invalidVars} />
        </div>
      )}

      {/* Clickable variable pills */}
      <div>
        <p
          style={{
            fontSize: '0.65rem',
            color: '#1c1714',
            opacity: 0.45,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            margin: '0 0 0.4rem',
          }}
        >
          Variables
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
          {[...VARS.common, ...typeVars].map(({ key, color }) => (
            <button
              key={key}
              onClick={() => insertVar(key)}
              title={`Insert {{${key}}}`}
              style={{
                backgroundColor: `${color}18`,
                color,
                border: `1px solid ${color}55`,
                borderRadius: '0.25rem',
                padding: '0.15rem 0.5rem',
                fontSize: '0.72rem',
                fontFamily: 'monospace',
                cursor: 'pointer',
                transition: 'background-color 0.1s',
                lineHeight: 1.6,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = `${color}35`)}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = `${color}18`)}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <Handle
        type="source"
        position={direction === 'horizontal' ? Position.Right : Position.Bottom}
        style={{ backgroundColor: accent, border: 'none' }}
      />
    </div>
  )
}
