// Thin Twilio REST client — SMS fallback for phone OTP (Registration
// Phase 1.3) when WhatsApp (src/lib/whatsapp.ts, preferred) isn't
// configured or a send fails. No SDK dependency, same "fetch + fail
// gracefully" shape as the Green API client. Docs:
// https://www.twilio.com/docs/sms/api/message-resource
const API_URL = 'https://api.twilio.com/2010-04-01';

type TwilioCredentials = { accountSid: string; authToken: string; fromNumber: string };

function getCredentials(): TwilioCredentials | null {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  if (!accountSid || !authToken || !fromNumber) return null;
  return { accountSid, authToken, fromNumber };
}

export function isSmsConfigured(): boolean {
  return getCredentials() !== null;
}

// `to` accepts the same `+971...` format used everywhere else in this
// app. Returns false (never throws) on missing config or a failed
// request — SMS is a fallback channel, not something a request path
// should hard-fail on.
export async function sendSms(to: string, body: string): Promise<boolean> {
  const creds = getCredentials();
  if (!creds) {
    console.warn('[sms] Skipping send — TWILIO_ACCOUNT_SID/AUTH_TOKEN/FROM_NUMBER not configured.');
    return false;
  }

  const url = `${API_URL}/Accounts/${creds.accountSid}/Messages.json`;
  const auth = Buffer.from(`${creds.accountSid}:${creds.authToken}`).toString('base64');

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: to, From: creds.fromNumber, Body: body }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error(`[sms] Send failed: ${res.status} ${text}`);
      return false;
    }

    return true;
  } catch (err) {
    console.error('[sms] Send request failed:', err);
    return false;
  }
}
