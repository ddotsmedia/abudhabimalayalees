// Thin Green API (green-api.com) REST client — foundation only, no
// broadcast/notification/auto-post features yet (see BLOCKERS.md).
//
// Endpoint format confirmed against the actual GREEN-API docs, not
// guessed: https://green-api.com/en/docs/api/sending/SendMessage/ and
// https://green-api.com/en/docs/request-format/ — a fixed base domain
// (no per-instance subdomain), instance id and token both embedded in
// the URL path itself: `{apiUrl}/waInstance{idInstance}/{method}/{token}`.
const API_URL = 'https://api.greenapi.com';

type GreenApiCredentials = { instanceId: string; token: string };

function getCredentials(): GreenApiCredentials | null {
  const instanceId = process.env.GREEN_API_INSTANCE_ID;
  const token = process.env.GREEN_API_TOKEN;
  if (!instanceId || !token) return null;
  return { instanceId, token };
}

// Callers (and the health check) can check this before doing anything
// WhatsApp-related, rather than relying on every call site remembering
// to handle a `null` return.
export function isWhatsAppConfigured(): boolean {
  return getCredentials() !== null;
}

// Green API chatIds are digits-only + a suffix (`@c.us` individual,
// `@g.us` group) — no `+`, no spaces/dashes. Every phone field elsewhere
// in this app is stored as `+971...` (see BLOCKERS.md #87), so this
// strips everything but digits rather than assuming a specific format.
function toIndividualChatId(phone: string): string {
  return `${phone.replace(/\D/g, '')}@c.us`;
}

function toGroupChatId(groupId: string): string {
  return groupId.endsWith('@g.us') ? groupId : `${groupId.replace(/\D/g, '')}@g.us`;
}

// Every call site gets `null` back (never a throw) on missing config or
// a failed request — "fail gracefully, log + skip, don't crash the app"
// per the brief, since WhatsApp is a nice-to-have integration, not a
// dependency any request path should hard-fail on.
async function callGreenApi<T>(method: string, httpMethod: 'GET' | 'POST', body?: unknown): Promise<T | null> {
  const creds = getCredentials();
  if (!creds) {
    console.warn(`[whatsapp] Skipping ${method} — GREEN_API_INSTANCE_ID/GREEN_API_TOKEN not configured.`);
    return null;
  }

  const url = `${API_URL}/waInstance${creds.instanceId}/${method}/${creds.token}`;

  try {
    const res = await fetch(url, {
      method: httpMethod,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error(`[whatsapp] ${method} failed: ${res.status} ${text}`);
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    console.error(`[whatsapp] ${method} request failed:`, err);
    return null;
  }
}

export type SendMessageResult = { idMessage: string };

// `phone` accepts the same `+971...` format already used everywhere
// else in this app (classifieds.contactPhone, LLH's whatsappNumber) —
// non-digit characters are stripped before building the chatId.
export async function sendMessage(phone: string, text: string): Promise<SendMessageResult | null> {
  return callGreenApi<SendMessageResult>('sendMessage', 'POST', {
    chatId: toIndividualChatId(phone),
    message: text,
  });
}

export async function sendToGroup(groupId: string, text: string): Promise<SendMessageResult | null> {
  return callGreenApi<SendMessageResult>('sendMessage', 'POST', {
    chatId: toGroupChatId(groupId),
    message: text,
  });
}

export type InstanceState = 'authorized' | 'notAuthorized' | 'blocked' | 'starting' | 'yellowCard' | string;

// Cheap connectivity/auth check — doesn't send a message, just asks
// Green API whether this instance is currently authorized. Used by the
// connectivity verification for this feature and available for any
// future health-check surface.
export async function getInstanceState(): Promise<InstanceState | null> {
  const result = await callGreenApi<{ stateInstance: InstanceState }>('getStateInstance', 'GET');
  return result?.stateInstance ?? null;
}
