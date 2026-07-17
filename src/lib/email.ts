import { Resend } from 'resend';

// Registration Phase 4.2 — extracted from src/lib/auth.ts's own inline
// `resend ? send : console.log` check (used 3 times there already, for
// password-reset/email-OTP/phone-OTP-adjacent flows), now that a 4th,
// unrelated call site (business verification notifications) needs the
// exact same "if email configured, otherwise skip" behavior task 4 asks
// for literally. auth.ts's own resend instance is left as-is — no
// reason to refactor already-shipped, working code for this.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export function isEmailConfigured(): boolean {
  return resend !== null;
}

export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }): Promise<void> {
  if (!resend) {
    // No RESEND_API_KEY set — log instead of silently dropping, same
    // stub pattern as every Resend call site in auth.ts.
    console.log(`[email] Would send "${subject}" to ${to} (RESEND_API_KEY not set)`);
    return;
  }
  await resend.emails.send({
    from: 'Abu Dhabi Malayalees <no-reply@abudhabimalayalees.com>',
    to,
    subject,
    html,
  });
}
