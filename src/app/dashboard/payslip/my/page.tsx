"use client";
import { useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";

type Payslip = {
  payslip_id: number;
  period_title: string;
  basic_salary: number;
  generated_on: string;
  pay_date: string;
  start_date: string;
  end_date: string;
};

export default function MySalaryPage() {
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayslips();
  }, []);

  const fetchPayslips = async () => {
    try {
      const res = await fetch("/api/payslips");
      if (res.ok) {
        const data = await res.json();
        setPayslips(data);
      }
    } catch (err) {
      console.error("Failed to fetch payslips:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="My Salary History" />

      <ComponentCard title="Recent Payslips">
        {loading ? (
          <div className="py-8 text-center text-gray-500 font-medium">Loading...</div>
        ) : payslips.length === 0 ? (
          <div className="py-8 text-center text-gray-500 font-medium">No payslips generated yet</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Payroll Period</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Pay Date</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 text-right">Basic Salary</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 text-right">Actions</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {payslips.map((p) => (
                  <TableRow key={p.payslip_id}>
                    <TableCell className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-800 dark:text-white">{p.period_title}</p>
                        <p className="text-xs text-gray-500">{new Date(p.start_date).toLocaleDateString()} - {new Date(p.end_date).toLocaleDateString()}</p>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(p.pay_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-800 dark:text-white font-semibold text-right">
                      PKR {Number(p.basic_salary).toLocaleString()}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <button className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors">
                        Download PDF
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ComponentCard>
    </div>
  );
}
