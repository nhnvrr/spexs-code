import Link from 'next/link'

export interface WorkflowListItem {
  id: string
  name: string
  active: boolean
  triggerType: 'threshold' | 'variance'
  recipientCount: number
}

export function WorkflowList({ workflows }: { workflows: WorkflowListItem[] }) {
  if (workflows.length === 0) {
    return (
      <p style={{ color: '#fffbf5', opacity: 0.5, textAlign: 'center', padding: '2rem 0' }}>
        No workflows found.
      </p>
    )
  }

  return (
    <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {workflows.map((workflow) => (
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
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontWeight: 600, color: '#fffbf5', margin: 0 }}>{workflow.name}</p>
            <p style={{ fontSize: '0.8rem', color: '#fffbf5', opacity: 0.5, marginTop: '0.25rem' }}>
              {workflow.recipientCount} recipient{workflow.recipientCount !== 1 ? 's' : ''}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <Badge
              label={workflow.triggerType}
              color={workflow.triggerType === 'threshold' ? '#f8c26a' : '#c27f55'}
              bg="rgba(248,194,106,0.12)"
            />
            <Badge
              label={workflow.active ? 'active' : 'inactive'}
              color={workflow.active ? '#5fa77b' : '#d36c62'}
              bg={workflow.active ? 'rgba(95,167,123,0.12)' : 'rgba(211,108,98,0.12)'}
            />
            <Link
              href={`/workflows/${workflow.id}/edit`}
              style={{
                fontSize: '0.8rem',
                color: '#f8c26a',
                textDecoration: 'none',
                padding: '0.25rem 0.5rem',
                border: '1px solid #f8c26a',
                borderRadius: '0.25rem',
              }}
            >
              Edit
            </Link>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span
      style={{
        fontSize: '0.75rem',
        fontWeight: 500,
        padding: '0.2rem 0.6rem',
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
