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

type AttendanceRecord = {
  attendance_id: number;
  employee_id: number;
  employee_name: string;
  work_date: string;
  check_in: string | null;
  check_out: string | null;
  notes: string | null;
  status: string;
  source: string;
};

type Employee = {
  employee_id: number;
  full_name: string;
  employee_code: string;
  first_name?: string;
  last_name?: string;
  email?: string;
};

type ModalData = {
  employee_id: number | null;
  work_date: string;
  check_in: string;
  check_out: string;
  notes: string;
  status: string;
};

const EMPTY_MODAL: ModalData = {
  employee_id: null,
  work_date: new Date().toISOString().split("T")[0],
  check_in: "",
  check_out: "",
  notes: "",
  status: "Present",
};

const STATUS_OPTIONS = ["Present", "Absent", "Half Day", "Leave", "Holiday"];

function getEmployeeLabel(employee: Employee) {
  const fallbackName = [employee.first_name, employee.last_name].filter(Boolean).join(" ").trim();
  return employee.full_name || fallbackName || employee.email || `Employee #${employee.employee_id}`;
}

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [employeeFilter, setEmployeeFilter] = useState<number | null>(null);
  const [dateFilter, setDateFilter] = useState("");

  // Modal
  const [modal, setModal] = useState<{ open: boolean; mode: "add" | "edit"; data: ModalData; recordId?: number }>({
    open: false,
    mode: "add",
    data: { ...EMPTY_MODAL },
  });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // Pagination
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  // Load attendance records
  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (employeeFilter) params.append("employee_id", employeeFilter.toString());
      if (dateFilter) params.append("work_date", dateFilter);

      const res = await fetch(`/api/attendance?${params.toString()}`);
      if (res.ok) {
        setRecords(await res.json());
        setPage(1);
      } else {
        const errorData = await res.json().catch(() => ({ message: "Failed to load records" }));
        setError(errorData.message);
      }
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [employeeFilter, dateFilter]);

  // Load employees
  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const res = await fetch("/api/employees");
        if (res.ok) {
          setEmployees(await res.json());
        }
      } catch (err) {
        console.error("Failed to load employees:", err);
      }
    };
    loadEmployees();
  }, []);

  // Load records on filter change
  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const openAdd = () => {
    setModal({ open: true, mode: "add", data: { ...EMPTY_MODAL } });
  };

  const openEdit = (record: AttendanceRecord) => {
    setModal({
      open: true,
      mode: "edit",
      data: {
        employee_id: record.employee_id,
        work_date: record.work_date,
        check_in: record.check_in || "",
        check_out: record.check_out || "",
        notes: record.notes || "",
        status: record.status,
      },
      recordId: record.attendance_id,
    });
  };

  const close = () => {
    setModal((p) => ({ ...p, open: false }));
  };

  const setField = (key: keyof ModalData, value: any) => {
    setModal((p) => ({ ...p, data: { ...p.data, [key]: value } }));
  };

  const save = async () => {
    if (!modal.data.employee_id || !modal.data.work_date) {
      setError("Employee and date are required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const isEdit = modal.mode === "edit";
      const url = isEdit ? `/api/attendance/${modal.recordId}` : "/api/attendance";
      const method = isEdit ? "PATCH" : "POST";

      const payload = isEdit
        ? {
            check_in: modal.data.check_in || null,
            check_out: modal.data.check_out || null,
            notes: modal.data.notes || null,
            status: modal.data.status,
          }
        : modal.data;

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
      const res = await fetch(`/api/attendance/${id}`, { method: "DELETE" });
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

  // Pagination
  const totalPages = Math.ceil(records.length / itemsPerPage);
  const paginatedRecords = records.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Attendance Management" />

      {/* Success Message */}
      {successMsg && (
        <div className="px-4 py-3 rounded-lg bg-success-50 dark:bg-success-500/10 border border-success-200 dark:border-success-500/20 text-success-600 dark:text-success-400 text-sm font-medium">
           {successMsg}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="px-4 py-3 rounded-lg bg-error-50 dark:bg-error-500/10 border border-error-200 dark:border-error-500/20 text-error-600 dark:text-error-400 text-sm font-medium">
           {error}
        </div>
      )}

      {/* Filters */}
      <ComponentCard title="Filters">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Employee</Label>
            <Select
              options={[
                { label: "All Employees", value: "" },
                ...employees.map((e) => ({ label: `${getEmployeeLabel(e)} (${e.employee_code})`, value: e.employee_id.toString() })),
              ]}
              value={employeeFilter?.toString() ?? ""}
              onChange={(val) => setEmployeeFilter(val ? parseInt(val) : null)}
            />
          </div>
          <div>
            <Label>Date</Label>
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEmployeeFilter(null);
                setDateFilter("");
              }}
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </ComponentCard>

      {/* Records Table */}
      <ComponentCard title={`Attendance Records (${records.length})`}>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Button size="sm" onClick={openAdd}>
              + Add Attendance
            </Button>
          </div>

          {loading ? (
            <div className="py-8 text-center text-gray-500">Loading...</div>
          ) : paginatedRecords.length === 0 ? (
            <div className="py-8 text-center text-gray-500">No attendance records found</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                    <TableRow>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Employee
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Date
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Clock In
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Clock Out
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Status
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                        Notes
                      </TableCell>
                      <TableCell isHeader className="px-4 py-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 text-right">
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                    {paginatedRecords.map((record) => (
                      <TableRow key={record.attendance_id}>
                        <TableCell className="px-4 py-3 font-medium text-gray-800 dark:text-white">
                          {record.employee_name}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {new Date(record.work_date).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.check_in || "—"}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm">
                          {record.check_out || "—"}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              record.status === "Present"
                                ? "bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-400"
                                : record.status === "Absent"
                                  ? "bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-400"
                                  : "bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-400"
                            }`}
                          >
                            {record.status}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-gray-600 dark:text-gray-400 text-sm max-w-xs truncate">
                          {record.notes || "—"}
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
                              onClick={() => setDeleteId(record.attendance_id)}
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

              {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
            </>
          )}
        </div>
      </ComponentCard>

      {/* Add/Edit Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {modal.mode === "add" ? "Create Attendance" : "Edit Attendance"}
              </h3>
              <button onClick={close} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold transition-colors">
                X
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto no-scrollbar">
              <div>
                <Label>
                  Employee <span className="text-error-500">*</span>
                </Label>
                <Select
                  options={[
                    { label: "Select Employee", value: "" },
                    ...employees.map((e) => ({ label: `${getEmployeeLabel(e)} (${e.employee_code})`, value: e.employee_id.toString() })),
                  ]}
                  value={modal.data.employee_id?.toString() ?? ""}
                  onChange={(val) => setField("employee_id", val ? parseInt(val) : null)}
                  disabled={modal.mode === "edit"}
                />
              </div>

              <div>
                <Label>
                  Date <span className="text-error-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={modal.data.work_date}
                  onChange={(e) => setField("work_date", e.target.value)}
                  disabled={modal.mode === "edit"}
                />
              </div>

              <div>
                <Label>Clock In Time</Label>
                <Input type="time" value={modal.data.check_in} onChange={(e) => setField("check_in", e.target.value)} />
              </div>

              <div>
                <Label>Clock Out Time</Label>
                <Input type="time" value={modal.data.check_out} onChange={(e) => setField("check_out", e.target.value)} />
              </div>

              <div>
                <Label>Status</Label>
                <Select
                  options={STATUS_OPTIONS.map((s) => ({ label: s, value: s }))}
                  value={modal.data.status}
                  onChange={(val) => setField("status", val)}
                />
              </div>

              <div>
                <Label>Notes</Label>
                <TextArea value={modal.data.notes} onChange={(v) => setField("notes", v)} rows={3} placeholder="Enter notes..." />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
              <Button variant="outline" size="sm" onClick={close}>
                Cancel
              </Button>
              <Button size="sm" onClick={save} disabled={saving || !modal.data.employee_id || !modal.data.work_date}>
                {saving ? "Saving..." : modal.mode === "add" ? "Create" : "Update"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center">
            <div className="text-lg font-semibold mb-3">Delete</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Delete this record?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={() => remove(deleteId)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
