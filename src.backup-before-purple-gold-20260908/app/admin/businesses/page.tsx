import BusinessApprovalsPanel from "@/components/admin/business-approvals";

export const metadata = {
  title: "Business Registrations",
  description: "Manage and approve business registrations",
};

export default function BusinessesAdminPage() {
  // TODO: Add Clerk auth check
  // const { userId } = await auth();
  // if (!userId) {
  //   redirect("/sign-in");
  // }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <BusinessApprovalsPanel />
      </div>
    </div>
  );
}
