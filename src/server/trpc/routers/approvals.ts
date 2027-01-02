import { domainWarning } from '@/lib/network-contact';
import { noticeMemberId } from '@/lib/notice-member';
import { deletePrivateFile } from '@/lib/private-storage';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, eq, gt, inArray, isNotNull, ne, or, sql } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { admGroupRegistrations, businesses, businessQa, businessReviews, classifieds, communityAnswers, communityNotices, communityQuestions, events, jobReports, jobs, memberRequests, members, networkPosts, networkProfiles, networkReports, organisations, user, type OrganisationDetails } from '@/server/db/schema';
import { formatMemberNo } from '@/lib/member-number';
import { editMember } from '@/server/member-edit';
import { contactDetails, topicOf } from '@/lib/ask-topics';
import { noticeKind } from '@/lib/notice-kinds';
import { submitToIndexNow } from '@/lib/indexnow';
import { deleteJobFromIndex, indexJob } from '@/lib/algolia';
import { invalidateCachePattern } from '@/lib/cache';
import { notifyOwnerOfReview } from '@/lib/review-notify';
import { sendNotification } from '@/lib/notifications';

// Nothing a member posts is public before an admin approves it. This is the one list of what is waiting.
const LIMIT = 100;

/** What counts as waiting, for each kind of post. The menu number and the list both use these. */
const waiting = {
  job: () => eq(jobs.status, 'draft'),
  listing: () => and(eq(classifieds.needsReview, true), eq(classifieds.status, 'active'), gt(classifieds.expiresAt, new Date())),
  // An admin's own draft is unfinished work, not a request.
  event: () => and(eq(events.status, 'draft'), gt(events.endDate, new Date()), ne(user.role, 'admin')),
  /** A new organisation, or new details for an approved one. */
  organisation: () => or(eq(organisations.status, 'pending'), and(eq(organisations.status, 'approved'), isNotNull(organisations.changes))),
  ask: () => eq(communityQuestions.status, 'pending'),
  answer: () => eq(communityAnswers.status, 'pending'),
  notice: () => eq(communityNotices.status, 'pending'),
  /** A new profile, or edits to an approved one. */
  profile: () => or(eq(networkProfiles.status, 'pending'), and(eq(networkProfiles.status, 'approved'), isNotNull(networkProfiles.changes))),
  report: () => eq(networkProfiles.status, 'approved'),
  post: () => eq(networkPosts.status, 'pending'),
  jobReport: () => eq(jobs.status, 'published'),
  question: () => and(eq(businessQa.status, 'pending'), isNotNull(businessQa.answerText)),
  review: () => inArray(businessReviews.moderationStatus, ['pending', 'flagged']),
};
const KINDS = ['job', 'listing', 'event', 'organisation', 'ask', 'answer', 'notice', 'profile', 'report', 'post', 'question', 'review', 'jobReport', 'membership'] as const;
type Kind = (typeof KINDS)[number];

export type WaitingPost = { kind: Kind; id: string; title: string; facts: string[]; text: string; photos: string[]; warning: string | null; by: string; at: Date };

/** Where an approved post shows. A business review or answer changes a page listed by the admin button. */
const publicPages = (kind: Kind, id: string): string[] =>
  ({ job: [`/jobs/${id}`, '/jobs'], listing: [`/classifieds/${id}`, '/classifieds'], event: [`/events/${id}`, '/events'], organisation: ['/associations'], ask: ['/ask'], answer: ['/ask'], notice: ['/notices'], profile: [], report: [], post: [], question: [], review: [], jobReport: [], membership: [] })[kind];

const FIELD: Record<keyof OrganisationDetails, string> = { name: 'Name', kind: 'Kind', area: 'Area', about: 'About', contactPerson: 'Contact person', phone: 'Mobile', email: 'Email', website: 'Website', showContact: 'Show phone and email' };
const shown = (v: string | boolean | null) => (v === true ? 'yes' : v === false ? 'no' : v || 'nothing');

const CHANGE: Record<string, string> = { fullName: 'Name', uaeLocation: 'Lives in', keralaLocation: 'Home', homeCountry: 'Home country', homeState: 'Home state', profession: 'Job' };

