"use client";
import React, { useState, useEffect, useCallback } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import EmployeeSalaryHeader from "@/components/salary/EmployeeSalaryHeader";
import AllowanceCard from "@/components/salary/AllowanceCard";
import DeductionCard from "@/components/salary/DeductionCard";
import LoanCard from "@/components/salary/LoanCard";
import OvertimeCard from "@/components/salary/OvertimeCard";
import Input from "@/components/form/input/InputField";

export default function SetSalaryPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchEmployees = useCallback(async (q = "") => {
    setLoading(true);
    const res = await fetch(`/api/employees?search=${encodeURIComponent(q)}`);
    const data = await res.json();
    setEmployees(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleUpdateSalary = async (newSalary: number) => {
    if (!selectedEmployee) return;
    const res = await fetch(`/api/employees/${selectedEmployee.employee_id}/salary`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ basic_salary: newSalary }),
    });
    if (res.ok) {
      setSelectedEmployee({ ...selectedEmployee, basic_salary: newSalary });
    }
  };

  if (selectedEmployee) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelectedEmployee(null)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-500 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Employee List
          </button>
        </div>
        
        <PageBreadcrumb pageTitle="Set Salary" />

        <EmployeeSalaryHeader
          employee={selectedEmployee}
          onUpdateSalary={handleUpdateSalary}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AllowanceCard employeeId={selectedEmployee.employee_id} companyId={selectedEmployee.company_id} />
          <DeductionCard employeeId={selectedEmployee.employee_id} companyId={selectedEmployee.company_id} />
          <LoanCard employeeId={selectedEmployee.employee_id} companyId={selectedEmployee.company_id} />
          <OvertimeCard employeeId={selectedEmployee.employee_id} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Set Salary" />

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4">
        <div className="max-w-md">
          <Input
            placeholder="Search employee by name, code, or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchEmployees(e.target.value);
            }}
          />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800">
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Code</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Department</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {employees.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-gray-400">No employees found.</td></tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.employee_id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-500 flex items-center justify-center text-white font-bold text-xs overflow-hidden">
                          {emp.profile_image ? (
                            <img src={emp.profile_image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            `${emp.first_name[0]}${emp.last_name[0]}`
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-white">{emp.first_name} {emp.last_name}</p>
                          <p className="text-xs text-gray-400">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{emp.employee_code}</td>
                    <td className="px-6 py-4 text-gray-500">{emp.department_name || "—"}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedEmployee(emp)}
                        className="px-4 py-2 bg-brand-50 text-brand-600 rounded-lg text-xs font-bold hover:bg-brand-500 hover:text-white transition-all"
                      >
                        Set Salary
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
