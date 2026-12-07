// Web Push endpoints are URLs the *server* later POSTs to (web-push -> sendNotification), so an
// attacker-chosen endpoint is an SSRF vector (internal hosts, cloud metadata, etc.). Only the real
// browser push services are accepted: https, no credentials, default port, no IP literals, and the
// host must be one of (or a subdomain of) the known services below.
const PUSH_HOST_SUFFIXES = [
  'fcm.googleapis.com', // Chrome, Edge, Opera, Brave (FCM)
  'android.googleapis.com', // legacy GCM endpoints
  'push.services.mozilla.com', // Firefox (updates.push.services.mozilla.com + regional)
  'push.apple.com', // Safari / iOS web push (web.push.apple.com)
  'notify.windows.com', // Windows WNS (*.notify.windows.com)
] as const;

export function isAllowedPushEndpoint(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== '443') return false;
  const host = url.hostname.toLowerCase();
  if (!host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':')) return false; // IP literals / single-label hosts
  return PUSH_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
}
