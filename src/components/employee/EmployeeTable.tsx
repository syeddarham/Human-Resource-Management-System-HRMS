"use client";

import { useMemo, useState } from "react";
import Badge from "@/components/ui/badge/Badge";
import Pagination from "@/components/tables/Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type EmployeeStatus = "Active" | "On Leave" | "Probation" | "Inactive";

type Employee = {
  id: number;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  status: EmployeeStatus;
  hireDate: string;
};

const EMPLOYEES: Employee[] = [
  {
    id: 1,
    name: "Ayesha Khan",
    email: "ayesha.khan@hrms.local",
    department: "Human Resources",
    jobTitle: "HR Manager",
    status: "Active",
    hireDate: "2023-01-15",
  },
  {
    id: 2,
    name: "Usman Tariq",
    email: "usman.tariq@hrms.local",
    department: "Finance",
    jobTitle: "Payroll Officer",
    status: "Active",
    hireDate: "2022-09-02",
  },
  {
    id: 3,
    name: "Hina Akram",
    email: "hina.akram@hrms.local",
    department: "Recruitment",
    jobTitle: "Recruiter",
    status: "Active",
    hireDate: "2024-03-11",
  },
  {
    id: 4,
    name: "Ali Raza",
    email: "ali.raza@hrms.local",
    department: "Engineering",
    jobTitle: "Software Engineer",
    status: "Probation",
    hireDate: "2025-02-01",
  },
  {
    id: 5,
    name: "Sana Iqbal",
    email: "sana.iqbal@hrms.local",
    department: "Training",
    jobTitle: "Training Coordinator",
    status: "On Leave",
    hireDate: "2021-07-19",
  },
  {
    id: 6,
    name: "Bilal Shah",
    email: "bilal.shah@hrms.local",
    department: "Compliance",
    jobTitle: "Compliance Officer",
    status: "Active",
    hireDate: "2020-11-25",
  },
  {
    id: 7,
    name: "Zara Qureshi",
    email: "zara.qureshi@hrms.local",
    department: "Sales",
    jobTitle: "Account Executive",
    status: "Inactive",
    hireDate: "2019-05-14",
  },
  {
    id: 8,
    name: "Faizan Malik",
    email: "faizan.malik@hrms.local",
    department: "Operations",
    jobTitle: "Operations Lead",
    status: "Active",
    hireDate: "2022-02-07",
  },
  {
    id: 9,
    name: "Noor Siddiqui",
    email: "noor.siddiqui@hrms.local",
    department: "Marketing",
    jobTitle: "Brand Specialist",
    status: "Active",
    hireDate: "2023-08-30",
  },
  {
    id: 10,
    name: "Imran Abbasi",
    email: "imran.abbasi@hrms.local",
    department: "IT",
    jobTitle: "System Administrator",
    status: "Active",
    hireDate: "2018-12-09",
  },
];

const PAGE_SIZE = 6;

const statusColorMap: Record<EmployeeStatus, "success" | "warning" | "info" | "error"> = {
  Active: "success",
  "On Leave": "warning",
  Probation: "info",
  Inactive: "error",
};

export default function EmployeeTable() {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(EMPLOYEES.length / PAGE_SIZE));

  const pageEmployees = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return EMPLOYEES.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage]);

  const handlePageChange = (page: number) => {
    const nextPage = Math.min(Math.max(page, 1), totalPages);
    setCurrentPage(nextPage);
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="max-w-full overflow-x-auto">
          <div className="min-w-[980px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Employee
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Department
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Job Title
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Status
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Hire Date
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                  >
                    Email
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {pageEmployees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell className="px-5 py-4 text-start">
                      <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">
                        {employee.name}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {employee.department}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {employee.jobTitle}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-start">
                      <Badge color={statusColorMap[employee.status]} size="sm">
                        {employee.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {employee.hireDate}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {employee.email}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
      <div className="flex justify-end">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}