export async function countWaitingPosts(db: typeof Db): Promise<number> {
  const counts = await Promise.all([
    db.$count(jobs, waiting.job()),
    db.$count(classifieds, waiting.listing()),
    db.select({ id: events.id }).from(events).innerJoin(user, eq(user.id, events.organizerId)).where(waiting.event()).then((r) => r.length),
    db.$count(organisations, waiting.organisation()),
    db.$count(communityQuestions, waiting.ask()),
    db.$count(communityAnswers, waiting.answer()),
    db.$count(communityNotices, waiting.notice()),
    db.$count(networkProfiles, waiting.profile()),
    db.select({ id: networkReports.id }).from(networkReports).innerJoin(networkProfiles, eq(networkProfiles.id, networkReports.profileId)).where(waiting.report()).then((r) => r.length),
    db.$count(networkPosts, waiting.post()),
    db.$count(businessQa, waiting.question()),
    db.$count(businessReviews, waiting.review()),
    db.select({ id: jobReports.id }).from(jobReports).innerJoin(jobs, eq(jobs.id, jobReports.jobId)).where(waiting.jobReport()).then((r) => r.length),
  ]);
  const requests = await db.$count(memberRequests);
  return requests + counts.reduce((a, b) => a + b, 0);
}

const words = (s: string) => s.replace(/[_-]/g, ' ').replace(/^./, (c) => c.toUpperCase());
const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });
const facts = (...f: (string | null | undefined | false)[]) => f.filter((x): x is string => !!x);

