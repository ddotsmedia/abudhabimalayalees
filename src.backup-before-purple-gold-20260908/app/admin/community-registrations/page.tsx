import CommunityApprovalsPanel from "@/components/admin/community-approvals";

export const metadata = {
  title: "Community Registrations",
  description: "Manage community member registrations",
};

export default function CommunityRegistrationsPage() {
  // TODO: Add Clerk auth check
  // const { userId } = await auth();
  // if (!userId) {
  //   redirect("/sign-in");
  // }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <CommunityApprovalsPanel />
      </div>
    </div>
  );
}
