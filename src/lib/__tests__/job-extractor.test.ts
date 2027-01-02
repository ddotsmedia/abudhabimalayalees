import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractJob } from '@/lib/ai/job-extractor';

const reply = (body: unknown) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(body) } }] })));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('extractJob', () => {
  it('is off without a key and calls nothing', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    const f = reply({});
    vi.stubGlobal('fetch', f);
    expect(await extractJob('Driver wanted in Mussafah')).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
  it('never sends contacts, and drops values that are not allowed', async () => {
    vi.stubEnv('GROQ_API_KEY', 'test');
    const f = reply({ title: 'Driver', area: 'Moon', salaryMin: 2500, salaryMax: null, benefits: ['Visa', 'Car'], intro: 'Drive <staff>.', duties: ['Call 050 123 4567'], needs: [] });
    vi.stubGlobal('fetch', f);
    const job = await extractJob('Driver wanted. Call 050 123 4567 or a@b.ae');
    expect(String(f.mock.calls[0]![1]!.body)).not.toMatch(/4567|a@b\.ae/);
    expect(job).toMatchObject({ title: 'Driver', area: '', salaryMin: '2500', salaryMax: '', benefits: ['Visa'], employmentType: 'full_time' });
    expect(job!.descriptionHtml).toContain('Drive &lt;staff&gt;.');
    expect(job!.descriptionHtml).not.toContain('4567');
  });
});
