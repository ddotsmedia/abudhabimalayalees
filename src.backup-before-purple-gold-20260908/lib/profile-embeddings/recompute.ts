import { eq, inArray } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { members, memberSkills, skills, personalityProfiles, profileEmbeddings } from '@/server/db/schema';
import { buildProfileText } from './text-builder';
import { tokenize, buildCorpus, vectorize } from './tfidf';

// Profile Enhancement Phase 2.7 task 6 — recomputed on every profile
// save (updateOwnProfile/updateCompleteProfile/addSkill/removeSkill/
// submitQuiz), same "recompute on write, no cron" posture as
// seller-performance.ts (Classifieds Phase 8.2) and badges' own
// award-engine. TF-IDF's IDF term depends on the *entire* corpus, so a
// single member's save has to rebuild every member's vector together —
// there is no cheaper incremental update that keeps vectors comparable
// (see BLOCKERS.md). Fine at this community's real size: one pass of
// simple string ops over a few hundred rows, no external calls.
export async function recomputeAllProfileEmbeddings(db: typeof Db): Promise<void> {
  const allMembers = await db
    .select({
      id: members.id,
      name: members.name,
      occupation: members.occupation,
      company: members.company,
      bio: members.bio,
      professionalSummary: members.professionalSummary,
    })
    .from(members);

  if (allMembers.length === 0) return;

  const memberIds = allMembers.map((m) => m.id);

  const skillRows = await db
    .select({ memberId: memberSkills.memberId, name: skills.name })
    .from(memberSkills)
    .innerJoin(skills, eq(memberSkills.skillId, skills.id))
    .where(inArray(memberSkills.memberId, memberIds));
  const skillNamesByMember = new Map<string, string[]>();
  for (const row of skillRows) {
    if (!skillNamesByMember.has(row.memberId)) skillNamesByMember.set(row.memberId, []);
    skillNamesByMember.get(row.memberId)!.push(row.name);
  }

  const personalityRows = await db
    .select({ memberId: personalityProfiles.memberId, workStyle: personalityProfiles.workStyle, communicationStyle: personalityProfiles.communicationStyle })
    .from(personalityProfiles)
    .where(inArray(personalityProfiles.memberId, memberIds));
  const personalityByMember = new Map(personalityRows.map((r) => [r.memberId, { workStyle: r.workStyle, communicationStyle: r.communicationStyle }]));

  const documents = allMembers.map((member) =>
    tokenize(
      buildProfileText({
        name: member.name,
        occupation: member.occupation,
        company: member.company,
        skillNames: skillNamesByMember.get(member.id) ?? [],
        bio: member.bio,
        professionalSummary: member.professionalSummary,
        personality: personalityByMember.get(member.id) ?? null,
      }),
    ),
  );

  const corpus = buildCorpus(documents);

  const now = new Date();
  for (let i = 0; i < allMembers.length; i++) {
    const vector = vectorize(documents[i], corpus);
    await db
      .insert(profileEmbeddings)
      .values({ memberId: allMembers[i].id, embeddingVector: JSON.stringify(vector), embeddingSource: 'tfidf', updatedAt: now })
      .onConflictDoUpdate({
        target: profileEmbeddings.memberId,
        set: { embeddingVector: JSON.stringify(vector), embeddingSource: 'tfidf', updatedAt: now },
      });
  }
}
