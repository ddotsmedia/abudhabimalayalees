export type RssItem = { title: string; link: string; description: string | null; at: Date | null };

const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function buildRss({ title, link, description, items }: { title: string; link: string; description: string; items: RssItem[] }): string {
  const rows = items.map((i) =>
    `<item><title>${xml(i.title)}</title><link>${xml(i.link)}</link><guid>${xml(i.link)}</guid>${i.description ? `<description>${xml(i.description)}</description>` : ''}${i.at ? `<pubDate>${i.at.toUTCString()}</pubDate>` : ''}</item>`);
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(title)}</title><link>${xml(link)}</link><description>${xml(description)}</description>${rows.join('')}</channel></rss>`;
}
