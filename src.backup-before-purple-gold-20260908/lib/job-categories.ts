// Advanced Professional Registration Form — Step 6's literal job-
// category checklist. A fixed constant, not a DB enum/taxonomy table —
// same "small, closed checklist" reasoning as business-amenities.ts's
// own AMENITY_VALUES.
export const JOB_CATEGORY_VALUES = ['tech', 'finance', 'marketing', 'sales', 'design', 'hr', 'operations', 'other'] as const;
export type JobCategory = (typeof JOB_CATEGORY_VALUES)[number];

export const JOB_CATEGORY_LABELS: Record<JobCategory, string> = {
  tech: 'Tech',
  finance: 'Finance',
  marketing: 'Marketing',
  sales: 'Sales',
  design: 'Design',
  hr: 'HR',
  operations: 'Operations',
  other: 'Other',
};

// Step 6's "Work arrangements" checklist — same fixed-constant modeling
// as JOB_CATEGORY_VALUES above.
export const WORK_ARRANGEMENT_VALUES = ['onsite', 'hybrid', 'remote'] as const;
export type WorkArrangement = (typeof WORK_ARRANGEMENT_VALUES)[number];

export const WORK_ARRANGEMENT_LABELS: Record<WorkArrangement, string> = {
  onsite: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Fully remote',
};
