import { redirect } from 'next/navigation';

// The LinkedIn import needs a paid AI service that this free site does not have, so old links go to the profile.
export default function Page() {
  redirect('/profile');
}
