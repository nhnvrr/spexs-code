'use client'

import Link from 'next/link'

export interface WorkflowListItem {
  id: string
  name: string
  active: boolean
  triggerType: 'threshold' | 'variance'
  recipientCount: number
}

interface WorkflowListProps {
  workflows: WorkflowListItem[]
  onToggle?: (id: string) => void
  togglingId?: string
}

export function WorkflowList({ workflows, onToggle, togglingId }: WorkflowListProps) {
  if (workflows.length === 0) {
    return (
      <p style={{ color: '#fffbf5', opacity: 0.5, textAlign: 'center', padding: '2rem 0' }}>
        No workflows found.
      </p>
    )
  }

  return (
    <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', listStyle: 'none', padding: 0, margin: 0 }}>
      {workflows.map((workflow) => {
        const isToggling = togglingId === workflow.id
        return (
          <li
            key={workflow.id}
            style={{
              backgroundColor: '#313f48',
              borderRadius: '0.5rem',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              opacity: isToggling ? 0.6 : 1,
              transition: 'opacity 0.15s',
            }}
          >
            {/* Left: name + type + recipients */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 600, color: '#fffbf5', margin: 0 }}>{workflow.name}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.3rem' }}>
                <Badge
                  label={workflow.triggerType}
                  color={workflow.triggerType === 'threshold' ? '#f8c26a' : '#c27f55'}
                  bg={workflow.triggerType === 'threshold' ? 'rgba(248,194,106,0.12)' : 'rgba(194,127,85,0.12)'}
                />
                <span style={{ fontSize: '0.78rem', color: '#fffbf5', opacity: 0.4 }}>
                  {workflow.recipientCount} recipient{workflow.recipientCount !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            {/* Right: toggle + edit */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
              <Toggle
                active={workflow.active}
                loading={isToggling}
                onToggle={() => onToggle?.(workflow.id)}
              />
              <Link
                href={`/workflows/${workflow.id}/edit`}
                style={{
                  fontSize: '0.8rem',
                  color: '#f8c26a',
                  textDecoration: 'none',
                  padding: '0.25rem 0.6rem',
                  border: '1px solid #f8c26a',
                  borderRadius: '0.25rem',
                }}
              >
                Edit
              </Link>
            </div>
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

function Toggle({ active, loading, onToggle }: { active: boolean; loading: boolean; onToggle: () => void }) {
  const color = active ? '#5fa77b' : '#4a5a66'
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
      {/* Track */}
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
        {/* Knob */}
        <span
          style={{
            position: 'absolute',
            top: '2px',
            left: knobPos,
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            backgroundColor: '#fffbf5',
            transition: 'left 0.2s',
            opacity: loading ? 0.5 : 1,
          }}
        />
      </span>
      <span style={{ fontSize: '0.78rem', color: active ? '#5fa77b' : '#fffbf5', opacity: active ? 1 : 0.4, minWidth: '44px' }}>
        {loading ? '…' : active ? 'active' : 'inactive'}
      </span>
    </button>
  )
}
