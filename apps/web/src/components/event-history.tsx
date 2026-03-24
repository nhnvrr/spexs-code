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

export function EventHistory() {
  const [workflowId, setWorkflowId] = useState<string>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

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
    <main style={{ padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '60rem', margin: '0 auto' }}>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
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
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            {/* Column header */}
            <li
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 100px 160px 160px 90px',
                gap: '1rem',
                padding: '0 1rem 0.4rem',
                fontSize: '0.7rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#1c1714',
                opacity: 0.4,
              }}
            >
              <span>Workflow</span>
              <span>Status</span>
              <span>Triggered</span>
              <span>Resolved</span>
              <span></span>
            </li>

            {events.map((event) => {
              const isOpen = event.status === 'OPEN'
              const isResolving = resolve.isPending && resolve.variables?.id === event.id

              return (
                <li
                  key={event.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 100px 160px 160px 90px',
                    gap: '1rem',
                    alignItems: 'center',
                    backgroundColor: '#e2dcd6',
                    borderRadius: '0.5rem',
                    padding: '0.75rem 1rem',
                    opacity: isResolving ? 0.5 : 1,
                    transition: 'opacity 0.15s',
                  }}
                >
                  <span
                    style={{
                      fontWeight: 600,
                      color: '#1c1714',
                      fontSize: '0.9rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {event.workflow.name}
                  </span>

                  <StatusBadge status={event.status as 'OPEN' | 'RESOLVED'} />

                  <span style={{ fontSize: '0.8rem', color: '#1c1714', opacity: 0.65 }}>
                    {formatDate(event.triggeredAt)}
                  </span>

                  <span style={{ fontSize: '0.8rem', color: '#1c1714', opacity: 0.65 }}>
                    {formatDate(event.resolvedAt)}
                  </span>

                  <div>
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
                  </div>
                </li>
              )
            })}
          </ul>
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
            <span style={{ fontSize: '0.85rem', color: '#1c1714', opacity: 0.6, whiteSpace: 'nowrap' }}>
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
