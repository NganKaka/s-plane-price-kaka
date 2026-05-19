import { Resend } from 'resend';

let cached: Resend | null = null;

function client(): Resend | null {
  if (cached) return cached;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  cached = new Resend(key);
  return cached;
}

export function resendHealth(): 'configured' | 'missing' {
  return process.env.RESEND_API_KEY ? 'configured' : 'missing';
}

export interface EmailRequest {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendAlertEmail(req: EmailRequest): Promise<string> {
  const resend = client();
  const from = process.env.RESEND_FROM_EMAIL || 'alerts@example.com';
  if (!resend) {
    console.log(`[email:dry-run] to=${req.to} subject=${req.subject}`);
    return 'dry-run';
  }
  const result = await resend.emails.send({
    from,
    to: req.to,
    subject: req.subject,
    text: req.text,
    html: req.html,
  });
  if (result.error) throw new Error(result.error.message);
  return result.data?.id ?? 'sent';
}
