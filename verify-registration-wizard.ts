import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { createCallerFactory } from '@/server/trpc/trpc';
import { appRouter } from '@/server/trpc/root';
import { db } from '@/server/db';
import { user, members, memberSkills, careerTimeline, userComplianceStatus } from '@/server/db/schema';

const createCaller = createCallerFactory(appRouter);
let passed = 0;
let failed = 0;

function check(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  OK  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name}`);
  }
}

async function main() {
  const testUserId = randomUUID();
  const testEmail = `verify-wizard-${Date.now()}@example.com`;
  await db.insert(user).values({ id: testUserId, name: 'Verify Wizard', email: testEmail, emailVerified: true });

  const caller = createCaller({ db, session: { user: { id: testUserId, name: 'Verify Wizard' } } as never, userId: testUserId, headers: undefined, clientIp: 'test' });
  const anonCaller = createCaller({ db, session: null, userId: null, headers: undefined, clientIp: 'test' });

  try {
    // --- Step 1 equivalent: checkEmailAvailability + role save ---
    const takenCheck = await anonCaller.auth.checkEmailAvailability({ email: testEmail });
    check('checkEmailAvailability: existing email unavailable', takenCheck.available === false);
    const freeCheck = await anonCaller.auth.checkEmailAvailability({ email: `free-${Date.now()}@example.com` });
    check('checkEmailAvailability: fresh email available', freeCheck.available === true);

    const step1 = await caller.members.updateCompleteProfile({ professionalRole: 'job_seeker', careerLevel: 'mid', registrationStep: 2 });
    check('step1 save: professionalRole set', step1.professionalRole === 'job_seeker');
    check('step1 save: registrationStep = 2', step1.registrationStep === 2);

    // --- Step 3 equivalent: personal details. updateCompleteProfile's
    // pre-existing careerLevel/lookingFor/interestsAreas fields are
    // "omitted means clear" by contract (needed by /complete-profile's
    // own always-resend-full-state form) -- personal-details-step.tsx
    // itself resends the already-known careerLevel to avoid wiping it,
    // so this test call mirrors that same real client behavior rather
    // than testing a server-side guarantee that doesn't exist.
    const step3 = await caller.members.updateCompleteProfile({
      occupation: 'Full Stack Developer',
      phone: '+971501234567',
      uaeArea: 'Khalifa City',
      relocationPreference: 'open_to_relocate',
      professionalSummary: 'A summary that is long enough to look professional and pass the min length checks used elsewhere.',
      careerLevel: step1.careerLevel ?? undefined,
      registrationStep: 3,
    });
    check('step3 save: occupation set', step3.occupation === 'Full Stack Developer');
    check('step3 save: relocationPreference set', step3.relocationPreference === 'open_to_relocate');
    check('step3 save: professionalRole from step1 NOT wiped', step3.professionalRole === 'job_seeker');
    check('step3 save: careerLevel from step1 NOT wiped', step3.careerLevel === 'mid');
    check('step3 save: registrationStep = 3', step3.registrationStep === 3);

    // --- Step 4 equivalent: skills ---
    await caller.members.addSkill({ name: 'React', proficiencyLevel: 'expert' });
    await caller.members.addSkill({ name: 'Node.js', proficiencyLevel: 'intermediate' });
    const mySkills = await caller.members.getProfileSkills({ memberId: step1.id });
    check('addSkill x2 -> getProfileSkills returns 2', mySkills.length === 2);
    check('skill proficiency persisted', mySkills.some((s) => s.name === 'React' && s.proficiencyLevel === 'expert'));

    // --- Step 5 equivalent: experience via career_timeline ---
    const addedEntry = await caller.profile.addTimelineEntry({ type: 'job', title: 'Software Engineer', company: 'Acme Corp', startDate: '2022-01-01', isCurrent: true });
    const timelineAfterAdd = await caller.profile.getTimeline({ memberId: step1.id });
    check('addTimelineEntry -> getTimeline returns 1 job entry', timelineAfterAdd.filter((t) => t.type === 'job').length === 1);
    await caller.profile.deleteTimelineEntry({ id: addedEntry.id });
    const timelineAfterDelete = await caller.profile.getTimeline({ memberId: step1.id });
    check('deleteTimelineEntry removes it', timelineAfterDelete.length === 0);
    // re-add for the summary check in step 6
    await caller.profile.addTimelineEntry({ type: 'education', title: 'BSc Computer Science', company: 'University', startDate: '2016-01-01', endDate: '2020-01-01' });

    // --- Step 6 equivalent: preferences + visibility + compliance ---
    const step6 = await caller.members.updateCompleteProfile({
      employmentTypesInterested: ['full_time', 'contract'],
      jobCategoriesInterested: ['tech'],
      workArrangementsInterested: ['hybrid', 'remote'],
      salaryExpectationMin: 80000,
      salaryExpectationMax: 150000,
      salaryExpectationFlexible: false,
      noticePeriod: 'one_month',
      openToWork: true,
      registrationStep: 6,
    });
    check('step6 save: employmentTypesInterested persisted', JSON.stringify(step6.employmentTypesInterested) === JSON.stringify(['full_time', 'contract']));
    check('step6 save: salary range persisted', step6.salaryExpectationMin === 80000 && step6.salaryExpectationMax === 150000);
    check('step6 save: noticePeriod persisted', step6.noticePeriod === 'one_month');
    check('step6 save: registrationStep = 6 (wizard complete)', step6.registrationStep === 6);
    check('step6 save: earlier steps still intact (occupation)', step6.occupation === 'Full Stack Developer');
    check('step6 save: profileCompletenessScore computed > 0', step6.profileCompletenessScore > 0);

    let rejectedMinMax = false;
    try {
      await caller.members.updateCompleteProfile({ salaryExpectationMin: 200000, salaryExpectationMax: 100000 });
    } catch {
      rejectedMinMax = true;
    }
    check('salaryExpectationMin > Max is rejected', rejectedMinMax);

    const visibilityResult = await caller.members.updateVisibility({ profileVisibility: 'members_only' });
    check('updateVisibility persists', visibilityResult.profileVisibility === 'members_only');

    const complianceResult = await caller.profile.updateComplianceStatus({ hasAgreedToPrivacyPolicy: true, hasAgreedToDataProcessing: true });
    check('updateComplianceStatus persists both flags', complianceResult.hasAgreedToPrivacyPolicy && complianceResult.hasAgreedToDataProcessing);
    check('updateComplianceStatus sets agreedAt', complianceResult.agreedAt != null);

    // --- Resume upload path (AI extraction itself is gated on
    // ANTHROPIC_API_KEY, unset in this environment -- same disclosed gap
    // as every other AI feature; this verifies the graceful-degrade
    // contract: the file still uploads and the call doesn't throw). ---
    const fakeResumeBase64 = Buffer.from('not a real pdf, just bytes for the upload path').toString('base64');
    const resumeResult = await caller.auth.parseResume({ filename: 'resume.pdf', contentType: 'application/pdf', dataBase64: fakeResumeBase64 });
    check('parseResume: uploads file and returns a resumeUrl even when AI is unconfigured', !!resumeResult.resumeUrl);
    check('parseResume: gracefully returns null extraction when AI unconfigured', resumeResult.extracted === null);
    const [memberAfterResume] = await db.select({ resumeUrl: members.resumeUrl }).from(members).where(eq(members.id, step1.id)).limit(1);
    check('parseResume: resumeUrl persisted on member row', memberAfterResume?.resumeUrl === resumeResult.resumeUrl);

    // --- Anonymous caller cannot reach protected wizard mutations ---
    let anonRejected = false;
    try {
      await anonCaller.members.updateCompleteProfile({ registrationStep: 2 });
    } catch {
      anonRejected = true;
    }
    check('updateCompleteProfile rejects an unauthenticated caller', anonRejected);
  } finally {
    const [memberRow] = await db.select({ id: members.id }).from(members).where(eq(members.userId, testUserId)).limit(1);
    if (memberRow) {
      await db.delete(memberSkills).where(eq(memberSkills.memberId, memberRow.id));
      await db.delete(careerTimeline).where(eq(careerTimeline.memberId, memberRow.id));
    }
    await db.delete(userComplianceStatus).where(eq(userComplianceStatus.userId, testUserId));
    await db.delete(members).where(eq(members.userId, testUserId));
    await db.delete(user).where(eq(user.id, testUserId));
  }

  console.log(`\n${passed}/${passed + failed} checks passed`);
  if (failed > 0) process.exit(1);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
