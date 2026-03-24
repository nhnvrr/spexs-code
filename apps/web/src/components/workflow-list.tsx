'use client'

import Link from 'next/link'

export interface WorkflowListItem {
  id: string
  name: string
  active: boolean
  triggerType: 'threshold' | 'variance'
  recipientCount: number
}

interface TriggerFeedback {
  ok: boolean
  message: string
}

interface WorkflowListProps {
  workflows: WorkflowListItem[]
  onToggle?: (id: string) => void
  togglingId?: string
  onTrigger?: (id: string) => void
  triggeringId?: string
  triggerFeedback?: Record<string, TriggerFeedback>
  onPreview?: (id: string) => void
  previewMessages?: Record<string, string>
}

export function WorkflowList({
  workflows,
  onToggle,
  togglingId,
  onTrigger,
  triggeringId,
  triggerFeedback = {},
  onPreview,
  previewMessages = {},
}: WorkflowListProps) {
  if (workflows.length === 0) {
    return (
      <p style={{ color: '#1c1714', opacity: 0.5, textAlign: 'center', padding: '2rem 0' }}>
        No workflows found.
      </p>
    )
  }

  return (
    <ul
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        listStyle: 'none',
        padding: 0,
        margin: 0,
      }}
    >
      {workflows.map((workflow) => {
        const isToggling = togglingId === workflow.id
        const isTriggering = triggeringId === workflow.id
        const feedback = triggerFeedback[workflow.id]
        const preview = previewMessages[workflow.id]

        return (
          <li
            key={workflow.id}
            style={{
              backgroundColor: '#e2dcd6',
              borderRadius: '0.5rem',
              padding: '1rem 1.25rem',
              opacity: isToggling ? 0.6 : 1,
              transition: 'opacity 0.15s',
            }}
          >
            {/* Main row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              {/* Left: name + type + recipients */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, color: '#1c1714', margin: 0 }}>{workflow.name}</p>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginTop: '0.3rem',
                  }}
                >
                  <Badge
                    label={workflow.triggerType}
                    color={workflow.triggerType === 'threshold' ? '#c07800' : '#c27f55'}
                    bg={
                      workflow.triggerType === 'threshold'
                        ? 'rgba(192,120,0,0.12)'
                        : 'rgba(194,127,85,0.12)'
                    }
                  />
                  <span style={{ fontSize: '0.78rem', color: '#1c1714', opacity: 0.4 }}>
                    {workflow.recipientCount} recipient{workflow.recipientCount !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              {/* Right: actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                <Toggle
                  active={workflow.active}
                  loading={isToggling}
                  onToggle={() => onToggle?.(workflow.id)}
                />
                <button
                  onClick={() => onPreview?.(workflow.id)}
                  title="Preview message"
                  style={{
                    fontSize: '0.8rem',
                    color: '#1c1714',
                    background: 'none',
                    border: '1px solid rgba(28,23,20,0.25)',
                    borderRadius: '0.25rem',
                    padding: '0.25rem 0.6rem',
                    cursor: 'pointer',
                    opacity: preview ? 1 : 0.6,
                  }}
                >
                  {preview ? 'Hide' : 'Preview'}
                </button>
                <button
                  onClick={() => onTrigger?.(workflow.id)}
                  disabled={isTriggering || !workflow.active}
                  title={workflow.active ? 'Trigger manually' : 'Workflow is inactive'}
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: workflow.active ? '#f8f6f3' : '#1c1714',
                    backgroundColor: workflow.active ? '#5fa77b' : 'transparent',
                    border: workflow.active ? 'none' : '1px solid rgba(28,23,20,0.25)',
                    borderRadius: '0.25rem',
                    padding: '0.25rem 0.75rem',
                    cursor: workflow.active && !isTriggering ? 'pointer' : 'not-allowed',
                    opacity: isTriggering ? 0.5 : workflow.active ? 1 : 0.35,
                    transition: 'opacity 0.15s',
                  }}
                >
                  {isTriggering ? '…' : 'Trigger'}
                </button>
                <Link
                  href={`/workflows/${workflow.id}/edit`}
                  style={{
                    fontSize: '0.8rem',
                    color: '#c27f55',
                    textDecoration: 'none',
                    padding: '0.25rem 0.6rem',
                    border: '1px solid #c27f55',
                    borderRadius: '0.25rem',
                  }}
                >
                  Edit
                </Link>
              </div>
            </div>

            {/* Trigger feedback */}
            {feedback && (
              <div
                style={{
                  marginTop: '0.6rem',
                  fontSize: '0.78rem',
                  color: feedback.ok ? '#5fa77b' : '#e07070',
                  padding: '0.3rem 0.6rem',
                  backgroundColor: feedback.ok ? 'rgba(95,167,123,0.12)' : 'rgba(224,112,112,0.12)',
                  borderRadius: '0.25rem',
                  borderLeft: `3px solid ${feedback.ok ? '#5fa77b' : '#e07070'}`,
                }}
              >
                {feedback.message}
              </div>
            )}

            {/* Preview panel */}
            {preview && (
              <div
                style={{
                  marginTop: '0.6rem',
                  fontSize: '0.82rem',
                  color: '#1c1714',
                  padding: '0.5rem 0.75rem',
                  backgroundColor: 'rgba(28,23,20,0.05)',
                  borderRadius: '0.25rem',
                  borderLeft: '3px solid rgba(248,194,106,0.6)',
                  fontStyle: 'italic',
                  opacity: 0.85,
                }}
              >
                {preview}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span
      style={{
        fontSize: '0.72rem',
        fontWeight: 500,
        padding: '0.15rem 0.55rem',
        borderRadius: '9999px',
        color,
        backgroundColor: bg,
        border: `1px solid ${color}`,
      }}
    >
      {label}
    </span>
  )
}

function Toggle({
  active,
  loading,
  onToggle,
}: {
  active: boolean
  loading: boolean
  onToggle: () => void
}) {
  const color = active ? '#5fa77b' : '#b8b0a8'
  const knobPos = active ? '18px' : '2px'

  return (
    <button
      onClick={onToggle}
      disabled={loading}
      title={active ? 'Deactivate' : 'Activate'}
      aria-label={active ? 'Deactivate workflow' : 'Activate workflow'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.4rem',
        background: 'none',
        border: 'none',
        cursor: loading ? 'not-allowed' : 'pointer',
        padding: 0,
      }}
    >
      <span
        style={{
          position: 'relative',
          display: 'inline-block',
          width: '38px',
          height: '22px',
          borderRadius: '9999px',
          backgroundColor: color,
          transition: 'background-color 0.2s',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '2px',
            left: knobPos,
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            backgroundColor: '#f8f6f3',
            transition: 'left 0.2s',
            opacity: loading ? 0.5 : 1,
          }}
        />
      </span>
      <span
        style={{
          fontSize: '0.78rem',
          color: active ? '#5fa77b' : '#1c1714',
          opacity: active ? 1 : 0.4,
          minWidth: '44px',
        }}
      >
        {loading ? '…' : active ? 'active' : 'inactive'}
      </span>
    </button>
  )
}
