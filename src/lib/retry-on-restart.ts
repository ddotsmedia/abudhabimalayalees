/**
 * For the registration forms: when the site does not answer at all (it is restarting for a few seconds, or the phone lost
 * signal), try again by itself. An answer from the site, good or bad, is never repeated.
 * Safe to repeat: registering twice with the same details returns the same record.
 */
export const RETRY_ON_RESTART = {
  retry: (count: number, error: { data?: unknown }) => !error.data && count < 5,
  retryDelay: 4000,
};
