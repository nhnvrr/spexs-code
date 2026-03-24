import { Resend } from 'resend'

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
