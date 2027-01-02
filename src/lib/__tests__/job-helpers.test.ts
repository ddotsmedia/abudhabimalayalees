import { describe, expect, it } from 'vitest';
import { advertTips, parseJobMessage, scamWarnings, writeDescription } from '@/lib/job-helpers';

const message = `*URGENT HIRING*
Driver required
Company: Al Noor Trading LLC
Location: Mussafah
Salary AED 2,500 - 3,000
Visa and accommodation, free food, OT
Call 050 123 4567 or jobs@alnoor.ae`;

describe('parseJobMessage', () => {
  it('fills the fields from a WhatsApp message', () => {
    const p = parseJobMessage(message);
    expect(p).toMatchObject({ title: 'Driver', company: 'Al Noor Trading LLC', area: 'Mussafah', salaryMin: '2500', salaryMax: '3000', phone: '+971501234567', email: 'jobs@alnoor.ae', employmentType: 'full_time' });
    expect(p.benefits).toEqual(['Visa', 'Accommodation', 'Food', 'Overtime pay']);
  });
  it('keeps contact details out of the public description', () => {
    const html = parseJobMessage(message).descriptionHtml;
    expect(html).not.toMatch(/4567|alnoor\.ae/);
    expect(html).toContain('Driver required');
  });
  it('leaves unsure fields blank and escapes markup', () => {
    const p = parseJobMessage('Hiring: <b>Cook</b>\nNice place');
    expect(p.salaryMin).toBe('');
    expect(p.phone).toBe('');
    expect(p.descriptionHtml).not.toContain('<b>');
  });
});

describe('writeDescription, tips and warnings', () => {
  it('uses only the chosen benefits', () => {
    const html = writeDescription({ title: 'Driver', company: 'A <Co>', area: 'Mussafah', hours: '8 to 5', benefits: ['Visa'], skills: '' });
    expect(html).toContain('A &lt;Co&gt; is looking for a Driver in Mussafah.');
    expect(html).toContain('<li>Visa</li>');
    expect(html).not.toContain('Accommodation');
  });
  it('suggests what is missing', () => {
    expect(advertTips({ title: 'DRIVER', description: 'Drive.', salaryShown: false, area: '' })).toHaveLength(5);
  });
  it('warns about fees but not "no visa fees"', () => {
    expect(scamWarnings('Pay registration fee of AED 500')).toHaveLength(1);
    expect(scamWarnings('No visa charges. Free visa.')).toHaveLength(0);
  });
});
