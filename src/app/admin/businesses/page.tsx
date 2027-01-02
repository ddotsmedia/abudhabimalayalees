import BusinessApprovalsPanel from "@/components/admin/business-approvals";

export const metadata = {
  title: "Business Registrations",
  description: "Manage and approve business registrations",
};

export default function BusinessesAdminPage() {
  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <BusinessApprovalsPanel />
    </div>
  );
}
