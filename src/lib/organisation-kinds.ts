export const ORGANISATION_KINDS = ['Community association', 'Arts and culture', 'Sports club', 'Charity', 'Religious', 'Alumni', 'Professional', 'Women', 'Youth', 'Other'] as const;
export const EVENT_STATE = { draft: 'Waiting for our check', published: 'On the website', cancelled: 'Not approved', completed: 'Finished' } as Record<string, string>;
