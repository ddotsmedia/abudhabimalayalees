import { SuggestionsList } from '@/components/admin/suggestions-list';

export const metadata = { title: 'Suggestions | Abudhabi Malayalees' };

export default function AdminSuggestionsPage() {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <h1 className="font-heading text-2xl font-bold">Suggestions</h1>
      <p>Sent by members. Only admins can see these.</p>
      <SuggestionsList />
    </div>
  );
}
