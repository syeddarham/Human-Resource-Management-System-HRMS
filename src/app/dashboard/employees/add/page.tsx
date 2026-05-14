import EmployeeForm from "@/components/employees/EmployeeForm";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

export default function AddEmployeePage() {
  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Add Employee" />
      <EmployeeForm mode="add" />
    </div>
  );
}
