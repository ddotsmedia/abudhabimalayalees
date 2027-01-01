import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendWelcomeMessage } from '@/lib/ddotscrm';

const member = { fullName: 'Anu\n Thomas', whatsappNumber: '+971500000000', memberNo: 12 };
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('DDOTSCRM_API_KEY', 'test-key');
  vi.stubEnv('DDOTSCRM_WELCOME_TEMPLATE', 'member_welcome');
  vi.stubEnv('DDOTSCRM_URL', '');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('sendWelcomeMessage', () => {
  it('sends the template with the name and membership number', async () => {
    fetchMock.mockResolvedValue(new Response('{"ok":true}'));
    expect(await sendWelcomeMessage(member)).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://ddotscrm.com/api/v1/notify');
    expect(init.headers.Authorization).toBe('Bearer test-key');
    expect(JSON.parse(init.body)).toEqual({ phone: '+971500000000', name: 'Anu Thomas', template: 'member_welcome', params: ['Anu Thomas', 'ADM-00012'] });
  });

  it('does nothing until it is set up', async () => {
    vi.stubEnv('DDOTSCRM_API_KEY', '');
    expect(await sendWelcomeMessage(member)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never throws, so a registration cannot fail because of it', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"error":"template not found"}', { status: 404 }));
    expect(await sendWelcomeMessage(member)).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await sendWelcomeMessage(member)).toBe(false);
  });
});
