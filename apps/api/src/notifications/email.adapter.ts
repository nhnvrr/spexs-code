import { Resend } from 'resend'
import type { DailySummarySnapshot } from '../jobs/daily-summary.service.js'

// Lazy singleton — resolved on first sendEmail call so env vars are
// guaranteed to be loaded regardless of module import order.
let resend: Resend | null | undefined = undefined

function getResend(): Resend | null {
  if (resend !== undefined) return resend
  const apiKey = process.env['RESEND_API_KEY']
  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY is not set — email delivery is disabled')
    resend = null
    return null
  }
  resend = new Resend(apiKey)
  return resend
}

function buildHtml(subject: string, message: string): string {
  const lines = message
    .split('\n')
    .map((l) => (l.trim() ? `<p style="margin:0 0 8px">${l}</p>` : '<br>'))
    .join('\n')

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0ede9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:560px">

        <!-- Header -->
        <tr>
          <td style="background:#1c1714;border-radius:10px 10px 0 0;padding:20px 32px;text-align:center">
            <span style="font-size:20px;font-weight:800;color:#c07800;letter-spacing:-0.02em">Spexs</span>
          </td>
        </tr>

        <!-- Alert banner -->
        <tr>
          <td style="background:#c07800;padding:12px 32px">
            <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#1c1714">
              Workflow Alert
            </p>
            <p style="margin:4px 0 0;font-size:16px;font-weight:700;color:#1c1714">
              ${subject}
            </p>
          </td>
        </tr>

        <!-- Message body -->
        <tr>
          <td style="background:#edeae5;padding:28px 32px;border-radius:0 0 10px 10px">
            <div style="background:#f8f6f3;border:1px solid #d6d0ca;border-radius:8px;padding:20px 24px;
                        font-size:14px;line-height:1.7;color:#1c1714">
              ${lines}
            </div>

            <!-- Footer -->
            <p style="margin:24px 0 0;font-size:11px;color:#1c1714;opacity:0.4;text-align:center">
              Sent by Spexs · Workflow notification
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function buildSummaryHtml(snapshot: DailySummarySnapshot): string {
  const totalOpen = snapshot.byWorkflow.reduce((n, s) => n + s.open, 0)
  const totalResolved = snapshot.byWorkflow.reduce((n, s) => n + s.resolved, 0)

  const rows = snapshot.byWorkflow.length
    ? snapshot.byWorkflow
        .map(
          (s, i) => `
      <tr style="background:${i % 2 === 0 ? '#e2dcd6' : '#edeae5'}">
        <td style="padding:8px 12px;font-weight:700;color:#1c1714;font-size:13px">${s.workflowName}</td>
        <td style="padding:8px 12px;text-align:center;color:#1c1714;font-size:13px">${s.total}</td>
        <td style="padding:8px 12px;text-align:center;font-weight:700;color:${s.open > 0 ? '#c07800' : '#9e9690'};font-size:13px">${s.open}</td>
        <td style="padding:8px 12px;text-align:center;font-weight:700;color:${s.resolved > 0 ? '#5fa77b' : '#9e9690'};font-size:13px">${s.resolved}</td>
      </tr>`,
        )
        .join('')
    : `<tr><td colspan="4" style="padding:16px 12px;text-align:center;color:#9e9690;font-size:13px">No events recorded for this period.</td></tr>`

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f0ede9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:600px">

        <!-- Header -->
        <tr>
          <td style="background:#1c1714;border-radius:10px 10px 0 0;padding:20px 32px;text-align:center">
            <span style="font-size:20px;font-weight:800;color:#c07800;letter-spacing:-0.02em">Spexs</span>
          </td>
        </tr>

        <!-- Banner -->
        <tr>
          <td style="background:#c07800;padding:12px 32px">
            <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#1c1714">Daily Summary</p>
            <p style="margin:4px 0 0;font-size:16px;font-weight:700;color:#1c1714">${snapshot.date} · ${snapshot.timezone}</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#edeae5;padding:24px 32px;border-radius:0 0 10px 10px">

            <!-- Stats row -->
            <table width="100%" cellpadding="0" cellspacing="8" style="margin-bottom:20px">
              <tr>
                <td style="background:#f8f6f3;border:1px solid #d6d0ca;border-radius:8px;padding:12px 16px;text-align:center">
                  <p style="margin:0;font-size:22px;font-weight:800;color:#1c1714">${snapshot.totalEvents}</p>
                  <p style="margin:4px 0 0;font-size:11px;color:#6b6460;text-transform:uppercase;letter-spacing:0.05em">Total</p>
                </td>
                <td style="background:#f8f6f3;border:1px solid #d6d0ca;border-radius:8px;padding:12px 16px;text-align:center">
                  <p style="margin:0;font-size:22px;font-weight:800;color:${totalOpen > 0 ? '#c07800' : '#9e9690'}">${totalOpen}</p>
                  <p style="margin:4px 0 0;font-size:11px;color:#6b6460;text-transform:uppercase;letter-spacing:0.05em">Open</p>
                </td>
                <td style="background:#f8f6f3;border:1px solid #d6d0ca;border-radius:8px;padding:12px 16px;text-align:center">
                  <p style="margin:0;font-size:22px;font-weight:800;color:${totalResolved > 0 ? '#5fa77b' : '#9e9690'}">${totalResolved}</p>
                  <p style="margin:4px 0 0;font-size:11px;color:#6b6460;text-transform:uppercase;letter-spacing:0.05em">Resolved</p>
                </td>
              </tr>
            </table>

            <!-- Breakdown table -->
            <table width="100%" cellpadding="0" cellspacing="0" style="border-radius:8px;overflow:hidden;border:1px solid #d6d0ca">
              <thead>
                <tr style="background:#1c1714">
                  <th style="padding:8px 12px;text-align:left;font-size:11px;font-weight:700;letter-spacing:0.05em;color:#f8f6f3;text-transform:uppercase">Workflow</th>
                  <th style="padding:8px 12px;text-align:center;font-size:11px;font-weight:700;letter-spacing:0.05em;color:#f8f6f3;text-transform:uppercase">Total</th>
                  <th style="padding:8px 12px;text-align:center;font-size:11px;font-weight:700;letter-spacing:0.05em;color:#c07800;text-transform:uppercase">Open</th>
                  <th style="padding:8px 12px;text-align:center;font-size:11px;font-weight:700;letter-spacing:0.05em;color:#5fa77b;text-transform:uppercase">Resolved</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>

            <p style="margin:20px 0 0;font-size:11px;color:#9e9690;text-align:center">
              Sent by Spexs · Range ${snapshot.rangeStart} → ${snapshot.rangeEnd}
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

export async function sendSummaryEmail(params: {
  to: string
  snapshot: DailySummarySnapshot
  pdfBuffer?: Buffer
}): Promise<void> {
  const client = getResend()
  if (!client) {
    console.warn(`[email] Skipping summary delivery to ${params.to} — no API key configured`)
    return
  }
  const from = process.env['RESEND_FROM_EMAIL'] ?? 'onboarding@resend.dev'
  const subject = `Daily Summary: ${params.snapshot.date} (${params.snapshot.timezone})`
  const text = [
    `Daily Summary — ${params.snapshot.date} (${params.snapshot.timezone})`,
    `Total events: ${params.snapshot.totalEvents}`,
    '',
    ...params.snapshot.byWorkflow.map(
      (s) => `  ${s.workflowName}: ${s.total} total, ${s.open} open, ${s.resolved} resolved`,
    ),
  ].join('\n')

  try {
    await client.emails.send({
      from,
      to: params.to,
      subject,
      text,
      html: buildSummaryHtml(params.snapshot),
      attachments: params.pdfBuffer
        ? [{ filename: `summary-${params.snapshot.date}.pdf`, content: params.pdfBuffer }]
        : [],
    })
    console.log(`[email] Summary sent → ${params.to}`)
  } catch (err) {
    console.error(`[email] Summary failed → ${params.to}:`, err)
  }
}

export async function sendEmail(params: {
  to: string
  subject: string
  text: string
}): Promise<void> {
  const client = getResend()
  if (!client) {
    console.warn(`[email] Skipping delivery to ${params.to} — no API key configured`)
    return
  }
  const fromEmail = process.env['RESEND_FROM_EMAIL'] ?? 'onboarding@resend.dev'
  try {
    await client.emails.send({
      from: fromEmail,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: buildHtml(params.subject, params.text),
    })
    console.log(`[email] Sent → ${params.to} | ${params.subject}`)
  } catch (err) {
    console.error(`[email] Failed → ${params.to}:`, err)
  }
}
