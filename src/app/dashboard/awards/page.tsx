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

type AwardRecord = {
  award_id: number;
  employee_id: number;
  award_type_id: number;
  award_type: string;
  award_date: string;
  notes: string | null;
  status: string | null;
  employee_name: string;
};

type Employee = {
  employee_id: number;
  full_name: string;
  employee_code: string;
  first_name?: string;
  last_name?: string;
  email?: string;
};

type AwardType = {
  type_id: number;
  name: string;
};

type ModalData = {
  employee_id: number | null;
  award_type_id: number | null;
  award_date: string;
  notes: string;
  status: string;
};

const EMPTY_MODAL: ModalData = {
  employee_id: null,
  award_type_id: null,
  award_date: "",
  notes: "",
  status: "Active",
};

function getEmployeeLabel(employee: Employee) {
  const fallbackName = [employee.first_name, employee.last_name].filter(Boolean).join(" ").trim();
  return employee.full_name || fallbackName || employee.email || `Employee #${employee.employee_id}`;
}

export default function AwardsPage() {
  const [records, setRecords] = useState<AwardRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [types, setTypes] = useState<AwardType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: ModalData; awardId?: number }>({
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
      const res = await fetch("/api/awards");
      if (res.ok) {
        setRecords(await res.json());
        setPage(1);
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to load awards" }));
        setError(errorData.message);
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    try {
      const res = await fetch("/api/employees");
      if (res.ok) {
        setEmployees(await res.json());
      }
    } catch (err) {
      console.error("Failed to load employees", err);
    }
  }, []);

  const loadTypes = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/types?category=award");
      if (res.ok) {
        setTypes(await res.json());
      }
    } catch (err) {
      console.error("Failed to load award types", err);
    }
  }, []);

  useEffect(() => {
    loadRecords();
    loadEmployees();
    loadTypes();
  }, [loadRecords, loadEmployees, loadTypes]);

  const openAdd = () => {
    setModal({ open: true, mode: "add", data: { ...EMPTY_MODAL } });
  };

  const openEdit = (record: AwardRecord) => {
    setModal({
      open: true,
      mode: "edit",
      data: {
        employee_id: record.employee_id,
        award_type_id: record.award_type_id,
        award_date: record.award_date,
        notes: record.notes ?? "",
        status: record.status ?? "Active",
      },
      awardId: record.award_id,
    });
  };

  const close = () => {
    setModal((p) => ({ ...p, open: false }));
  };

  const setField = (key: keyof ModalData, value: any) => {
    setModal((p) => ({ ...p, data: { ...p.data, [key]: value } }));
  };

  const save = async () => {
    if (!modal.data.employee_id || !modal.data.award_type_id || !modal.data.award_date) {
      setError("Employee, award type, and award date are required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const isEdit = modal.mode === "edit";
      const url = isEdit ? `/api/awards/${modal.awardId}` : "/api/awards";
      const method = isEdit ? "PATCH" : "POST";

      const payload = {
        employee_id: modal.data.employee_id,
        award_type_id: modal.data.award_type_id,
        award_date: modal.data.award_date,
        notes: modal.data.notes || null,
        status: modal.data.status,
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
        const errorData = await res.json().catch(() => ({ message: "Failed to save award" }));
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
      const res = await fetch(`/api/awards/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDeleteId(null);
        setSuccessMsg("Deleted successfully");
        setTimeout(() => setSuccessMsg(null), 3000);
        loadRecords();
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to delete award" }));
        setError(errorData.message);
      }
    } catch (err) {
      setError("Network error");
    }
  };

  const totalPages = Math.ceil(records.length / itemsPerPage);
  const paginatedRecords = records.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Awards" />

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

      <ComponentCard title="Awards">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Button size="sm" onClick={openAdd}>
              + Add Award
            </Button>
          </div>

          {loading ? (
            <div className="py-8 text-center text-gray-500">Loading...</div>
          ) : paginatedRecords.length === 0 ? (
            <div className="py-8 text-center text-gray-500">No awards found</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                    <TableRow>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Employee</TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Type</TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Date</TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Status</TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 text-right">Actions</TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                    {paginatedRecords.map((record) => (
                      <TableRow key={record.award_id}>
                        <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">
                          {record.employee_name}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.award_type}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.award_date}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.status || "Active"}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEdit(record)}
                              className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteId(record.award_id)}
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
                {modal.mode === "add" ? "Add Award" : "Edit Award"}
              </h3>
              <button onClick={close} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">X</button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
              <div>
                <Label>Employee <span className="text-error-500">*</span></Label>
                <Select
                  options={[
                    { label: "Select Employee", value: "" },
                    ...employees.map((e) => ({ label: `${getEmployeeLabel(e)} (${e.employee_code})`, value: e.employee_id.toString() })),
                  ]}
                  value={modal.data.employee_id?.toString() ?? ""}
                  onChange={(val) => setField("employee_id", val ? parseInt(val) : null)}
                />
              </div>

              <div>
                <Label>Award Type <span className="text-error-500">*</span></Label>
                <Select
                  options={[
                    { label: "Select Type", value: "" },
                    ...types.map((t) => ({ label: t.name, value: t.type_id.toString() })),
                  ]}
                  value={modal.data.award_type_id?.toString() ?? ""}
                  onChange={(val) => setField("award_type_id", val ? parseInt(val) : null)}
                />
              </div>

              <div>
                <Label>Award Date <span className="text-error-500">*</span></Label>
                <Input type="date" value={modal.data.award_date} onChange={(e) => setField("award_date", e.target.value)} />
              </div>

              <div>
                <Label>Status</Label>
                <Select
                  options={[{ label: "Active", value: "Active" }, { label: "Inactive", value: "Inactive" }]}
                  value={modal.data.status}
                  onChange={(val) => setField("status", val)}
                />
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
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete this award?</h3>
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
