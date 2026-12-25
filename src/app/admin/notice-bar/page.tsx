import { NoticeBarForm } from '@/components/admin/notice-bar-form';

export const metadata = { title: 'Notice Bar | Abudhabi Malayalees' };

export default function AdminNoticeBarPage() {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <h1 className="font-heading text-2xl font-bold">Notice bar</h1>
      <p>One short, urgent message at the top of every page.</p>
      <NoticeBarForm />
    </div>
  );
}
