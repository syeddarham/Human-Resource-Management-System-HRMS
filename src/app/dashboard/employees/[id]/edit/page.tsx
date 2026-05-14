"use client";
import { use } from "react";
import EmployeeForm from "@/components/employees/EmployeeForm";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Edit Employee" />
      <EmployeeForm mode="edit" employeeId={id} />
    </div>
  );
}
