"use client";
import { useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function WorkingDaysPage() {
  const [selected, setSelected] = useState<string[]>(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    fetch("/api/admin/working-days")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data.days)) setSelected(data.days); });
  }, []);

  const toggle = (day: string) => {
    setSelected((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/working-days", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days: ALL_DAYS.filter((d) => selected.includes(d)) }),
    });
    const data = await res.json();
    setSaving(false);
    setMsg({ text: data.message, type: res.ok ? "success" : "error" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageBreadcrumb pageTitle="Working Days" />
        <Button size="sm" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {msg && (
        <div className={`rounded-lg px-4 py-3 text-sm border ${
          msg.type === "success"
            ? "bg-success-50 border-success-200 text-success-700 dark:bg-success-500/10 dark:border-success-500/30 dark:text-success-400"
            : "bg-error-50 border-error-200 text-error-700 dark:bg-error-500/10 dark:border-error-500/30 dark:text-error-400"
        }`}>
          {msg.text}
        </div>
      )}

      <ComponentCard title="Select Working Days">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Select the days of the week that are considered working days for your organization.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {ALL_DAYS.map((day) => {
            const isSelected = selected.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggle(day)}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-150 text-left
                  ${isSelected
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
              >
                {/* Custom checkbox */}
                <div className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all duration-150 ${
                  isSelected ? "bg-brand-500 border-brand-500" : "border-gray-300 dark:border-gray-600"
                }`}>
                  {isSelected && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className={`text-sm font-medium ${
                  isSelected
                    ? "text-brand-600 dark:text-brand-400"
                    : "text-gray-700 dark:text-gray-300"
                }`}>
                  {day}
                </span>
              </button>
            );
          })}
        </div>

        {/* Summary */}
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            <span className="font-medium text-gray-800 dark:text-white">{selected.length}</span> working day{selected.length !== 1 ? "s" : ""} selected:&nbsp;
            <span className="text-brand-600 dark:text-brand-400">
              {selected.length > 0 ? ALL_DAYS.filter((d) => selected.includes(d)).join(", ") : "None"}
            </span>
          </p>
        </div>
      </ComponentCard>
    </div>
  );
}
