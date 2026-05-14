import AddCompanyForm from "@/components/super-admin/AddCompanyForm";
import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

export default function AddCompanyPage() {
  return (
    <div className="p-6">
      <PageBreadcrumb pageTitle="Add New Company" />
      <ComponentCard
        title="Register Company & Admin"
        desc="Create a new tenant workspace and their primary administrator account."
      >
        <div className="flex justify-center max-w-2xl mx-auto">
          <AddCompanyForm />
        </div>
      </ComponentCard>
    </div>
  );
}
