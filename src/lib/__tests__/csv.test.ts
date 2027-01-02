import { describe, it, expect } from 'vitest';
import { neutralizeCsvFormula, escapeCsvCell, toCsv } from '../csv';

describe('neutralizeCsvFormula', () => {
  it.each([['=SUM(A1:A2)'], ['+1+1'], ['+971501234567+1'], ['-2+3'], ['@SUM(1)'], ['\tcmd'], ['\rcmd']])('prefixes formula trigger %j with an apostrophe', (v) => {
    expect(neutralizeCsvFormula(v)).toBe(`'${v}`);
  });
  it.each([['plain'], [''], ['a=b'], [' =leading space'], ['Name: +971'], ['+971501234567']])('leaves %j alone', (v) => {
    expect(neutralizeCsvFormula(v)).toBe(v);
  });
});

describe('escapeCsvCell', () => {
  it('returns empty string for null/undefined', () => {
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
  });
  it('quotes values with commas, quotes and newlines', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
  });
  it('neutralises formula cells and quotes them when needed', () => {
    expect(escapeCsvCell('=HYPERLINK("http://x","go")')).toBe('"\'=HYPERLINK(""http://x"",""go"")"');
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
  });
  it('serialises Dates as ISO strings', () => {
    expect(escapeCsvCell(new Date('2026-01-02T03:04:05.000Z'))).toBe('2026-01-02T03:04:05.000Z');
  });
  it('quoteAll wraps every cell', () => {
    expect(escapeCsvCell('abc', { quoteAll: true })).toBe('"abc"');
    expect(escapeCsvCell('=x', { quoteAll: true })).toBe(`"'=x"`);
  });
});

describe('toCsv', () => {
  it('builds header + rows with safe cells', () => {
    const csv = toCsv(['Name', 'Note'], [['Asha', '=cmd'], ['Ravi, Jr', 'ok']]);
    expect(csv).toBe("Name,Note\nAsha,'=cmd\n\"Ravi, Jr\",ok");
  });
});
