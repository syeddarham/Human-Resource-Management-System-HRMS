import ComponentCard from "@/components/common/ComponentCard";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import EmployeeTable from "@/components/employee/EmployeeTable";

export default function Page() {
  return (
    <div className="p-6">
      <PageBreadcrumb pageTitle="Employees" />
      <ComponentCard
        title="Employee Directory"
        desc="Track employee profiles, departments, and current status."
      >
        <EmployeeTable />
      </ComponentCard>
    </div>
  );
}
