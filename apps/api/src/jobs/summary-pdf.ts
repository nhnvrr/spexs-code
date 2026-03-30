import PDFDocument from 'pdfkit'
import type { DailySummarySnapshot } from './daily-summary.service.js'

// ── App palette ───────────────────────────────────────────────────────────────
const C = {
  bg: '#f8f6f3',
  header: '#1c1714',
  brand: '#c07800',
  card: '#e2dcd6',
  border: '#d6d0ca',
  text: '#1c1714',
  muted: '#6b6460',
  open: '#c07800',
  resolved: '#5fa77b',
  white: '#f8f6f3',
} as const

function hex(color: string): [number, number, number] {
  const v = parseInt(color.replace('#', ''), 16)
  return [(v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff]
}

// ── Layout constants ──────────────────────────────────────────────────────────
const MARGIN = 40
const PAGE_W = 595 // A4 width in pts
const CONTENT_W = PAGE_W - MARGIN * 2

function fillRect(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  doc.save().rect(x, y, w, h).fill(color).restore()
}

function drawRoundedRect(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) {
  doc.save().roundedRect(x, y, w, h, r).fill(fill).restore()
}

// ── Public builder ────────────────────────────────────────────────────────────

/**
 * Builds a PDF buffer for the given daily summary snapshot.
 * The design matches the app's warm palette.
 */
export function buildSummaryPdf(snapshot: DailySummarySnapshot): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true })
    const chunks: Buffer[] = []

    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    // ── Background ────────────────────────────────────────────────────────────
    fillRect(doc, 0, 0, PAGE_W, 842, C.bg)

    let y = MARGIN

    // ── Header bar ────────────────────────────────────────────────────────────
    fillRect(doc, 0, 0, PAGE_W, 70, C.header)

    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor(C.brand)
      .text('Spexs', MARGIN, 22, { lineBreak: false })

    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor(C.white)
      .text('Daily Summary Report', MARGIN + 70, 26, { lineBreak: false })

    y = 90

    // ── Date / timezone pill ──────────────────────────────────────────────────
    drawRoundedRect(doc, MARGIN, y, CONTENT_W, 44, 6, C.card)

    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(C.brand)
      .text(snapshot.date, MARGIN + 16, y + 8, { lineBreak: false })

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(C.muted)
      .text(
        `${snapshot.timezone} · ${snapshot.totalEvents} event${snapshot.totalEvents !== 1 ? 's' : ''}`,
        MARGIN + 90,
        y + 10,
        { lineBreak: false },
      )

    const generatedLabel = `Generated ${new Date().toUTCString()}`
    const labelW = doc.widthOfString(generatedLabel) + 8
    doc
      .fontSize(9)
      .fillColor(C.muted)
      .text(generatedLabel, PAGE_W - MARGIN - labelW, y + 13, { lineBreak: false, width: labelW })

    y += 62

    // ── Section title ─────────────────────────────────────────────────────────
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(C.muted)
      .text('BREAKDOWN BY WORKFLOW', MARGIN, y, { characterSpacing: 0.8 })

    y += 18

    // ── Table header ──────────────────────────────────────────────────────────
    const COL = {
      name: { x: MARGIN, w: CONTENT_W * 0.42 },
      total: { x: MARGIN + CONTENT_W * 0.42, w: CONTENT_W * 0.18 },
      open: { x: MARGIN + CONTENT_W * 0.6, w: CONTENT_W * 0.19 },
      resolved: { x: MARGIN + CONTENT_W * 0.79, w: CONTENT_W * 0.21 },
    }

    fillRect(doc, MARGIN, y, CONTENT_W, 24, C.header)
    doc.font('Helvetica-Bold').fontSize(9).fillColor(C.white)
    doc.text('Workflow', COL.name.x + 8, y + 7, { lineBreak: false })
    doc.text('Total', COL.total.x + 4, y + 7, { lineBreak: false })
    doc.text('Open', COL.open.x + 4, y + 7, { lineBreak: false })
    doc.text('Resolved', COL.resolved.x + 4, y + 7, { lineBreak: false })

    y += 24

    // ── Table rows ────────────────────────────────────────────────────────────
    if (snapshot.byWorkflow.length === 0) {
      drawRoundedRect(doc, MARGIN, y, CONTENT_W, 36, 0, C.card)
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor(C.muted)
        .text('No events recorded for this period.', MARGIN + 8, y + 11)
      y += 36
    } else {
      for (let i = 0; i < snapshot.byWorkflow.length; i++) {
        const row = snapshot.byWorkflow[i]
        const rowBg = i % 2 === 0 ? C.card : C.bg
        const ROW_H = 28

        fillRect(doc, MARGIN, y, CONTENT_W, ROW_H, rowBg)

        // Workflow name — truncate if needed
        doc.font('Helvetica-Bold').fontSize(10).fillColor(C.text)
        doc.text(row.workflowName, COL.name.x + 8, y + 8, {
          lineBreak: false,
          width: COL.name.w - 16,
          ellipsis: true,
        })

        // Total
        doc.font('Helvetica').fontSize(10).fillColor(C.text)
        doc.text(String(row.total), COL.total.x + 4, y + 8, { lineBreak: false })

        // Open — amber
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(row.open > 0 ? C.open : C.muted)
        doc.text(String(row.open), COL.open.x + 4, y + 8, { lineBreak: false })

        // Resolved — green
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(row.resolved > 0 ? C.resolved : C.muted)
        doc.text(String(row.resolved), COL.resolved.x + 4, y + 8, { lineBreak: false })

        // Bottom border
        doc
          .save()
          .strokeColor(C.border)
          .lineWidth(0.5)
          .moveTo(MARGIN, y + ROW_H)
          .lineTo(MARGIN + CONTENT_W, y + ROW_H)
          .stroke()
          .restore()

        y += ROW_H

        // Page break if needed
        if (y > 760 && i < snapshot.byWorkflow.length - 1) {
          doc.addPage()
          fillRect(doc, 0, 0, PAGE_W, 842, C.bg)
          y = MARGIN
        }
      }
    }

    y += 16

    // ── Totals row ────────────────────────────────────────────────────────────
    fillRect(doc, MARGIN, y, CONTENT_W, 28, C.header)

    const totalOpen = snapshot.byWorkflow.reduce((n, s) => n + s.open, 0)
    const totalResolved = snapshot.byWorkflow.reduce((n, s) => n + s.resolved, 0)

    doc.font('Helvetica-Bold').fontSize(10).fillColor(C.white)
    doc.text('Total', COL.name.x + 8, y + 8, { lineBreak: false })
    doc.text(String(snapshot.totalEvents), COL.total.x + 4, y + 8, { lineBreak: false })

    doc.fillColor(totalOpen > 0 ? C.brand : C.white)
    doc.text(String(totalOpen), COL.open.x + 4, y + 8, { lineBreak: false })

    doc.fillColor(totalResolved > 0 ? C.resolved : C.white)
    doc.text(String(totalResolved), COL.resolved.x + 4, y + 8, { lineBreak: false })

    y += 44

    // ── Range footnote ────────────────────────────────────────────────────────
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(C.muted)
      .text(`Range: ${snapshot.rangeStart} → ${snapshot.rangeEnd}`, MARGIN, y, { lineBreak: false })

    // ── Footer ────────────────────────────────────────────────────────────────
    const pageCount = doc.bufferedPageRange().count
    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i)
      fillRect(doc, 0, 820, PAGE_W, 22, C.header)
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(C.muted)
        .text(`Spexs · Daily Summary · ${snapshot.date}`, MARGIN, 825, { lineBreak: false })
      doc.text(`Page ${i + 1} of ${pageCount}`, PAGE_W - MARGIN - 60, 825, { lineBreak: false })
    }

    doc.end()
  })
}
