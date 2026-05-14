"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Badge from "@/components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import Button from "@/components/ui/button/Button";

type Company = {
  company_id: number;
  company_name: string;
  email: string;
  timezone: string;
  subscription_plan: string;
  created_at: string;
};

export default function CompanyTable() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();
  const [isImpersonating, setIsImpersonating] = useState<number | null>(null);

  const handleLogin = async (companyId: number) => {
    try {
      setIsImpersonating(companyId);
      const res = await fetch("/api/super-admin/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      if (res.ok) {
        router.push("/dashboard");
      } else {
        const error = await res.json();
        alert(error.message || "Failed to login to company");
      }
    } catch (error) {
      console.error("Impersonation failed:", error);
      alert("An error occurred while logging in.");
    } finally {
      setIsImpersonating(null);
    }
  };

  useEffect(() => {
    async function fetchCompanies() {
      try {
        setErrorMessage(null);
        const response = await fetch("/api/companies");
        if (response.ok) {
          const data = await response.json();
          setCompanies(data);
        } else {
          const errorData = await response.json().catch(() => ({ message: "Unable to load companies." }));
          setErrorMessage(errorData.message || "Unable to load companies.");
        }
      } catch (error) {
        console.error("Failed to fetch companies", error);
        setErrorMessage("Network error while loading companies.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchCompanies();
  }, []);

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div className="px-4 py-3 rounded-lg bg-error-50 dark:bg-error-500/10 border border-error-200 dark:border-error-500/20 text-error-600 dark:text-error-400 text-sm font-medium">
           {errorMessage}
        </div>
      )}
      <div className="flex justify-end mb-4">
        <Link href="/super-admin/companies/add">
          <Button size="sm">Add New Company</Button>
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="max-w-full overflow-x-auto">
          <div className="min-w-[980px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Company Name
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Admin Email
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Created At
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Action
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {isLoading ? (
                  <TableRow>
                    <TableCell className="px-5 py-4 text-center" colSpan={4}>Loading companies...</TableCell>
                  </TableRow>
                ) : companies.length === 0 ? (
                  <TableRow>
                    <TableCell className="px-5 py-4 text-center" colSpan={4}>No companies found.</TableCell>
                  </TableRow>
                ) : (
                  companies.map((company) => (
                    <TableRow key={company.company_id}>
                      <TableCell className="px-5 py-4 text-start">
                        <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">
                          {company.company_name}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {company.email || "N/A"}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                        {new Date(company.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleLogin(company.company_id)}
                          disabled={isImpersonating === company.company_id}
                        >
                          {isImpersonating === company.company_id ? "Logging in..." : "Login"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}