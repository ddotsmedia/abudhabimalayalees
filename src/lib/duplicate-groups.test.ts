import { describe, expect, it } from 'vitest';
import { groupDuplicates } from './duplicate-groups';

const p = (fullName: string, whatsappNumber: string) => ({ fullName, whatsappNumber });

describe('groupDuplicates', () => {
  it('groups by name or number, shared numbers first, and leaves single people out', () => {
    const groups = groupDuplicates([p('Anu Raj', '1'), p('anu  raj ', '2'), p('Zed', '3'), p('Binu', '4'), p('Binoy', '4'), p('Alone', '9')]);
    expect(groups.map((g) => [g.people.map((x) => x.fullName), g.sameNumber])).toEqual([
      [['Binu', 'Binoy'], true],
      [['Anu Raj', 'anu  raj '], false],
    ]);
  });
});
