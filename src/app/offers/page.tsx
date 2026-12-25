import { redirect } from 'next/navigation';

// Offers are for admins only now. Old links open the list of our support partners.
export default function OffersPage() {
  redirect('/partners');
}
