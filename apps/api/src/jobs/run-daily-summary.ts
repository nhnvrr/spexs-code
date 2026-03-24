/**
 * Daily summary job — run once per day via an external scheduler (cron, etc.).
 *
 * Env vars:
 *   SUMMARY_DATE        ISO date "YYYY-MM-DD" (default: today in SUMMARY_TIMEZONE)
 *   SUMMARY_TIMEZONE    IANA timezone (default: "UTC")
 *   SUMMARY_RECALCULATE "true" to overwrite an existing run (default: false)
 *   SUMMARY_RECIPIENTS  Comma-separated email addresses for delivery
 *   SUMMARY_PDF_OUT     Directory to write the PDF file (default: none / skip)
 *
 * Usage (dev):
 *   pnpm --filter @repo/api summary:dev
 *
 * Usage (prod):
 *   pnpm --filter @repo/api summary
 */

import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { getPrismaClient } from '@repo/db'
import { runDailySummary, todayIn, type DailySummarySnapshot } from './daily-summary.service.js'
import { buildSummaryPdf } from './summary-pdf.js'
import { sendSummaryEmail } from '../notifications/email.adapter.js'

const timezone = process.env['SUMMARY_TIMEZONE'] ?? 'UTC'
const date = process.env['SUMMARY_DATE'] ?? todayIn(timezone)
const recalculate = process.env['SUMMARY_RECALCULATE'] === 'true'
const recipients = (process.env['SUMMARY_RECIPIENTS'] ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const pdfOutDir = process.env['SUMMARY_PDF_OUT'] ?? ''

async function main() {
  const prisma = getPrismaClient()

  try {
    console.log(`[summary] Running for ${date} (${timezone})${recalculate ? ' [recalculate]' : ''}`)

    const result = await runDailySummary(prisma, date, timezone, recalculate)
    const snapshot: DailySummarySnapshot = JSON.parse(result.run.snapshot) as DailySummarySnapshot

    if (result.status === 'existing') {
      console.log(
        `[summary] Existing run found (generated ${result.run.generatedAt.toISOString()}). ` +
          `Set SUMMARY_RECALCULATE=true to force regeneration.`,
      )
    } else {
      console.log(
        `[summary] Generated: ${snapshot.totalEvents} events across ` +
          `${snapshot.byWorkflow.length} workflow(s).`,
      )
    }

    // ── PDF ──────────────────────────────────────────────────────────────────
    let pdfBuffer: Buffer | undefined

    const shouldGeneratePdf = pdfOutDir || recipients.length > 0
    if (shouldGeneratePdf) {
      pdfBuffer = await buildSummaryPdf(snapshot)
      console.log(`[summary] PDF built (${Math.round(pdfBuffer.length / 1024)} KB)`)
    }

    if (pdfOutDir && pdfBuffer) {
      await mkdir(pdfOutDir, { recursive: true })
      const pdfPath = join(pdfOutDir, `summary-${date}.pdf`)
      await writeFile(pdfPath, pdfBuffer)
      console.log(`[summary] PDF saved → ${pdfPath}`)
    }

    // ── Email ─────────────────────────────────────────────────────────────────
    if (recipients.length === 0) {
      console.warn('[summary] No SUMMARY_RECIPIENTS configured — skipping email delivery')
      return
    }

    await Promise.all(
      recipients.map((to) => sendSummaryEmail({ to, snapshot, pdfBuffer })),
    )

    console.log(`[summary] Done. Delivered to ${recipients.length} recipient(s).`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error('[summary] Fatal error:', err)
  process.exit(1)
})
