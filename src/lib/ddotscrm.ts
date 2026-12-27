import { formatMemberNo } from '@/lib/member-number';

// Thin client for our own WhatsApp CRM (ddotscrm.com), which sends through the
// official WhatsApp Cloud API. A new member has never written to us, so
// WhatsApp only allows a template that Meta has approved.
const TIMEOUT_MS = 10_000;

/** Off until DDOTSCRM_API_KEY and DDOTSCRM_WELCOME_TEMPLATE are both set. */
export function isCrmConfigured(): boolean {
  return !!process.env.DDOTSCRM_API_KEY && !!process.env.DDOTSCRM_WELCOME_TEMPLATE;
}

/**
 * Confirms a new membership on WhatsApp. Template parameters: {{1}} name, {{2}} membership number.
 * Never throws: a registration must not fail because the message could not be sent.
 */
export async function sendWelcomeMessage(member: { fullName: string; whatsappNumber: string; memberNo: number }): Promise<boolean> {
  if (!isCrmConfigured()) return false;
  // Meta refuses parameters with line breaks, tabs or long runs of spaces.
  const name = member.fullName.replace(/\s+/g, ' ').trim();
  try {
    const res = await fetch(`${process.env.DDOTSCRM_URL || 'https://ddotscrm.com'}/api/v1/notify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.DDOTSCRM_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: member.whatsappNumber,
        name,
        template: process.env.DDOTSCRM_WELCOME_TEMPLATE,
        params: [name, formatMemberNo(member.memberNo)],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return true;
    // The answer never holds the person's details, so it is safe to log.
    console.error(`[ddotscrm] Welcome message not sent: ${res.status} ${(await res.text().catch(() => '')).slice(0, 300)}`);
  } catch (err) {
    console.error('[ddotscrm] Welcome message request failed:', err instanceof Error ? err.message : err);
  }
  return false;
}
