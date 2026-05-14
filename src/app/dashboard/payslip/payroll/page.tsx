"use client";
import { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import TextArea from "@/components/form/input/TextArea";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import Pagination from "@/components/tables/Pagination";

type PayrollPeriod = {
  period_id: number;
  title: string;
  frequency: string;
  start_date: string;
  end_date: string;
  pay_date: string;
  notes: string | null;
  status: string | null;
};

type ModalData = {
  title: string;
  frequency: string;
  start_date: string;
  end_date: string;
  pay_date: string;
  notes: string;
};

const FREQUENCY_OPTIONS = ["daily", "weekly", "monthly", "yearly"];

const EMPTY_MODAL: ModalData = {
  title: "",
  frequency: "monthly",
  start_date: "",
  end_date: "",
  pay_date: "",
  notes: "",
};

export default function PayrollPage() {
  const [records, setRecords] = useState<PayrollPeriod[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [runningId, setRunningId] = useState<number | null>(null);

  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: ModalData; periodId?: number }>({
    open: false,
    mode: "add",
    data: { ...EMPTY_MODAL },
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payroll");
      if (res.ok) {
        setRecords(await res.json());
        setPage(1);
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to load payroll" }));
        setError(errorData.message);
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const openAdd = () => {
    setModal({ open: true, mode: "add", data: { ...EMPTY_MODAL } });
  };

  const openEdit = (record: PayrollPeriod) => {
    setModal({
      open: true,
      mode: "edit",
      data: {
        title: record.title ?? "",
        frequency: record.frequency ?? "monthly",
        start_date: record.start_date ?? "",
        end_date: record.end_date ?? "",
        pay_date: record.pay_date ?? "",
        notes: record.notes ?? "",
      },
      periodId: record.period_id,
    });
  };

  const close = () => {
    setModal((p) => ({ ...p, open: false }));
  };

  const setField = (key: keyof ModalData, value: any) => {
    setModal((p) => ({ ...p, data: { ...p.data, [key]: value } }));
  };

  const save = async () => {
    if (!modal.data.title.trim() || !modal.data.frequency || !modal.data.start_date || !modal.data.end_date || !modal.data.pay_date) {
      setError("Title, frequency, start/end dates, and pay date are required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const isEdit = modal.mode === "edit";
      const url = isEdit ? `/api/payroll/${modal.periodId}` : "/api/payroll";
      const method = isEdit ? "PATCH" : "POST";

      const payload = {
        title: modal.data.title,
        frequency: modal.data.frequency,
        start_date: modal.data.start_date,
        end_date: modal.data.end_date,
        pay_date: modal.data.pay_date,
        notes: modal.data.notes || null,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSaving(false);
        close();
        setSuccessMsg(isEdit ? "Updated successfully" : "Created successfully");
        setTimeout(() => setSuccessMsg(null), 3000);
        loadRecords();
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to save" }));
        setError(errorData.message);
        setSaving(false);
      }
    } catch (err) {
      setError("Network error");
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    try {
      const res = await fetch(`/api/payroll/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDeleteId(null);
        setSuccessMsg("Deleted successfully");
        setTimeout(() => setSuccessMsg(null), 3000);
        loadRecords();
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to delete" }));
        setError(errorData.message);
      }
    } catch (err) {
      setError("Network error");
    }
  };

  const runPayroll = async (record: PayrollPeriod) => {
    const confirmed = window.confirm(`Run payroll for "${record.title}"?`);
    if (!confirmed) return;

    setRunningId(record.period_id);
    setError(null);

    try {
      const res = await fetch(`/api/payroll/${record.period_id}/run`, { method: "POST" });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const count = typeof data.created === "number" ? data.created : 0;
        setSuccessMsg(`Payroll processed. Payslips created: ${count}`);
        setTimeout(() => setSuccessMsg(null), 3000);
        loadRecords();
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to run payroll" }));
        setError(errorData.message);
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setRunningId(null);
    }
  };

  const totalPages = Math.ceil(records.length / itemsPerPage);
  const paginatedRecords = records.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Payroll" />

      {successMsg && (
        <div className="px-4 py-3 rounded-lg bg-success-50 dark:bg-success-500/10 border border-success-200 dark:border-success-500/20 text-success-600 dark:text-success-400 text-sm font-medium">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-lg bg-error-50 dark:bg-error-500/10 border border-error-200 dark:border-error-500/20 text-error-600 dark:text-error-400 text-sm font-medium">
          {error}
        </div>
      )}

      <ComponentCard title="Payroll Periods">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Button size="sm" onClick={openAdd}>
              + Create Payroll
            </Button>
          </div>

          {loading ? (
            <div className="py-8 text-center text-gray-500">Loading...</div>
          ) : paginatedRecords.length === 0 ? (
            <div className="py-8 text-center text-gray-500">No payroll periods found</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                    <TableRow>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Title
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Frequency
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Pay Period
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Pay Date
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Status
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 text-right">
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                    {paginatedRecords.map((record) => (
                      <TableRow key={record.period_id}>
                        <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">
                          {record.title}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm capitalize">
                          {record.frequency}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.start_date} to {record.end_date}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.pay_date}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            {record.status || "Draft"}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => runPayroll(record)}
                              disabled={runningId === record.period_id || (record.status ?? "").toLowerCase() === "processed"}
                              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                                runningId === record.period_id || (record.status ?? "").toLowerCase() === "processed"
                                  ? "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed"
                                  : "bg-success-50 text-success-600 hover:bg-success-100 dark:bg-success-500/10 dark:text-success-400 dark:hover:bg-success-500/20"
                              }`}
                            >
                              {runningId === record.period_id ? "Running..." : "Run"}
                            </button>
                            <button
                              onClick={() => openEdit(record)}
                              className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteId(record.period_id)}
                              className="text-xs px-3 py-1.5 rounded-lg bg-error-50 text-error-600 hover:bg-error-100 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20 font-medium transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
              )}
            </>
          )}
        </div>
      </ComponentCard>

      {modal.open && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {modal.mode === "add" ? "Create Payroll" : "Edit Payroll"}
              </h3>
              <button onClick={close} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">
                X
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
              <div>
                <Label>
                  Title <span className="text-error-500">*</span>
                </Label>
                <Input value={modal.data.title} onChange={(e) => setField("title", e.target.value)} placeholder="Enter payroll title" />
              </div>

              <div>
                <Label>
                  Payroll Frequency <span className="text-error-500">*</span>
                </Label>
                <Select
                  options={FREQUENCY_OPTIONS.map((freq) => ({ label: freq, value: freq }))}
                  value={modal.data.frequency}
                  onChange={(val) => setField("frequency", val)}
                />
              </div>

              <div>
                <Label>
                  Pay Period Start <span className="text-error-500">*</span>
                </Label>
                <Input type="date" value={modal.data.start_date} onChange={(e) => setField("start_date", e.target.value)} />
              </div>

              <div>
                <Label>
                  Pay Period End <span className="text-error-500">*</span>
                </Label>
                <Input type="date" value={modal.data.end_date} onChange={(e) => setField("end_date", e.target.value)} />
              </div>

              <div>
                <Label>
                  Pay Date <span className="text-error-500">*</span>
                </Label>
                <Input type="date" value={modal.data.pay_date} onChange={(e) => setField("pay_date", e.target.value)} />
              </div>

              <div>
                <Label>Notes</Label>
                <TextArea value={modal.data.notes} onChange={(v) => setField("notes", v)} rows={3} placeholder="Enter notes" />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
              <Button variant="outline" size="sm" onClick={close}>Cancel</Button>
              <Button size="sm" onClick={save} disabled={saving}>
                {saving ? "Saving..." : modal.mode === "add" ? "Create" : "Update"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center">
            <div className="text-lg font-semibold mb-3">Delete</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete this payroll?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button size="sm" onClick={() => remove(deleteId)}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
