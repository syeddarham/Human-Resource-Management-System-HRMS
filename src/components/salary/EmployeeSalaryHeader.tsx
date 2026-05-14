"use client";
import React, { useState } from "react";
import Image from "next/image";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";

interface EmployeeHeaderProps {
  employee: any;
  onUpdateSalary: (newSalary: number) => Promise<void>;
}

const EmployeeSalaryHeader: React.FC<EmployeeHeaderProps> = ({ employee, onUpdateSalary }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [salary, setSalary] = useState(employee.basic_salary || 0);

  const handleSave = async () => {
    await onUpdateSalary(salary);
    setIsEditing(false);
  };

  const initials = `${(employee.first_name ?? "?")[0]}${(employee.last_name ?? "")[0] ?? ""}`.toUpperCase();

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 flex flex-wrap items-center justify-between gap-6 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-gray-100 dark:border-gray-700 bg-brand-500 flex items-center justify-center text-white font-bold text-xl">
          {employee.profile_image ? (
            <img src={employee.profile_image} alt={employee.first_name} className="object-cover w-full h-full" />
          ) : (
            initials
          )}
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {employee.first_name} {employee.last_name}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">{employee.employee_code}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-8">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Basic Salary</p>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={salary}
                  onChange={(e) => setSalary(Number(e.target.value))}
                  className="w-32 h-8"
                />
                <button onClick={handleSave} className="text-brand-500 hover:text-brand-600">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
                </button>
                <button onClick={() => setIsEditing(false)} className="text-red-500 hover:text-red-600">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-brand-600 dark:text-brand-400">
                  ${Number(employee.basic_salary || 0).toLocaleString()}
                </span>
                <button onClick={() => setIsEditing(true)} className="text-gray-400 hover:text-brand-500 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Branch</p>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{employee.location_name || "—"}</p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Department</p>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{employee.department_name || "—"}</p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Designation</p>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{employee.designation_name || "—"}</p>
        </div>
      </div>
    </div>
  );
};

export default EmployeeSalaryHeader;