export const approvalsRouter = createTRPCRouter({
  list: adminProcedure.query(async ({ ctx: { db } }): Promise<WaitingPost[]> => {
    const requests = await db
      .select({ p: memberRequests, m: admGroupRegistrations, by: user.name, email: user.email })
      .from(memberRequests)
      .innerJoin(admGroupRegistrations, eq(admGroupRegistrations.id, memberRequests.registrationId))
      .leftJoin(user, eq(user.id, memberRequests.userId))
      .orderBy(asc(memberRequests.createdAt))
      .limit(LIMIT);
    const by = { by: user.name };
    const [j, l, e, o, q, r, asked, answered, noticed, joined, reported, written] = await Promise.all([
      db.select({ p: jobs, ...by }).from(jobs).leftJoin(user, eq(user.id, jobs.posterId)).where(waiting.job()).orderBy(asc(jobs.createdAt)).limit(LIMIT),
      db.select({ p: classifieds, risk: sql<number>`coalesce((select sum(f.risk_score) from fraud_flags f where f.listing_id = ${classifieds.id}), 0)::int`, ...by }).from(classifieds).leftJoin(user, eq(user.id, classifieds.posterId)).where(waiting.listing()).orderBy(asc(classifieds.createdAt)).limit(LIMIT),
      db.select({ p: events, org: organisations.name, ...by }).from(events).innerJoin(user, eq(user.id, events.organizerId)).leftJoin(organisations, eq(organisations.id, events.organisationId)).where(waiting.event()).orderBy(asc(events.createdAt)).limit(LIMIT),
      db.select({ p: organisations, ...by }).from(organisations).innerJoin(user, eq(user.id, organisations.ownerId)).where(waiting.organisation()).orderBy(asc(organisations.updatedAt)).limit(LIMIT),
      db.select({ p: businessQa, business: businesses.name, ...by }).from(businessQa).innerJoin(businesses, eq(businesses.id, businessQa.businessId)).leftJoin(user, eq(user.id, businessQa.answeredByUserId)).where(waiting.question()).orderBy(asc(businessQa.createdAt)).limit(LIMIT),
      db.select({ p: businessReviews, business: businesses.name, ...by }).from(businessReviews).innerJoin(businesses, eq(businesses.id, businessReviews.businessId)).leftJoin(user, eq(user.id, businessReviews.reviewerId)).where(waiting.review()).orderBy(asc(businessReviews.createdAt)).limit(LIMIT),
      db.select({ p: communityQuestions, ...by }).from(communityQuestions).leftJoin(user, eq(user.id, communityQuestions.ownerId)).where(waiting.ask()).orderBy(asc(communityQuestions.createdAt)).limit(LIMIT),
      db.select({ p: communityAnswers, question: communityQuestions.title, ...by }).from(communityAnswers).innerJoin(communityQuestions, eq(communityQuestions.id, communityAnswers.questionId)).leftJoin(user, eq(user.id, communityAnswers.ownerId)).where(waiting.answer()).orderBy(asc(communityAnswers.createdAt)).limit(LIMIT),
      db.select({ p: communityNotices, ...by }).from(communityNotices).leftJoin(user, eq(user.id, communityNotices.ownerId)).where(waiting.notice()).orderBy(asc(communityNotices.createdAt)).limit(LIMIT),
      db.select({ p: networkProfiles, ...by }).from(networkProfiles).innerJoin(user, eq(user.id, networkProfiles.userId)).where(waiting.profile()).orderBy(asc(networkProfiles.updatedAt)).limit(LIMIT),
      db.select({ p: networkReports, name: networkProfiles.displayName, job: networkProfiles.jobTitle, ...by }).from(networkReports).innerJoin(networkProfiles, eq(networkProfiles.id, networkReports.profileId)).leftJoin(user, eq(user.id, networkReports.reporterId)).where(waiting.report()).orderBy(asc(networkReports.createdAt)).limit(LIMIT),
      db.select({ p: networkPosts, about: networkProfiles.displayName, ...by }).from(networkPosts).leftJoin(networkProfiles, eq(networkProfiles.id, networkPosts.profileId)).leftJoin(user, eq(user.id, networkPosts.userId)).where(waiting.post()).orderBy(asc(networkPosts.createdAt)).limit(LIMIT),
    ]);
    const flagged = await db.select({ p: jobReports, title: jobs.title, company: jobs.company, ...by }).from(jobReports).innerJoin(jobs, eq(jobs.id, jobReports.jobId)).leftJoin(user, eq(user.id, jobReports.reporterId)).where(waiting.jobReport()).orderBy(asc(jobReports.createdAt)).limit(LIMIT);
    const base = { photos: [] as string[], warning: null };
    // Is each network applicant a group member? A linked account is certain; only the same number is not.
    const accounts = joined.map(({ p }) => p.userId);
    const numbers = joined.flatMap(({ p }) => (p.whatsapp ? [p.whatsapp] : []));
    const groups = accounts.length
      ? await db.select({ userId: admGroupRegistrations.userId, whatsapp: admGroupRegistrations.whatsappNumber, memberNo: admGroupRegistrations.memberNo, status: admGroupRegistrations.status }).from(admGroupRegistrations).where(or(inArray(admGroupRegistrations.userId, accounts), numbers.length ? inArray(admGroupRegistrations.whatsappNumber, numbers) : undefined))
      : [];
    const membership = (userId: string, whatsapp: string | null) => {
      const own = groups.find((g) => g.userId === userId);
      if (own) return `Group member ${formatMemberNo(own.memberNo)} (${own.status === 'completed' ? 'approved' : own.status === 'rejected' ? 'rejected' : 'waiting'})`;
      const same = groups.find((g) => g.whatsapp === whatsapp);
      return same ? `Same WhatsApp as ${formatMemberNo(same.memberNo)}, not linked` : 'Not a group member';
    };
    const all: WaitingPost[] = [
      ...flagged.map(({ p, title, company, by }) => ({ ...base, kind: 'jobReport' as const, id: p.id, title: `Report about the job ${title}`, facts: [company], text: p.reason, by: by ?? 'Unknown', at: p.createdAt })),
      ...j.map(({ p, by }) => ({ ...base, kind: 'job' as const, id: p.id, title: p.title, facts: facts(p.company, p.area, words(p.employmentType), p.salaryMin != null && `From ${p.salaryMin} ${p.salaryCurrency} a ${p.salaryPeriod}${p.salaryVisible ? '' : ' (hidden from visitors)'}`, p.applyEmail, p.applyUrl, p.applyPhone && `Apply number ${p.applyPhone}`), text: p.description, by: by ?? 'Unknown', at: p.createdAt })),
      ...l.map(({ p, risk, by }) => ({ ...base, kind: 'listing' as const, id: p.id, title: p.title, facts: facts(words(p.category), p.uaeArea, p.price != null && `AED ${p.price}`, p.contactPhone), text: p.description, photos: p.photoUrls ?? [], warning: risk > 40 ? 'This may be a scam. Check it carefully.' : null, by: by ?? 'Unknown', at: p.createdAt })),
      ...e.map(({ p, org, by }) => ({ ...base, kind: 'event' as const, id: p.id, title: p.title, facts: facts(org && `By ${org}`, `${day.format(p.startDate)} to ${day.format(p.endDate)}`, p.venue, p.city, p.isFree ? 'Free' : `Price: ${p.priceAmount ?? '?'} ${p.priceCurrency}`), text: p.description, by, at: p.createdAt })),
      ...o.map(({ p, by }) => {
        const c = p.changes;
        return {
          ...base,
          kind: 'organisation' as const,
          id: p.id,
          title: c ? `New details for ${p.name}` : p.name,
          facts: c ? [] : facts(p.kind, p.area, p.contactPerson, p.phone, p.email, p.website, p.showContact ? 'Phone and email are public' : 'Phone and email stay private'),
          text: c ? (Object.keys(FIELD) as (keyof OrganisationDetails)[]).filter((k) => c[k] !== p[k]).map((k) => `${FIELD[k]}: ${shown(c[k])}\n(before: ${shown(p[k])})`).join('\n\n') || 'Nothing is different.' : p.about,
          by,
          at: p.updatedAt,
        };
      }),
      ...asked.map(({ p, by }) => ({ ...base, kind: 'ask' as const, id: p.id, title: p.title, facts: [topicOf(p.topic).label], text: p.details, warning: contactDetails(`${p.title}\n${p.details}`), by: by ?? 'Unknown', at: p.createdAt })),
      ...answered.map(({ p, question, by }) => ({ ...base, kind: 'answer' as const, id: p.id, title: `Answer to: ${question}`, facts: [], text: p.text, warning: contactDetails(p.text), by: by ?? 'Unknown', at: p.createdAt })),
      ...noticed.map(({ p, by }) => ({ ...base, kind: 'notice' as const, id: p.id, title: p.title, facts: [noticeKind(p.kind).label], text: p.details, warning: contactDetails(`${p.title}\n${p.details}`), by: by ?? 'Unknown', at: p.createdAt })),
      ...joined.map(({ p, by }) => {
        const v = { ...p, ...p.changes };
        const text = [v.about, v.skills && `Skills: ${v.skills}`, v.work && `Work: ${v.work}`, v.education && `Education: ${v.education}`].filter(Boolean).join('\n\n');
        const photo = p.changes?.photo ? `/api/network/photo/${p.id}?pending=1&v=${p.updatedAt.getTime()}` : p.photo && `/api/network/photo/${p.id}`;
        return { ...base, kind: 'profile' as const, id: p.id, title: `${v.displayName}, ${v.jobTitle}`, facts: facts(p.status === 'approved' && 'Changes to an approved profile', membership(p.userId, p.whatsapp), p.industry, p.area, p.experience, p.whatsapp && `WhatsApp ${p.whatsapp}`, p.lookingForWork && 'Looking for work', p.hiring && 'Hiring'), text: text || '(no details)', photos: photo ? [photo] : [], warning: domainWarning(`${v.displayName}\n${v.jobTitle}\n${text}`), by, at: p.updatedAt };
      }),
      ...reported.map(({ p, name, job, by }) => ({ ...base, kind: 'report' as const, id: p.id, title: `Report about ${name}, ${job}`, facts: [], text: p.reason, by: by ?? 'Unknown', at: p.createdAt })),
      ...written.map(({ p, about, by }) => ({ ...base, kind: 'post' as const, id: p.id, title: p.kind === 'help' ? 'Help request' : p.kind === 'reply' ? 'Answer on the help board' : `Recommendation for ${about ?? 'a member'}`, facts: [], text: p.text, warning: domainWarning(p.text), by: by ?? 'Unknown', at: p.createdAt })),
      ...q.map(({ p, business, by }) => ({ ...base, kind: 'question' as const, id: p.id, title: p.question, facts: facts(`Asked to ${business}`), text: `Answer: ${p.answerText}`, by: by ?? 'Unknown', at: p.answeredAt ?? p.createdAt })),
      ...r.map(({ p, business, by }) => ({ ...base, kind: 'review' as const, id: p.id, title: `${p.rating} of 5 stars for ${business}`, facts: [], text: p.reviewText ?? '(no text)', warning: p.moderationStatus === 'flagged' ? 'The automatic check marked this review. Check it carefully.' : null, by: by ?? 'Unknown', at: p.createdAt })),
    ];
    all.push(...requests.map(({ p, m, by, email }) => ({
      ...base,
      kind: 'membership' as const,
      id: p.id,
      title: p.kind === 'link' ? `Link ${formatMemberNo(m.memberNo)} to a website account` : `Change details of ${formatMemberNo(m.memberNo)}`,
      facts: [m.fullName, `WhatsApp ${m.whatsappNumber}`, ...(email ? [`Account email ${email}`] : [])],
      text: p.kind === 'link' ? `The account "${by ?? 'Unknown'}" says it is this member.` : Object.entries(p.changes ?? {}).map(([k, v]) => `${CHANGE[k] ?? k}: ${m[k as keyof typeof m] ?? 'nothing'} → ${v}`).join('\n'),
      warning: 'Approve only after checking with the member on the WhatsApp number shown.',
      by: by ?? 'Someone not signed in',
      at: p.createdAt,
    })));
    return all.sort((a, b) => a.at.getTime() - b.at.getTime());
  }),

  /** Acts only on a post that is still waiting, so two admins cannot undo each other. The person who posted is told. */
  decide: adminProcedure
    .input(z.object({ kind: z.enum(KINDS), id: z.string().uuid(), approve: z.boolean(), note: z.string().trim().max(400).optional(), /** When the post was last changed, as the admin saw it. */ seen: z.date().optional() }))
    .mutation(async ({ ctx, input: { kind, id, approve, note, seen } }) => {
      const { db } = ctx;
      const now = new Date();
      let done: { owner: string | null; title: string } | undefined;
      if (kind === 'membership') {
        done = await db.transaction(async (tx) => {
          const [req] = await tx.delete(memberRequests).where(eq(memberRequests.id, id)).returning();
          if (!req) return undefined;
          if (approve && req.kind === 'edit') {
            const [before] = await tx.select({ status: admGroupRegistrations.status }).from(admGroupRegistrations).where(eq(admGroupRegistrations.id, req.registrationId));
            await editMember(tx as unknown as typeof db, req.registrationId, req.changes ?? {}, ctx.userId);
            // A corrected rejected registration goes back to the waiting list, to be approved there.
            if (before?.status === 'rejected') await tx.update(admGroupRegistrations).set({ status: 'pending' }).where(eq(admGroupRegistrations.id, req.registrationId));
          }
          if (approve && req.kind === 'link' && req.userId) {
            const [other] = await tx.select({ id: admGroupRegistrations.id }).from(admGroupRegistrations).where(eq(admGroupRegistrations.userId, req.userId));
            const linked = other ? [] : await tx.update(admGroupRegistrations).set({ userId: req.userId }).where(and(eq(admGroupRegistrations.id, req.registrationId), sql`${admGroupRegistrations.userId} is null`)).returning({ id: admGroupRegistrations.id });
            if (!linked.length) throw new TRPCError({ code: 'CONFLICT', message: 'This account or membership is already linked. Reject this request.' });
          }
          return { owner: req.userId, title: req.kind === 'link' ? 'your membership link' : 'your changes' };
        });
      } else if (kind === 'job') {
        [done] = await db.update(jobs).set({ status: approve ? 'published' : 'closed', updatedAt: now }).where(and(eq(jobs.id, id), waiting.job())).returning({ owner: jobs.posterId, title: jobs.title });
        if (done && approve) void indexJob(id);
      } else if (kind === 'listing') {
        [done] = await db.update(classifieds).set({ ...(approve ? { needsReview: false } : { status: 'expired' as const }), updatedAt: now }).where(and(eq(classifieds.id, id), waiting.listing())).returning({ owner: classifieds.posterId, title: classifieds.title });
        if (done) await Promise.all([invalidateCachePattern('classifieds:search:*'), invalidateCachePattern('classifieds:trending:*')]);
      } else if (kind === 'event') {
        [done] = await db.update(events).set({ status: approve ? 'published' : 'cancelled', updatedAt: now }).where(and(eq(events.id, id), eq(events.status, 'draft'))).returning({ owner: events.organizerId, title: events.title });
      } else if (kind === 'organisation') {
        done = await db.transaction(async (tx) => {
          const [org] = await tx.select().from(organisations).where(and(eq(organisations.id, id), waiting.organisation())).for('update');
          // Changed after the admin opened the list: they must read the new text first.
          if (!org || seen?.getTime() !== org.updatedAt.getTime()) return undefined;
          const status = org.changes || approve ? 'approved' : 'rejected';
          await tx.update(organisations).set({ ...(approve ? org.changes : null), status, changes: null, note: approve ? null : note || null, updatedAt: now }).where(eq(organisations.id, id));
          return { owner: org.ownerId, title: org.changes ? `new details for ${org.name}` : org.name };
        });
      } else if (kind === 'ask') {
        [done] = await db.update(communityQuestions).set({ status: approve ? 'approved' : 'rejected', note: approve ? null : note || null }).where(and(eq(communityQuestions.id, id), waiting.ask())).returning({ owner: communityQuestions.ownerId, title: communityQuestions.title });
      } else if (kind === 'answer') {
        const [a] = await db.update(communityAnswers).set({ status: approve ? 'approved' : 'rejected', note: approve ? null : note || null }).where(and(eq(communityAnswers.id, id), waiting.answer())).returning({ owner: communityAnswers.ownerId, questionId: communityAnswers.questionId });
        if (a) {
          const [q] = await db.select({ title: communityQuestions.title, slug: communityQuestions.slug, status: communityQuestions.status, asker: members.id, askerId: communityQuestions.ownerId }).from(communityQuestions).leftJoin(members, eq(members.userId, communityQuestions.ownerId)).where(eq(communityQuestions.id, a.questionId)).limit(1);
          done = { owner: a.owner, title: `your answer to "${q?.title ?? 'a question'}"` };
          // The person who asked wants to know too.
          if (approve && q?.asker && q.status === 'approved' && q.askerId !== a.owner) {
            await sendNotification(db, { memberId: q.asker, type: 'message', title: `New answer: ${q.title}`.slice(0, 200), content: null, link: `/ask/${q.slug}` }).catch((err) => console.error('Answer notice failed:', err instanceof Error ? err.message : 'unknown error'));
          }
        }
      } else if (kind === 'notice') {
        [done] = await db.update(communityNotices).set({ status: approve ? 'approved' : 'rejected', note: approve ? null : note || null }).where(and(eq(communityNotices.id, id), waiting.notice())).returning({ owner: communityNotices.ownerId, title: communityNotices.title });
      } else if (kind === 'profile') {
        // Edited after the admin opened the list: they must read the new text first.
        const [cur] = await db.select().from(networkProfiles).where(and(eq(networkProfiles.id, id), waiting.profile())).limit(1);
        if (cur && seen?.getTime() === cur.updatedAt.getTime()) {
          const edit = cur.status === 'approved';
          const set = edit
            ? approve ? { ...cur.changes, changes: null, note: null, approvedAt: now } : { changes: null, note: note || null }
            : { status: approve ? 'approved' : 'rejected', approvedAt: approve ? now : null, note: approve ? null : note || null };
          const [row] = await db.update(networkProfiles).set(set).where(and(eq(networkProfiles.id, id), waiting.profile())).returning({ owner: networkProfiles.userId });
          if (row) done = { owner: row.owner, title: edit ? 'your profile changes' : 'your professional profile' };
          // The photo that is no longer used.
          if (row && edit && cur.changes?.photo) await deletePrivateFile(approve ? cur.photo : cur.changes.photo);
        }
      } else if (kind === 'report') {
        // Approve takes the profile out; reject keeps it. Either way the report is closed, and nobody is messaged.
        const [rep] = await db.delete(networkReports).where(eq(networkReports.id, id)).returning({ profileId: networkReports.profileId });
        if (rep && approve) await db.update(networkProfiles).set({ status: 'rejected', approvedAt: null, note: 'Removed by our team.', changes: null, updatedAt: now }).where(eq(networkProfiles.id, rep.profileId));
        if (rep) done = { owner: null, title: 'report' };
      } else if (kind === 'post') {
        // Rewritten after the admin opened the list: a recommendation gets a new time, so the old text cannot be approved.
        const [cur] = await db.select({ at: networkPosts.createdAt }).from(networkPosts).where(and(eq(networkPosts.id, id), waiting.post())).limit(1);
        const [post] = !cur || seen?.getTime() !== cur.at.getTime() ? [] : await db.update(networkPosts).set({ status: approve ? 'approved' : 'rejected', note: approve ? null : note || null }).where(and(eq(networkPosts.id, id), waiting.post())).returning({ owner: networkPosts.userId, kind: networkPosts.kind, parentId: networkPosts.parentId, profileId: networkPosts.profileId });
        if (post) {
          done = { owner: post.owner, title: post.kind === 'help' ? 'your help request' : post.kind === 'reply' ? 'your answer' : 'your recommendation' };
          // The member it is for wants to know too.
          const [to] = !approve ? [] : post.parentId
            ? await db.select({ owner: networkPosts.userId }).from(networkPosts).where(eq(networkPosts.id, post.parentId))
            : post.profileId ? await db.select({ owner: networkProfiles.userId }).from(networkProfiles).where(eq(networkProfiles.id, post.profileId)) : [];
          const memberId = to && to.owner !== post.owner ? await noticeMemberId(db, to.owner) : null;
          if (memberId) await sendNotification(db, { memberId, type: 'message', title: post.parentId ? 'New answer to your help request' : 'You have a new recommendation', content: null, link: post.parentId ? '/network/help' : `/network/${post.profileId}` }).catch((err) => console.error('Post notice failed:', err instanceof Error ? err.message : 'unknown error'));
        }
      } else if (kind === 'jobReport') {
        // Approve takes the job off the board; reject keeps it. Either way the report is closed, and nobody is messaged.
        const [rep] = await db.delete(jobReports).where(eq(jobReports.id, id)).returning({ jobId: jobReports.jobId });
        if (rep && approve) {
          await db.update(jobs).set({ status: 'closed', updatedAt: now }).where(eq(jobs.id, rep.jobId));
          await db.delete(jobReports).where(eq(jobReports.jobId, rep.jobId));
          void deleteJobFromIndex(rep.jobId);
        }
        if (rep) done = { owner: null, title: 'report' };
      } else if (kind === 'question') {
        [done] = await db.update(businessQa).set({ status: approve ? 'approved' : 'rejected' }).where(and(eq(businessQa.id, id), waiting.question())).returning({ owner: businessQa.answeredByUserId, title: businessQa.question });
      } else {
        const [r] = await db.update(businessReviews).set({ moderationStatus: approve ? 'approved' : 'rejected', ...(note ? { moderationNotes: note } : {}), reviewedByAdminId: ctx.userId, reviewedAt: now }).where(and(eq(businessReviews.id, id), waiting.review())).returning({ owner: businessReviews.reviewerId });
        done = r && { owner: r.owner, title: 'your review' };
        if (r && approve) await notifyOwnerOfReview(db, id);
      }
      if (!done) throw new TRPCError({ code: 'CONFLICT', message: 'This post is not waiting any more. Another admin may have checked it.' });

      // Search engines hear about the newly public page right away.
      if (approve) void submitToIndexNow(publicPages(kind, id));

      const [member] = !done.owner ? [] : kind === 'profile' || kind === 'post' ? [{ id: await noticeMemberId(db, done.owner) }] : await db.select({ id: members.id }).from(members).where(eq(members.userId, done.owner)).limit(1);
      if (member?.id) {
        // The decision is saved already; a failed notice must not make it look unsaved.
        await sendNotification(db, { memberId: member.id, type: 'message', title: (approve ? `Approved, now on the website: ${done.title}` : `Not approved: ${done.title}`).slice(0, 200), content: approve ? null : note || 'Please contact us if you have a question.', link: kind === 'organisation' ? '/register-organisation' : kind === 'ask' || kind === 'answer' ? '/ask' : kind === 'notice' ? '/notices' : kind === 'profile' ? '/network/profile' : kind === 'post' ? '/network' : '/dashboard' }).catch((err) => console.error('Approval notice failed:', err instanceof Error ? err.message : 'unknown error'));
      }
      return { ok: true };
    }),
});
