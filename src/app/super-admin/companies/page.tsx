import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import CompanyTable from "@/components/super-admin/CompanyTable";
import LogoutButton from "@/components/super-admin/LogoutButton";

export default function CompaniesPage() {
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <PageBreadcrumb pageTitle="Companies" />
        <LogoutButton />
      </div>
      <ComponentCard
        title="Registered Companies"
        desc="Manage tenant companies and their subscription plans."
      >
        <CompanyTable />
      </ComponentCard>
    </div>
  );
}
