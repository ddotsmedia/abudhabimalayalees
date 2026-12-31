/** One optional answer about work, so that looking for a job and offering one are not mixed up. */
export const WORK_STATUS = [
  { key: 'working', label: 'Currently working', looking: false },
  { key: 'change', label: 'Working, but looking for a new job', looking: true },
  { key: 'looking', label: 'Searching for a job', looking: true },
  { key: 'business', label: 'Own business', looking: false },
  { key: 'freelance', label: 'Freelancer', looking: false },
  { key: 'student', label: 'Student', looking: false },
  { key: 'home', label: 'Housewife / homemaker', looking: false },
] as const;
export type WorkStatus = (typeof WORK_STATUS)[number]['key'] | '';
export const WORK_KEYS = WORK_STATUS.map((s) => s.key);
export const workStatus = (key: string) => WORK_STATUS.find((s) => s.key === key);
