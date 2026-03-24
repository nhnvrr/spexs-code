'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { trpc } from '@/lib/trpc'
import { Select } from '@/components/ui'

const PAGE_SIZE_OPTIONS = [
  { value: '5', label: '5 / page' },
  { value: '10', label: '10 / page' },
  { value: '20', label: '20 / page' },
]

type StatusFilter = 'OPEN' | 'RESOLVED' | 'all'

const OPERATOR_LABELS: Record<string, string> = {
  gt: '>',
  lt: '<',
  gte: '>=',
  lte: '<=',
  eq: '=',
  neq: '!=',
}

function formatDate(d: Date | string | null): string {
  if (!d) return '—'
  return new Date(d).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseTriggerSnapshot(triggerSnapshot: unknown): Record<string, unknown> | null {
  if (isRecord(triggerSnapshot)) return triggerSnapshot
  if (typeof triggerSnapshot !== 'string') return null

  try {
    const parsed = JSON.parse(triggerSnapshot) as unknown
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

function formatTriggerValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number' && !Number.isFinite(value)) return '∞'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  return JSON.stringify(value)
}

function formatOperator(value: unknown): string {
  if (typeof value !== 'string') return formatTriggerValue(value)
  return OPERATOR_LABELS[value] ?? value
}

function buildTriggerDisplay(
  triggerSnapshot: unknown,
): { currentValue: string; condition: string } | null {
  const snapshot = parseTriggerSnapshot(triggerSnapshot)
  if (!snapshot) return null

  const metricValue = snapshot.metricValue
  const hasDeltaPercent = snapshot.deltaPercent !== null && snapshot.deltaPercent !== undefined
  const hasDeviationPercent =
    snapshot.deviationPercent !== null && snapshot.deviationPercent !== undefined

  if (snapshot.thresholdValue !== null && snapshot.thresholdValue !== undefined) {
    return {
      currentValue: formatTriggerValue(metricValue),
      condition: `(${formatOperator(snapshot.operator)} ${formatTriggerValue(snapshot.thresholdValue)})`,
    }
  }

  if (
    snapshot.baseValue !== null &&
    snapshot.baseValue !== undefined &&
    (hasDeltaPercent || hasDeviationPercent)
  ) {
    const deltaPercent = hasDeltaPercent ? snapshot.deltaPercent : snapshot.deviationPercent

    return {
      currentValue: formatTriggerValue(metricValue),
      condition: `(${formatTriggerValue(deltaPercent)}% ${formatTriggerValue(snapshot.baseValue)})`,
    }
  }

  return null
}

export function EventHistory() {
  const [workflowId, setWorkflowId] = useState<string>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const { data: workflows = [] } = trpc.workflow.list.useQuery()
  const utils = trpc.useUtils()

  const { data, isLoading } = trpc.event.list.useQuery({
    page,
    pageSize,
    workflowId: workflowId === 'all' ? undefined : workflowId,
    status: status === 'all' ? undefined : (status as 'OPEN' | 'RESOLVED'),
  })

  const resolve = trpc.event.resolve.useMutation({
    onSuccess: () => {
      toast.success('Event resolved')
      void utils.event.list.invalidate()
    },
    onError: (e) => toast.error(e.message),
  })

  const events = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  function handleFilterChange(nextWorkflowId: string, nextStatus: StatusFilter) {
    setWorkflowId(nextWorkflowId)
    setStatus(nextStatus)
    setPage(1)
  }

  function handlePageSizeChange(value: string) {
    setPageSize(Number(value))
    setPage(1)
  }

  const workflowOptions = [
    { value: 'all', label: 'All workflows' },
    ...workflows.map((w) => ({ value: w.id, label: w.name })),
  ]

  const statusOptions = [
    { value: 'all', label: 'All statuses' },
    { value: 'OPEN', label: 'Open' },
    { value: 'RESOLVED', label: 'Resolved' },
  ]

  return (
    <main style={{ padding: '2rem 1.25rem' }}>
      <div style={{ maxWidth: '84rem', margin: '0 auto' }}>
        {/* Filters */}
        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <div style={{ width: '200px' }}>
            <Select
              value={workflowId}
              onValueChange={(v) => handleFilterChange(v, status)}
              options={workflowOptions}
              accent="#c07800"
            />
          </div>
          <div style={{ width: '150px' }}>
            <Select
              value={status}
              onValueChange={(v) => handleFilterChange(workflowId, v as StatusFilter)}
              options={statusOptions}
              accent="#c07800"
            />
          </div>
          <span style={{ fontSize: '0.8rem', color: '#1c1714', opacity: 0.4, marginLeft: 'auto' }}>
            {total} event{total !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Table */}
        {isLoading ? (
          <p style={{ color: '#1c1714', opacity: 0.4, textAlign: 'center', padding: '3rem 0' }}>
            Loading…
          </p>
        ) : events.length === 0 ? (
          <p style={{ color: '#1c1714', opacity: 0.4, textAlign: 'center', padding: '3rem 0' }}>
            No events found.
          </p>
        ) : (
          <table
            style={{
              width: '100%',
              tableLayout: 'fixed',
              borderCollapse: 'separate',
              borderSpacing: '0 0.5rem',
            }}
          >
            <thead>
              <tr>
                <HeaderCell width="20%">Workflow</HeaderCell>
                <HeaderCell width="23%">Trigger values</HeaderCell>
                <HeaderCell width="9%">Status</HeaderCell>
                <HeaderCell width="18%">Triggered</HeaderCell>
                <HeaderCell width="18%">Resolved</HeaderCell>
                <HeaderCell width="12%" align="right">
                  Actions
                </HeaderCell>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => {
                const isOpen = event.status === 'OPEN'
                const isResolving = resolve.isPending && resolve.variables?.id === event.id
                const triggerDisplay = buildTriggerDisplay(event.triggerSnapshot)

                return (
                  <tr key={event.id} style={{ opacity: isResolving ? 0.5 : 1, transition: 'opacity 0.15s' }}>
                    <BodyCell rounded="left">
                      <span
                        style={{
                          display: 'block',
                          fontWeight: 700,
                          color: '#1c1714',
                          fontSize: '0.9rem',
                          lineHeight: 1.35,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {event.workflow.name}
                      </span>
                    </BodyCell>

                    <BodyCell>
                      {triggerDisplay ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            minWidth: 0,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span
                            style={{
                              color: '#1c1714',
                              fontSize: '0.8rem',
                              lineHeight: 1.4,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flexShrink: 1,
                            }}
                          >
                            Trigger value {triggerDisplay.currentValue}
                          </span>
                          <span
                            style={{
                              color: '#b14646',
                              fontWeight: 600,
                              fontSize: '0.78rem',
                              lineHeight: 1.4,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            {triggerDisplay.condition}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#1c1714', opacity: 0.45 }}>—</span>
                      )}
                    </BodyCell>

                    <BodyCell>
                      <StatusBadge status={event.status as 'OPEN' | 'RESOLVED'} />
                    </BodyCell>

                    <BodyCell>
                      <DateValue value={formatDate(event.triggeredAt)} />
                    </BodyCell>

                    <BodyCell>
                      <DateValue value={formatDate(event.resolvedAt)} />
                    </BodyCell>

                    <BodyCell rounded="right" align="right">
                      {isOpen && (
                        <button
                          onClick={() => resolve.mutate({ id: event.id })}
                          disabled={isResolving}
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: '#f8f6f3',
                            backgroundColor: '#5fa77b',
                            border: 'none',
                            borderRadius: '0.25rem',
                            padding: '0.3rem 0.65rem',
                            cursor: isResolving ? 'not-allowed' : 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isResolving ? '…' : 'Resolve'}
                        </button>
                      )}
                    </BodyCell>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '1.5rem',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ width: '120px' }}>
            <Select
              value={String(pageSize)}
              onValueChange={handlePageSizeChange}
              options={PAGE_SIZE_OPTIONS}
              accent="#c07800"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={paginationBtn(page === 1)}
            >
              ← Prev
            </button>
            <span
              style={{ fontSize: '0.85rem', color: '#1c1714', opacity: 0.6, whiteSpace: 'nowrap' }}
            >
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={paginationBtn(page === totalPages)}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

function StatusBadge({ status }: { status: 'OPEN' | 'RESOLVED' }) {
  const isOpen = status === 'OPEN'
  const color = isOpen ? '#c07800' : '#5fa77b'
  return (
    <span
      style={{
        display: 'inline-block',
        width: 'fit-content',
        fontSize: '0.68rem',
        fontWeight: 600,
        padding: '0.1rem 0.4rem',
        borderRadius: '9999px',
        color,
        backgroundColor: `${color}18`,
        border: `1px solid ${color}`,
        textTransform: 'lowercase',
        whiteSpace: 'nowrap',
      }}
    >
      {status.toLowerCase()}
    </span>
  )
}

function HeaderCell({
  children,
  width,
  align = 'left',
}: {
  children: React.ReactNode
  width?: string
  align?: React.CSSProperties['textAlign']
}) {
  return (
    <th
      style={{
        width,
        textAlign: align,
        padding: '0 1rem 0.35rem',
        fontSize: '0.68rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color: '#1c1714',
        opacity: 0.45,
      }}
    >
      {children}
    </th>
  )
}

function BodyCell({
  children,
  rounded,
  align = 'left',
}: {
  children: React.ReactNode
  rounded?: 'left' | 'right'
  align?: React.CSSProperties['textAlign']
}) {
  return (
    <td
      style={{
        backgroundColor: '#e2dcd6',
        padding: '0.85rem 1rem',
        minWidth: 0,
        verticalAlign: 'top',
        textAlign: align,
        borderTopLeftRadius: rounded === 'left' ? '0.6rem' : 0,
        borderBottomLeftRadius: rounded === 'left' ? '0.6rem' : 0,
        borderTopRightRadius: rounded === 'right' ? '0.6rem' : 0,
        borderBottomRightRadius: rounded === 'right' ? '0.6rem' : 0,
      }}
    >
      {children}
    </td>
  )
}

function DateValue({ value }: { value: string }) {
  return (
    <span
      style={{
        display: 'block',
        fontSize: '0.78rem',
        color: '#1c1714',
        opacity: 0.75,
        lineHeight: 1.35,
        whiteSpace: 'nowrap',
      }}
    >
      {value}
    </span>
  )
}

function paginationBtn(disabled: boolean): React.CSSProperties {
  return {
    fontSize: '0.85rem',
    color: disabled ? '#1c1714' : '#1c1714',
    backgroundColor: 'transparent',
    border: '1px solid #b8b0a8',
    borderRadius: '0.375rem',
    padding: '0.35rem 0.85rem',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.35 : 0.8,
  }
}
