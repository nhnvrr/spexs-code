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

const SNOOZE_PRESETS = [1, 5, 15, 30, 60] as const

type ResolveModal = { eventId: string; author: string; comment: string }

export function EventHistory() {
  const [workflowId, setWorkflowId] = useState<string>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [snoozeOpenId, setSnoozeOpenId] = useState<string | null>(null)
  const [resolveModal, setResolveModal] = useState<ResolveModal | null>(null)
  const [commentsEventId, setCommentsEventId] = useState<string | null>(null)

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
      setResolveModal(null)
      void utils.event.list.invalidate()
    },
    onError: (e) => toast.error(e.message),
  })

  const snooze = trpc.event.snooze.useMutation({
    onSuccess: (_, vars) => {
      toast.success(`Event snoozed for ${vars.minutes} min`)
      setSnoozeOpenId(null)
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
    <>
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
            <div className="event-filter-workflow">
              <Select
                value={workflowId}
                onValueChange={(v) => handleFilterChange(v, status)}
                options={workflowOptions}
                accent="#c07800"
              />
            </div>
            <div className="event-filter-status">
              <Select
                value={status}
                onValueChange={(v) => handleFilterChange(workflowId, v as StatusFilter)}
                options={statusOptions}
                accent="#c07800"
              />
            </div>
            <span
              style={{ fontSize: '0.8rem', color: '#1c1714', opacity: 0.4, marginLeft: 'auto' }}
            >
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
            <div className="event-table-wrapper">
              <table
                className="event-table"
                style={{
                  width: '100%',
                  minWidth: '640px',
                  tableLayout: 'fixed',
                  borderCollapse: 'separate',
                  borderSpacing: '0 0.5rem',
                }}
              >
                <thead>
                  <tr>
                    <HeaderCell width="18%">Workflow</HeaderCell>
                    <HeaderCell width="20%">Trigger values</HeaderCell>
                    <HeaderCell width="11%">Status</HeaderCell>
                    <HeaderCell width="15%">Triggered</HeaderCell>
                    <HeaderCell width="15%">Resolved</HeaderCell>
                    <HeaderCell width="21%" align="right">
                      Actions
                    </HeaderCell>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => {
                    const isOpen = event.status === 'OPEN'
                    const isResolving = resolve.isPending && resolve.variables?.id === event.id
                    const isSnoozingThis = snooze.isPending && snooze.variables?.id === event.id
                    const commentsCount =
                      (event as { _count?: { comments: number } })._count?.comments ?? 0
                    const triggerDisplay = buildTriggerDisplay(event.triggerSnapshot)
                    const snoozedUntil = event.snoozedUntil ? new Date(event.snoozedUntil) : null
                    const isSnoozed = snoozedUntil !== null && snoozedUntil > new Date()
                    const showSnoozePresets = snoozeOpenId === event.id

                    return (
                      <tr
                        key={event.id}
                        style={{
                          opacity: isResolving || isSnoozingThis ? 0.5 : 1,
                          transition: 'opacity 0.15s',
                        }}
                      >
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
                                gap: '0.35rem',
                                minWidth: 0,
                              }}
                            >
                              <span
                                style={{
                                  color: '#1c1714',
                                  fontSize: '0.8rem',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  flexShrink: 1,
                                }}
                              >
                                {triggerDisplay.currentValue}
                              </span>
                              <span
                                style={{
                                  color: '#b14646',
                                  fontWeight: 600,
                                  fontSize: '0.75rem',
                                  whiteSpace: 'nowrap',
                                  flexShrink: 0,
                                }}
                              >
                                {triggerDisplay.condition}
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: '#1c1714', opacity: 0.45 }}>
                              —
                            </span>
                          )}
                        </BodyCell>

                        <BodyCell>
                          {isSnoozed && snoozedUntil ? (
                            <SnoozeBadge until={snoozedUntil} />
                          ) : (
                            <StatusBadge status={event.status as 'OPEN' | 'RESOLVED'} />
                          )}
                        </BodyCell>

                        <BodyCell>
                          <DateValue value={formatDate(event.triggeredAt)} />
                        </BodyCell>

                        <BodyCell>
                          <DateValue value={formatDate(event.resolvedAt)} />
                        </BodyCell>

                        <BodyCell rounded="right" align="right">
                          {!isOpen && commentsCount > 0 && (
                            <button
                              onClick={() => setCommentsEventId(event.id)}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: '#c07800',
                                backgroundColor: 'transparent',
                                border: '1px solid #c07800',
                                borderRadius: '0.25rem',
                                padding: '0.28rem 0.55rem',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              See comment{commentsCount !== 1 ? 's' : ''}
                            </button>
                          )}
                          {isOpen && (
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.35rem',
                                alignItems: 'flex-end',
                              }}
                            >
                              <div
                                style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}
                              >
                                <button
                                  onClick={() =>
                                    setResolveModal({ eventId: event.id, author: '', comment: '' })
                                  }
                                  disabled={isResolving}
                                  style={actionBtn('#5fa77b', isResolving)}
                                >
                                  {isResolving ? '…' : 'Resolve'}
                                </button>
                                {!showSnoozePresets && (
                                  <button
                                    onClick={() => setSnoozeOpenId(event.id)}
                                    style={actionBtn('#c07800', false)}
                                  >
                                    Snooze
                                  </button>
                                )}
                              </div>
                              {showSnoozePresets && (
                                <div
                                  style={{
                                    display: 'flex',
                                    gap: '0.25rem',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    justifyContent: 'flex-end',
                                  }}
                                >
                                  {SNOOZE_PRESETS.map((min) => (
                                    <button
                                      key={min}
                                      onClick={() => snooze.mutate({ id: event.id, minutes: min })}
                                      disabled={isSnoozingThis}
                                      style={snoozePresetBtn(isSnoozingThis)}
                                    >
                                      {min >= 60 ? `${min / 60}h` : `${min}m`}
                                    </button>
                                  ))}
                                  <button
                                    onClick={() => setSnoozeOpenId(null)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#1c1714',
                                      opacity: 0.4,
                                      cursor: 'pointer',
                                      fontSize: '0.85rem',
                                      padding: '0.2rem',
                                      lineHeight: 1,
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </BodyCell>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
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
                style={{
                  fontSize: '0.85rem',
                  color: '#1c1714',
                  opacity: 0.6,
                  whiteSpace: 'nowrap',
                }}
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

      {commentsEventId && (
        <CommentsModal eventId={commentsEventId} onClose={() => setCommentsEventId(null)} />
      )}

      {resolveModal && (
        <ResolveModal
          isPending={resolve.isPending}
          author={resolveModal.author}
          comment={resolveModal.comment}
          onAuthorChange={(v) => setResolveModal((m) => m && { ...m, author: v })}
          onCommentChange={(v) => setResolveModal((m) => m && { ...m, comment: v })}
          onConfirm={() => {
            const a = resolveModal.author.trim()
            const c = resolveModal.comment.trim()
            resolve.mutate({
              id: resolveModal.eventId,
              author: a || undefined,
              comment: c || undefined,
            })
          }}
          onCancel={() => setResolveModal(null)}
        />
      )}
    </>
  )
}

function actionBtn(color: string, disabled: boolean): React.CSSProperties {
  return {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: '#f8f6f3',
    backgroundColor: color,
    border: 'none',
    borderRadius: '0.25rem',
    padding: '0.28rem 0.55rem',
    cursor: disabled ? 'not-allowed' : 'pointer',
    whiteSpace: 'nowrap',
    opacity: disabled ? 0.6 : 1,
  }
}

function snoozePresetBtn(disabled: boolean): React.CSSProperties {
  return {
    fontSize: '0.72rem',
    fontWeight: 600,
    color: '#c07800',
    backgroundColor: 'transparent',
    border: '1px solid #c07800',
    borderRadius: '0.2rem',
    padding: '0.2rem 0.4rem',
    cursor: disabled ? 'not-allowed' : 'pointer',
    whiteSpace: 'nowrap',
    opacity: disabled ? 0.5 : 1,
  }
}

function SnoozeBadge({ until }: { until: Date }) {
  const time = until.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  return (
    <span
      style={{
        display: 'inline-block',
        width: 'fit-content',
        fontSize: '0.68rem',
        fontWeight: 600,
        padding: '0.1rem 0.4rem',
        borderRadius: '9999px',
        color: '#7a5c00',
        backgroundColor: '#c0780018',
        border: '1px solid #c07800',
        whiteSpace: 'nowrap',
      }}
      title={`Snoozed until ${until.toLocaleString()}`}
    >
      ⏳ {time}
    </span>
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
        verticalAlign: 'middle',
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
      className="event-date-value"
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

function CommentsModal({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const { data, isLoading } = trpc.event.getById.useQuery({ id: eventId })
  const comments =
    (
      data as
        | { comments?: { id: string; author: string; comment: string; createdAt: string | Date }[] }
        | undefined
    )?.comments ?? []

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(28,23,20,0.45)',
      }}
      tabIndex={-1}
      autoFocus
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          backgroundColor: '#edeae5',
          border: '1px solid #d6d0ca',
          borderRadius: '0.75rem',
          padding: '1.5rem',
          width: '100%',
          maxWidth: '420px',
          margin: '0 1rem',
          boxShadow: '0 8px 32px rgba(28,23,20,0.18)',
          outline: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
          }}
        >
          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem', color: '#1c1714' }}>Notes</p>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#1c1714',
              opacity: 0.4,
              fontSize: '1.1rem',
              lineHeight: 1,
              padding: '0.1rem',
            }}
          >
            ✕
          </button>
        </div>

        {isLoading ? (
          <p
            style={{
              color: '#1c1714',
              opacity: 0.4,
              fontSize: '0.85rem',
              textAlign: 'center',
              padding: '1rem 0',
            }}
          >
            Loading…
          </p>
        ) : comments.length === 0 ? (
          <p
            style={{
              color: '#1c1714',
              opacity: 0.4,
              fontSize: '0.85rem',
              textAlign: 'center',
              padding: '1rem 0',
            }}
          >
            No notes found.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {comments.map((c) => (
              <div
                key={c.id}
                style={{
                  backgroundColor: '#f8f6f3',
                  border: '1px solid #d6d0ca',
                  borderRadius: '0.5rem',
                  padding: '0.75rem 1rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: '0.35rem',
                    gap: '0.5rem',
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.8rem', color: '#1c1714' }}>
                    {c.author}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      color: '#1c1714',
                      opacity: 0.4,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatDate(c.createdAt)}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#1c1714', lineHeight: 1.5 }}>
                  {c.comment}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ResolveModal({
  isPending,
  author,
  comment,
  onAuthorChange,
  onCommentChange,
  onConfirm,
  onCancel,
}: {
  isPending: boolean
  author: string
  comment: string
  onAuthorChange: (v: string) => void
  onCommentChange: (v: string) => void
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(28,23,20,0.45)',
      }}
      tabIndex={-1}
      autoFocus
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div
        style={{
          backgroundColor: '#edeae5',
          border: '1px solid #d6d0ca',
          borderRadius: '0.75rem',
          padding: '1.5rem',
          width: '100%',
          maxWidth: '400px',
          margin: '0 1rem',
          boxShadow: '0 8px 32px rgba(28,23,20,0.18)',
          outline: 'none',
        }}
      >
        <p
          style={{ margin: '0 0 1.25rem', fontWeight: 700, fontSize: '0.95rem', color: '#1c1714' }}
        >
          Leave a comment
        </p>

        <div style={{ marginBottom: '0.85rem' }}>
          <label style={labelStyle}>
            Author <span style={{ opacity: 0.45, fontWeight: 400 }}>(optional)</span>
          </label>
          <input
            type="text"
            value={author}
            onChange={(e) => onAuthorChange(e.target.value)}
            placeholder="Your name"
            autoFocus
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={labelStyle}>
            Note <span style={{ opacity: 0.45, fontWeight: 400 }}>(optional)</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
            placeholder="What was done to resolve this?"
            rows={3}
            style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={cancelBtnStyle} disabled={isPending}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={isPending} style={confirmBtnStyle(isPending)}>
            {isPending ? 'Resolving…' : 'Resolve'}
          </button>
        </div>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#1c1714',
  opacity: 0.65,
  marginBottom: '0.35rem',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
}

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  backgroundColor: '#f8f6f3',
  border: '1px solid #b8b0a8',
  borderRadius: '0.375rem',
  padding: '0.5rem 0.75rem',
  fontSize: '0.875rem',
  color: '#1c1714',
  outline: 'none',
  boxSizing: 'border-box',
}

const cancelBtnStyle: React.CSSProperties = {
  backgroundColor: 'transparent',
  border: '1px solid #b8b0a8',
  color: '#1c1714',
  borderRadius: '0.375rem',
  padding: '0.45rem 1rem',
  fontSize: '0.85rem',
  cursor: 'pointer',
  opacity: 0.7,
}

function confirmBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    backgroundColor: '#5fa77b',
    border: 'none',
    color: '#f8f6f3',
    fontWeight: 700,
    borderRadius: '0.375rem',
    padding: '0.45rem 1rem',
    fontSize: '0.85rem',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.7 : 1,
  }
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
