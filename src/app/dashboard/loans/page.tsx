"use client";
import { useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import TextArea from "@/components/form/input/TextArea";
import Select from "@/components/form/Select";
import { toast } from "react-hot-toast";

type Loan = {
  loan_id: number;
  title: string;
  loan_type: string;
  amount: number;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
};

export default function MyLoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loanTypes, setLoanTypes] = useState<{ label: string; value: string }[]>([]);
  
  const [formData, setFormData] = useState({
    title: "",
    loan_type: "",
    amount: "",
    start_date: "",
    end_date: "",
    reason: ""
  });

  useEffect(() => {
    fetchLoans();
    fetchLoanTypes();
  }, []);

  const fetchLoans = async () => {
    try {
      const res = await fetch("/api/salary/loans");
      if (res.ok) {
        const data = await res.json();
        setLoans(data);
      }
    } catch (err) {
      console.error("Failed to fetch loans:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLoanTypes = async () => {
    try {
      const res = await fetch("/api/admin/types?category=loan");
      if (res.ok) {
        const data = await res.json();
        setLoanTypes(data.map((t: any) => ({ label: t.name, value: t.name })));
      }
    } catch (err) {
      console.error("Failed to fetch loan types:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/salary/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        toast.success("Loan request submitted successfully");
        setIsModalOpen(false);
        fetchLoans();
      } else {
        toast.error("Failed to submit loan request");
      }
    } catch (err) {
      toast.error("Network error");
    }
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="My Loans" />

      <div className="flex justify-end">
        <Button onClick={() => setIsModalOpen(true)}>Request Loan</Button>
      </div>

      <ComponentCard title="Loan Requests">
        {loading ? (
          <div className="py-8 text-center text-gray-500 font-medium">Loading...</div>
        ) : loans.length === 0 ? (
          <div className="py-8 text-center text-gray-500 font-medium">No loan requests found</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Title</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Type</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Amount</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Status</TableCell>
                  <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Dates</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {loans.map((loan) => (
                  <TableRow key={loan.loan_id}>
                    <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">{loan.title}</TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{loan.loan_type}</TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-800 dark:text-white font-semibold">PKR {Number(loan.amount).toLocaleString()}</TableCell>
                    <TableCell className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        loan.status === 'Approved' ? 'bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400' :
                        loan.status === 'Rejected' ? 'bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400' :
                        'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                      }`}>
                        {loan.status || 'Pending'}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">
                      {loan.start_date ? new Date(loan.start_date).toLocaleDateString() : "—"} to {loan.end_date ? new Date(loan.end_date).toLocaleDateString() : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ComponentCard>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Request New Loan</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Loan Title*</Label>
              <Input value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="e.g. Personal Loan" />
            </div>
            <div>
              <Label>Loan Type*</Label>
              <Select options={loanTypes} value={formData.loan_type} onChange={(v) => setFormData({...formData, loan_type: v})} placeholder="Select loan type" />
            </div>
            <div>
              <Label>Amount (PKR)*</Label>
              <Input type="number" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} placeholder="Enter amount" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Date</Label>
                <Input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} />
              </div>
              <div>
                <Label>End Date</Label>
                <Input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} />
              </div>
            </div>
            <div>
              <Label>Reason</Label>
              <TextArea value={formData.reason} onChange={(v) => setFormData({...formData, reason: v})} placeholder="Briefly explain why you need the loan" />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="submit">Submit Request</Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
