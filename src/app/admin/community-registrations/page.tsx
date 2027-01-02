import { redirect } from 'next/navigation';

// The old copy of the Group Members list. Bookmarks go to the real one.
export default function Page() {
  redirect('/admin/adm-group-registrations');
}
