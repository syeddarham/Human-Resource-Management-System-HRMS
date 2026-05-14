"use client";
import React, { useState, useEffect, useCallback } from "react";
import ComponentCard from "@/components/common/ComponentCard";
import { SalaryComponentModal } from "./SalaryComponentModal";

interface OvertimeCardProps {
  employeeId: number;
}

const OvertimeCard: React.FC<OvertimeCardProps> = ({ employeeId }) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; data?: any }>({ open: false });

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/salary/overtime?employee_id=${employeeId}`);
    if (res.ok) {
      const data = await res.json();
      setItems(data);
    }
    setLoading(false);
  }, [employeeId]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleSubmit = async (data: any) => {
    const url = data.overtime_id ? `/api/salary/overtime/${data.overtime_id}` : "/api/salary/overtime";
    const method = data.overtime_id ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, employee_id: employeeId }),
    });
    if (res.ok) fetchItems();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure?")) return;
    const res = await fetch(`/api/salary/overtime/${id}`, { method: "DELETE" });
    if (res.ok) fetchItems();
  };

  return (
    <ComponentCard
      title="Overtimes"
      className="relative"
      children={
        <div className="space-y-4">
          <button
            onClick={() => setModal({ open: true })}
            className="absolute right-6 top-5 w-8 h-8 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4"/></svg>
          </button>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  <th className="px-2 py-3">Title</th>
                  <th className="px-2 py-3">Days</th>
                  <th className="px-2 py-3">Hours</th>
                  <th className="px-2 py-3">Rate</th>
                  <th className="px-2 py-3">Status</th>
                  <th className="px-2 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {items.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-gray-400">No overtime records added.</td></tr>
                ) : items.map((item) => (
                  <tr key={item.overtime_id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-2 py-4 font-medium text-gray-700 dark:text-gray-300">{item.title}</td>
                    <td className="px-2 py-4 text-gray-500">{item.days || 0}</td>
                    <td className="px-2 py-4 text-gray-500">{item.hours || 0}</td>
                    <td className="px-2 py-4 font-semibold text-gray-800 dark:text-gray-200">${Number(item.rate).toLocaleString()}</td>
                    <td className="px-2 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${item.status === "Active" ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-500"}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-2 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setModal({ open: true, data: item })} className="text-gray-400 hover:text-brand-500">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                        </button>
                        <button onClick={() => handleDelete(item.overtime_id)} className="text-gray-400 hover:text-red-500">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <SalaryComponentModal
            type="overtime"
            isOpen={modal.open}
            onClose={() => setModal({ open: false })}
            data={modal.data}
            onSubmit={handleSubmit}
          />
        </div>
      }
    />
  );
};

export default OvertimeCard;
