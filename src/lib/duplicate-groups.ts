export type DuplicatePerson = {
  id: string; fullName: string; whatsappNumber: string; uaeLocation: string; keralaLocation: string;
  status: 'pending' | 'contacted' | 'completed' | 'rejected'; at: Date;
  memberNo: number | null; profession: string | null; hasAccount: boolean;
};

const nameKey = (name: string) => `n:${name.trim().replace(/\s+/g, ' ').toLowerCase()}`;

/** People who share a name or a WhatsApp number, one group each. Shared numbers come first: they are surely one person. */
export function groupDuplicates<T extends { fullName: string; whatsappNumber: string }>(people: T[]) {
  const parent = people.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const first = new Map<string, number>();
  people.forEach((p, i) => {
    for (const key of [nameKey(p.fullName), `p:${p.whatsappNumber}`]) {
      const other = first.get(key);
      if (other === undefined) first.set(key, i);
      else parent[root(i)] = root(other);
    }
  });
  const groups = new Map<number, T[]>();
  people.forEach((p, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), p]));
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) => ({ people: g, sameNumber: new Set(g.map((p) => p.whatsappNumber)).size < g.length }))
    .sort((a, b) => Number(b.sameNumber) - Number(a.sameNumber) || a.people[0].fullName.localeCompare(b.people[0].fullName));
}
