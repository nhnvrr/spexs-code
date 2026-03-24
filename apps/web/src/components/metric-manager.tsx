'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { trpc } from '@/lib/trpc'
import { TextInput } from '@/components/ui'

function formatDate(value: Date | string): string {
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function normalizeMetricValue(rawValue: string): string {
  return rawValue.replace(',', '.').trim()
}

function hasMetricValueChanged(rawValue: string, currentValue: number): boolean {
  const parsed = Number(normalizeMetricValue(rawValue))
  return Number.isFinite(parsed) && parsed !== currentValue
}

export function MetricManager() {
  const utils = trpc.useUtils()
  const { data: metrics = [], isLoading } = trpc.metric.list.useQuery()

  const [newName, setNewName] = useState('')
  const [newValue, setNewValue] = useState('')
  const [draftValues, setDraftValues] = useState<Record<string, string>>({})

  useEffect(() => {
    setDraftValues(Object.fromEntries(metrics.map((metric) => [metric.name, String(metric.value)])))
  }, [metrics])

  const upsertMetric = trpc.metric.upsert.useMutation({
    onSuccess: (result, variables) => {
      const triggered = result.triggeredWorkflowIds.length
      const checked = result.checkedWorkflows
      toast.success(
        triggered > 0
          ? `Metric "${variables.name}" saved. Checked ${checked} workflow${checked === 1 ? '' : 's'} and triggered ${triggered}.`
          : `Metric "${variables.name}" saved. Checked ${checked} workflow${checked === 1 ? '' : 's'}.`,
      )
      void utils.metric.list.invalidate()
      void utils.workflow.list.invalidate()
      void utils.event.list.invalidate()
      setNewName('')
      setNewValue('')
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })

  function parseMetricValue(rawValue: string): number | null {
    const parsed = Number(normalizeMetricValue(rawValue))
    return Number.isFinite(parsed) ? parsed : null
  }

  function saveMetric(name: string, rawValue: string, previousValue?: number) {
    const trimmedName = name.trim()
    const parsedValue = parseMetricValue(rawValue)

    if (!trimmedName) {
      toast.error('Metric name is required')
      return
    }

    if (parsedValue === null) {
      toast.error('Metric value must be a valid number')
      return
    }

    if (previousValue !== undefined && parsedValue === previousValue) {
      return
    }

    upsertMetric.mutate({ name: trimmedName, value: parsedValue })
  }

  return (
    <main style={{ padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '72rem', margin: '0 auto', display: 'grid', gap: '1rem' }}>
        <section
          style={{
            backgroundColor: '#edeae5',
            border: '1px solid #d6d0ca',
            borderRadius: '0.75rem',
            padding: '1rem',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 1.4fr) minmax(160px, 0.8fr) auto',
              gap: '0.75rem',
              alignItems: 'end',
            }}
          >
            <div>
              <label
                htmlFor="metric-name"
                style={{
                  display: 'block',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: '#c07800',
                  marginBottom: '0.3rem',
                }}
              >
                Metric name
              </label>
              <TextInput
                id="metric-name"
                value={newName}
                placeholder="cpu_usage"
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="metric-value"
                style={{
                  display: 'block',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: '#c07800',
                  marginBottom: '0.3rem',
                }}
              >
                Value
              </label>
              <TextInput
                id="metric-value"
                type="number"
                value={newValue}
                placeholder="95"
                onChange={(e) => setNewValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    saveMetric(newName, newValue)
                  }
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => saveMetric(newName, newValue)}
              disabled={upsertMetric.isPending}
              style={{
                height: '38px',
                border: 'none',
                borderRadius: '0.375rem',
                backgroundColor: '#c07800',
                color: '#1c1714',
                fontWeight: 700,
                padding: '0 1rem',
                cursor: upsertMetric.isPending ? 'not-allowed' : 'pointer',
                opacity: upsertMetric.isPending ? 0.6 : 1,
                whiteSpace: 'nowrap',
              }}
            >
              {upsertMetric.isPending && upsertMetric.variables?.name === newName.trim()
                ? 'Saving…'
                : 'Save metric'}
            </button>
          </div>
          <p style={{ margin: '0.65rem 0 0', fontSize: '0.8rem', color: '#1c1714', opacity: 0.55 }}>
            Create a new metric or update an existing one. Each save re-checks active workflows tied
            to that metric.
          </p>
        </section>

        <section
          style={{
            backgroundColor: '#f1ede8',
            border: '1px solid #d6d0ca',
            borderRadius: '0.75rem',
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <p style={{ margin: 0, padding: '2rem', textAlign: 'center', opacity: 0.5 }}>
              Loading metrics…
            </p>
          ) : metrics.length === 0 ? (
            <p style={{ margin: 0, padding: '2rem', textAlign: 'center', opacity: 0.5 }}>
              No metrics yet. Create one above to start wiring workflows.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#e7e0d8' }}>
                    <HeaderCell>Name</HeaderCell>
                    <HeaderCell>Value</HeaderCell>
                    <HeaderCell>Created</HeaderCell>
                    <HeaderCell>Last update</HeaderCell>
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((metric) => {
                    const draftValue = draftValues[metric.name] ?? String(metric.value)
                    const savingThisMetric =
                      upsertMetric.isPending && upsertMetric.variables?.name === metric.name
                    const showInlineUpdate = hasMetricValueChanged(draftValue, metric.value)

                    return (
                      <tr key={metric.id} style={{ borderTop: '1px solid #ddd4cb' }}>
                        <BodyCell mono>{metric.name}</BodyCell>
                        <BodyCell>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <TextInput
                              type="number"
                              value={draftValue}
                              onChange={(e) =>
                                setDraftValues((prev) => ({
                                  ...prev,
                                  [metric.name]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  saveMetric(metric.name, draftValue, metric.value)
                                } else if (e.key === 'Escape') {
                                  setDraftValues((prev) => ({
                                    ...prev,
                                    [metric.name]: String(metric.value),
                                  }))
                                }
                              }}
                              aria-label={`Edit value for ${metric.name}`}
                              style={{
                                minWidth: 0,
                                textAlign: 'right',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            />
                            {showInlineUpdate && (
                              <button
                                type="button"
                                onClick={() => saveMetric(metric.name, draftValue, metric.value)}
                                disabled={savingThisMetric}
                                aria-label={`Save value for ${metric.name}`}
                                title="Save value"
                                style={{
                                  border: '1px solid #c07800',
                                  borderRadius: '0.375rem',
                                  backgroundColor: savingThisMetric ? '#e7e0d8' : '#f8f6f3',
                                  color: '#1c1714',
                                  width: '38px',
                                  height: '38px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: savingThisMetric ? 'not-allowed' : 'pointer',
                                  flexShrink: 0,
                                }}
                              >
                                {savingThisMetric ? (
                                  '…'
                                ) : (
                                  <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    aria-hidden="true"
                                  >
                                    <path
                                      d="M3 2.5H10.5L13 5V13.5C13 13.7761 12.7761 14 12.5 14H3.5C3.22386 14 3 13.7761 3 13.5V2.5Z"
                                      stroke="currentColor"
                                      strokeWidth="1.4"
                                      strokeLinejoin="round"
                                    />
                                    <path
                                      d="M5 2.5H9.5V5.5H5V2.5Z"
                                      stroke="currentColor"
                                      strokeWidth="1.4"
                                      strokeLinejoin="round"
                                    />
                                    <path
                                      d="M5 10.5H11"
                                      stroke="currentColor"
                                      strokeWidth="1.4"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                )}
                              </button>
                            )}
                          </div>
                        </BodyCell>
                        <BodyCell>{formatDate(metric.createdAt)}</BodyCell>
                        <BodyCell>{formatDate(metric.updatedAt)}</BodyCell>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <th
      style={{
        textAlign: 'left',
        padding: '0.85rem 1rem',
        fontSize: '0.72rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        color: '#1c1714',
        opacity: 0.55,
      }}
    >
      {children}
    </th>
  )
}

function BodyCell({
  children,
  mono = false,
  align = 'left',
}: {
  children: React.ReactNode
  mono?: boolean
  align?: 'left' | 'right'
}) {
  return (
    <td
      style={{
        padding: '0.85rem 1rem',
        fontSize: '0.88rem',
        color: '#1c1714',
        textAlign: align,
        fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
      }}
    >
      {children}
    </td>
  )
}
