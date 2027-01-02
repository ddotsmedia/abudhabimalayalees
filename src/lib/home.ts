// Home country, state and place are typed by the applicant: no list to pick from and nothing filled in for them.
export const HOME_MAX = { country: 30, state: 30, place: 56 } as const;

export type Home = { country: string; state: string; place: string };

/** What is kept in the one "home" column and shown to admins: "Place, State, Country". */
export const formatHome = ({ place, state, country }: Home) => `${place}, ${state}, ${country}`;

/** The place typed by the member, taken back out of the saved text. */
export function homePlace(saved: string, state: string, country: string) {
  const tail = `, ${state}, ${country}`;
  return saved.endsWith(tail) ? saved.slice(0, -tail.length) : saved;
}

// Spellings that count as India and Kerala. Used as whole-value, case-blind matches here and in the database.
export const INDIA = '^\\s*(india|indian|bharat|ഇന്ത്യ)\\s*\\.?\\s*$';
export const KERALA = '^\\s*(kerala|keralam|kerela|കേരളം?)\\s*\\.?\\s*$';

export const fromKerala = (country: string, state: string) => new RegExp(INDIA, 'i').test(country) && new RegExp(KERALA, 'i').test(state);
