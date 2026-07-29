import { create } from 'zustand';

// Advanced Professional Registration Form — first use of zustand in
// this app (not a prior dependency; added specifically for this
// wizard's step-navigation state). Deliberately narrow: this store only
// holds transient, not-yet-submitted UI state (which step is active, a
// resume's extracted-but-unconfirmed data, the last-saved timestamp for
// the "Saving..."/"Last saved" indicator). Anything a step has actually
// submitted lives in Postgres via the real members/memberSkills/
// careerTimeline mutations, not here — there is deliberately no second,
// client-side copy of committed profile data to keep in sync. Resuming
// an abandoned wizard on a later visit is driven by `members.
// registrationStep` (read from the server on mount), not by anything
// cached here or in localStorage.
export const TOTAL_STEPS = 6;

export type ResumeExtractedData = {
  name: string | null;
  email: string | null;
  phone: string | null;
  headline: string | null;
  summary: string | null;
  currentTitle: string | null;
  company: string | null;
  skills: string[];
  experienceYears: number | null;
  education: { school: string | null; degree: string | null; field: string | null }[];
};

type RegistrationWizardState = {
  currentStep: number;
  resumeExtracted: ResumeExtractedData | null;
  lastSavedAt: Date | null;
  setStep: (step: number) => void;
  goNext: () => void;
  goBack: () => void;
  setResumeExtracted: (data: ResumeExtractedData | null) => void;
  markSaved: () => void;
  reset: () => void;
};

export const useRegistrationWizardStore = create<RegistrationWizardState>((set) => ({
  currentStep: 1,
  resumeExtracted: null,
  lastSavedAt: null,
  setStep: (step) => set({ currentStep: Math.min(TOTAL_STEPS, Math.max(1, step)) }),
  goNext: () => set((s) => ({ currentStep: Math.min(TOTAL_STEPS, s.currentStep + 1) })),
  goBack: () => set((s) => ({ currentStep: Math.max(1, s.currentStep - 1) })),
  setResumeExtracted: (data) => set({ resumeExtracted: data }),
  markSaved: () => set({ lastSavedAt: new Date() }),
  reset: () => set({ currentStep: 1, resumeExtracted: null, lastSavedAt: null }),
}));
