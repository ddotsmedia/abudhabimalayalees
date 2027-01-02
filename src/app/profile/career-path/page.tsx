import { redirect } from 'next/navigation';

// Career suggestions needs a paid AI service that this free site does not have, so old links go to the profile.
export default function Page() {
  redirect('/profile');
}
