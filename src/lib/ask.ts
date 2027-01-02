import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/server/db';
import { communityAnswers as answers, communityQuestions as questions } from '@/server/db/schema';

export const ASK_PAGE = 15;
const answerCount = sql<number>`(select count(*) from community_answers a where a.question_id = community_questions.id and a.status = 'approved')`.mapWith(Number);

/** Approved questions. Nothing here selects who wrote them. */
export async function listQuestions({ topic, q, open, page }: { topic?: string; q?: string; open?: boolean; page: number }) {
  const like = q && `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const where: SQL | undefined = and(
    eq(questions.status, 'approved'),
    topic ? eq(questions.topic, topic) : undefined,
    like ? or(ilike(questions.title, like), ilike(questions.details, like)) : undefined,
    open ? sql`not exists (select 1 from community_answers a where a.question_id = ${questions.id} and a.status = 'approved')` : undefined
  );
  const [[{ n }], rows] = await Promise.all([
    db.select({ n: count() }).from(questions).where(where),
    db.select({ slug: questions.slug, title: questions.title, topic: questions.topic, at: questions.createdAt, answers: answerCount }).from(questions).where(where).orderBy(desc(questions.createdAt)).limit(ASK_PAGE).offset((page - 1) * ASK_PAGE),
  ]);
  return { rows, total: n, pages: Math.max(1, Math.ceil(n / ASK_PAGE)) };
}

export async function getQuestion(slug: string) {
  const [q] = await db.select({ id: questions.id, slug: questions.slug, title: questions.title, details: questions.details, topic: questions.topic, at: questions.createdAt }).from(questions).where(and(eq(questions.slug, slug), eq(questions.status, 'approved'))).limit(1);
  if (!q) return null;
  const list = await db.select({ id: answers.id, text: answers.text, at: answers.createdAt }).from(answers).where(and(eq(answers.questionId, q.id), eq(answers.status, 'approved'))).orderBy(asc(answers.createdAt)).limit(200);
  return { ...q, answers: list };
}

/** What this member asked and answered, with its state. */
export async function myAsks(userId: string) {
  const [q, a] = await Promise.all([
    db.select({ id: questions.id, title: questions.title, slug: questions.slug, status: questions.status, note: questions.note, at: questions.createdAt }).from(questions).where(eq(questions.ownerId, userId)).orderBy(desc(questions.createdAt)).limit(20),
    db.select({ id: answers.id, title: questions.title, slug: questions.slug, status: answers.status, note: answers.note, at: answers.createdAt }).from(answers).innerJoin(questions, eq(questions.id, answers.questionId)).where(eq(answers.ownerId, userId)).orderBy(desc(answers.createdAt)).limit(20),
  ]);
  return [...q.map((x) => ({ ...x, kind: 'question' as const })), ...a.map((x) => ({ ...x, kind: 'answer' as const }))].sort((x, y) => y.at.getTime() - x.at.getTime());
}
