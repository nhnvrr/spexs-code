'use client'

import { toast } from 'sonner'
import { trpc } from '@/lib/trpc'

type WorkflowStats = {
  workflowId: string
  workflowName: string
  total: number
  open: number
  resolved: number
}

type Snapshot = {
  date: string
  timezone: string
  totalEvents: number
  byWorkflow: WorkflowStats[]
  rangeStart: string
  rangeEnd: string
}

export function DailySummary() {
  const utils = trpc.useUtils()

  const { data: latest, isLoading: loadingLatest } = trpc.summary.latest.useQuery({
    timezone: 'UTC',
  })

  const generate = trpc.summary.generate.useMutation({
    onSuccess: (data) => {
      toast.success(`Summary generated for ${data.summaryDate}`)
      void utils.summary.latest.invalidate()
    },
    onError: (e) => toast.error(e.message),
  })

  const snapshot = generate.data?.snapshot ?? latest?.snapshot ?? null
  const meta = generate.data ?? latest ?? null

  return (
    <div style={{ maxWidth: '52rem', margin: '0 auto', padding: '2rem 1.25rem' }}>
      {/* Header row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1rem',
              fontWeight: 700,
              color: '#1c1714',
              lineHeight: 1.3,
            }}
          >
            Daily Summary
          </h2>
          {meta && (
            <p
              style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#1c1714', opacity: 0.45 }}
            >
              {meta.summaryDate} · {meta.timezone} · generated{' '}
              {new Date(meta.generatedAt).toLocaleString()}
            </p>
          )}
        </div>

        <button
          onClick={() => generate.mutate({ timezone: 'UTC', recalculate: true })}
          disabled={generate.isPending}
          style={{
            backgroundColor: '#c07800',
            color: '#1c1714',
            fontWeight: 700,
            border: 'none',
            borderRadius: '0.375rem',
            padding: '0.45rem 1rem',
            fontSize: '0.85rem',
            cursor: generate.isPending ? 'not-allowed' : 'pointer',
            opacity: generate.isPending ? 0.7 : 1,
            whiteSpace: 'nowrap',
          }}
        >
          {generate.isPending ? 'Generating…' : 'Run summary'}
        </button>
      </div>

      {/* Content */}
      {loadingLatest && !generate.isPending ? (
        <p style={{ color: '#1c1714', opacity: 0.4, textAlign: 'center', padding: '3rem 0' }}>
          Loading…
        </p>
      ) : snapshot ? (
        <SummaryCard snapshot={snapshot} />
      ) : (
        <div
          style={{
            textAlign: 'center',
            padding: '3rem 1rem',
            color: '#1c1714',
            opacity: 0.4,
            fontSize: '0.9rem',
          }}
        >
          No summary yet. Click <strong>Run summary</strong> to generate today's report.
        </div>
      )}
    </div>
  )
}

function SummaryCard({ snapshot }: { snapshot: Snapshot }) {
  const totalOpen = snapshot.byWorkflow.reduce((n, s) => n + s.open, 0)
  const totalResolved = snapshot.byWorkflow.reduce((n, s) => n + s.resolved, 0)

  return (
    <div>
      {/* Stat chips */}
      <div
        style={{
          display: 'flex',
          gap: '0.75rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <StatChip label="Total" value={snapshot.totalEvents} color="#1c1714" />
        <StatChip label="Open" value={totalOpen} color={totalOpen > 0 ? '#c07800' : '#9e9690'} />
        <StatChip
          label="Resolved"
          value={totalResolved}
          color={totalResolved > 0 ? '#5fa77b' : '#9e9690'}
        />
        <StatChip label="Workflows" value={snapshot.byWorkflow.length} color="#1c1714" />
      </div>

      {/* Breakdown table */}
      {snapshot.byWorkflow.length === 0 ? (
        <p
          style={{
            textAlign: 'center',
            padding: '2rem',
            color: '#1c1714',
            opacity: 0.4,
            fontSize: '0.9rem',
            backgroundColor: '#e2dcd6',
            borderRadius: '0.6rem',
          }}
        >
          No events recorded for this period.
        </p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              minWidth: '420px',
              tableLayout: 'fixed',
              borderCollapse: 'separate',
              borderSpacing: '0 0.4rem',
            }}
          >
            <thead>
              <tr>
                <th style={thStyle('left', '52%')}>Workflow</th>
                <th style={thStyle('center', '16%')}>Total</th>
                <th style={thStyle('center', '16%')}>Open</th>
                <th style={thStyle('center', '16%')}>Resolved</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.byWorkflow.map((s) => (
                <tr key={s.workflowId}>
                  <td
                    style={{
                      ...tdBase,
                      borderTopLeftRadius: '0.5rem',
                      borderBottomLeftRadius: '0.5rem',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {s.workflowName}
                  </td>
                  <td style={{ ...tdBase, textAlign: 'center', fontSize: '0.88rem' }}>{s.total}</td>
                  <td
                    style={{
                      ...tdBase,
                      textAlign: 'center',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      color: s.open > 0 ? '#c07800' : '#9e9690',
                    }}
                  >
                    {s.open}
                  </td>
                  <td
                    style={{
                      ...tdBase,
                      textAlign: 'center',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      color: s.resolved > 0 ? '#5fa77b' : '#9e9690',
                      borderTopRightRadius: '0.5rem',
                      borderBottomRightRadius: '0.5rem',
                    }}
                  >
                    {s.resolved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p
        style={{
          marginTop: '1rem',
          fontSize: '0.72rem',
          color: '#1c1714',
          opacity: 0.35,
          textAlign: 'right',
        }}
      >
        {new Date(snapshot.rangeStart).toUTCString()} → {new Date(snapshot.rangeEnd).toUTCString()}
      </p>
    </div>
  )
}

function StatChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      style={{
        backgroundColor: '#e2dcd6',
        borderRadius: '0.5rem',
        padding: '0.6rem 1rem',
        minWidth: '80px',
        textAlign: 'center',
      }}
    >
      <p style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color, lineHeight: 1.2 }}>
        {value}
      </p>
      <p
        style={{
          margin: '0.2rem 0 0',
          fontSize: '0.68rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#1c1714',
          opacity: 0.45,
        }}
      >
        {label}
      </p>
    </div>
  )
}

const tdBase: React.CSSProperties = {
  backgroundColor: '#e2dcd6',
  padding: '0.75rem 1rem',
  color: '#1c1714',
  verticalAlign: 'middle',
}

function thStyle(align: React.CSSProperties['textAlign'], width: string): React.CSSProperties {
  return {
    width,
    textAlign: align,
    padding: '0 1rem 0.35rem',
    fontSize: '0.68rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: '#1c1714',
    opacity: 0.45,
  }
}
