import type { PrismaClient, DailySummaryRun } from '@repo/db'

// ── Types ────────────────────────────────────────────────────────────────────

export type WorkflowStats = {
  workflowId: string
  workflowName: string
  total: number
  open: number
  resolved: number
}

export type DailySummarySnapshot = {
  date: string
  timezone: string
  rangeStart: string
  rangeEnd: string
  totalEvents: number
  byWorkflow: WorkflowStats[]
}

export type SummaryRunResult =
  | { status: 'created'; run: DailySummaryRun }
  | { status: 'existing'; run: DailySummaryRun }

// ── Date helpers ─────────────────────────────────────────────────────────────

/** Returns the current calendar date as "YYYY-MM-DD" in the given timezone. */
export function todayIn(timezone: string): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: timezone })
}

/**
 * Returns the UTC [start, end) that bracket the full calendar day `dateStr`
 * in `timezone`. Uses noon-UTC as a DST-safe probe for the offset.
 */
export function getDayBounds(dateStr: string, timezone: string): { start: Date; end: Date } {
  const noonUTC = new Date(`${dateStr}T12:00:00Z`)

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(noonUTC)

  const get = (type: string) =>
    parseInt(parts.find((p) => p.type === type)?.value ?? '0', 10)

  const tzHour = get('hour') % 24
  const offsetMs = ((tzHour - 12) * 3600 + get('minute') * 60 + get('second')) * 1000

  const start = new Date(new Date(`${dateStr}T00:00:00Z`).getTime() - offsetMs)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)

  return { start, end }
}

// ── Snapshot builder ─────────────────────────────────────────────────────────

async function buildSnapshot(
  prisma: PrismaClient,
  dateStr: string,
  timezone: string,
): Promise<DailySummarySnapshot> {
  const { start, end } = getDayBounds(dateStr, timezone)

  const groups = await prisma.workflowEvent.groupBy({
    by: ['workflowId', 'status'],
    where: { triggeredAt: { gte: start, lt: end } },
    _count: { id: true },
  })

  const workflowIds = [...new Set(groups.map((g) => g.workflowId))]
  const workflows = await prisma.workflow.findMany({
    where: { id: { in: workflowIds } },
    select: { id: true, name: true },
  })
  const wfMap = new Map(workflows.map((w) => [w.id, w.name]))

  const statsMap = new Map<string, WorkflowStats>()
  for (const g of groups) {
    if (!statsMap.has(g.workflowId)) {
      statsMap.set(g.workflowId, {
        workflowId: g.workflowId,
        workflowName: wfMap.get(g.workflowId) ?? g.workflowId,
        total: 0,
        open: 0,
        resolved: 0,
      })
    }
    const s = statsMap.get(g.workflowId)!
    s.total += g._count.id
    if (g.status === 'OPEN') s.open += g._count.id
    if (g.status === 'RESOLVED') s.resolved += g._count.id
  }

  const byWorkflow = [...statsMap.values()].sort((a, b) => b.total - a.total)

  return {
    date: dateStr,
    timezone,
    rangeStart: start.toISOString(),
    rangeEnd: end.toISOString(),
    totalEvents: byWorkflow.reduce((n, s) => n + s.total, 0),
    byWorkflow,
  }
}

// ── Public entry point ───────────────────────────────────────────────────────

/**
 * Generates (or retrieves) the daily summary for `dateStr` in `timezone`.
 * If `recalculate` is false and a run already exists, it is returned as-is.
 */
export async function runDailySummary(
  prisma: PrismaClient,
  dateStr: string,
  timezone: string,
  recalculate = false,
): Promise<SummaryRunResult> {
  if (!recalculate) {
    const existing = await prisma.dailySummaryRun.findUnique({
      where: { summaryDate_timezone: { summaryDate: dateStr, timezone } },
    })
    if (existing) return { status: 'existing', run: existing }
  }

  const snapshot = await buildSnapshot(prisma, dateStr, timezone)

  const run = await prisma.dailySummaryRun.upsert({
    where: { summaryDate_timezone: { summaryDate: dateStr, timezone } },
    create: { summaryDate: dateStr, timezone, snapshot: JSON.stringify(snapshot) },
    update: { generatedAt: new Date(), snapshot: JSON.stringify(snapshot) },
  })

  return { status: 'created', run }
}
