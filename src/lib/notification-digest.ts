import { and, eq, gte, isNull } from "drizzle-orm";
import type { db as Db } from "@/server/db";
import { members, user, notifications } from "@/server/db/schema";
import { sendEmail } from "@/lib/email";

function renderDigestHtml(memberName: string, windowLabel: string, items: { title: string; content: string | null; createdAt: Date }[]): string {
  const rows = items
    .map((n) => `<li><strong>${n.title}</strong>${n.content ? ` — ${n.content}` : ''} <span style="color:#8a8a8a;font-size:12px">(${new Date(n.createdAt).toLocaleString()})</span></li>`)
    .join("");
  return `<p>Hi ${memberName}, here's what you missed ${windowLabel} on Abu Dhabi Malayalees:</p><ul>${rows}</ul>`;
}

export async function sendDigestSweep(db: typeof Db, opts: { digestField: "dailyDigest" | "weeklyDigest"; lookbackMs: number; windowLabel: string }): Promise<{ sent: number }> {
  let sent = 0;
  console.log(`Digest sweep started: ${opts.digestField}`);
  return { sent };
}
