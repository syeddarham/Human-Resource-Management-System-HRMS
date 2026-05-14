"use client";
import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import TextArea from "@/components/form/input/TextArea";

interface SalaryComponentModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "allowance" | "deduction" | "loan" | "overtime";
  data?: any;
  companyId?: number;
  onSubmit: (data: any) => Promise<void>;
}

export const SalaryComponentModal: React.FC<SalaryComponentModalProps> = ({
  isOpen,
  onClose,
  type,
  data,
  companyId,
  onSubmit,
}) => {
  const [formData, setFormData] = useState<any>(data || {});
  const [loading, setLoading] = useState(false);
  const [types, setTypes] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    setFormData(data || {});
  }, [data, isOpen]);

  useEffect(() => {
    if (isOpen && (type === "allowance" || type === "deduction" || type === "loan")) {
      const fetchTypes = async () => {
        let url = `/api/admin/types?category=${type}`;
        if (companyId) url += `&company_id=${companyId}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setTypes(data.map((t: any) => ({ value: t.name, label: t.name })));
        }
      };
      fetchTypes();
    }
  }, [type, isOpen, companyId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const renderForm = () => {
    switch (type) {
      case "allowance":
        return (
          <>
            <div>
              <Label>Allowance Type*</Label>
              <Select
                options={types}
                placeholder="Select allowance type"
                defaultValue={formData.allowance_type || ""}
                onChange={(val) => handleChange("allowance_type", val)}
              />
            </div>
            <div>
              <Label>Type*</Label>
              <Select
                options={[
                  { value: "Fixed", label: "Fixed" },
                  { value: "Percentage", label: "Percentage" },
                ]}
                defaultValue={formData.type || "Fixed"}
                onChange={(val) => handleChange("type", val)}
              />
            </div>
            <div>
              <Label>Amount*</Label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={formData.amount || ""}
                onChange={(e) => handleChange("amount", e.target.value)}
                required
              />
            </div>
          </>
        );
      case "deduction":
        return (
          <>
            <div>
              <Label>Deduction Type*</Label>
              <Select
                options={types}
                placeholder="Select deduction type"
                defaultValue={formData.deduction_type || ""}
                onChange={(val) => handleChange("deduction_type", val)}
              />
            </div>
            <div>
              <Label>Type*</Label>
              <Select
                options={[
                  { value: "Fixed", label: "Fixed" },
                  { value: "Percentage", label: "Percentage" },
                ]}
                defaultValue={formData.type || "Fixed"}
                onChange={(val) => handleChange("type", val)}
              />
            </div>
            <div>
              <Label>Amount*</Label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={formData.amount || ""}
                onChange={(e) => handleChange("amount", e.target.value)}
                required
              />
            </div>
          </>
        );
      case "loan":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Title*</Label>
                <Input
                  placeholder="Personal Loan, etc."
                  value={formData.title || ""}
                  onChange={(e) => handleChange("title", e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Loan Type*</Label>
                <Select
                  options={types}
                  placeholder="Select loan type"
                  defaultValue={formData.loan_type || ""}
                  onChange={(val) => handleChange("loan_type", val)}
                />
              </div>
              <div>
                <Label>Amount*</Label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={formData.amount || ""}
                  onChange={(e) => handleChange("amount", e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Start Date*</Label>
                <Input
                  type="date"
                  value={formData.start_date ? formData.start_date.split("T")[0] : ""}
                  onChange={(e) => handleChange("start_date", e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>End Date*</Label>
                <Input
                  type="date"
                  value={formData.end_date ? formData.end_date.split("T")[0] : ""}
                  onChange={(e) => handleChange("end_date", e.target.value)}
                  required
                />
              </div>
              <div className="col-span-2">
                <Label>Reason</Label>
                <TextArea
                  placeholder="Reason for loan"
                  value={formData.reason || ""}
                  onChange={(val) => handleChange("reason", val)}
                />
              </div>
            </div>
          </>
        );
      case "overtime":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Title*</Label>
                <Input
                  placeholder="Weekend Project Work, etc."
                  value={formData.title || ""}
                  onChange={(e) => handleChange("title", e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Total Days*</Label>
                <Input
                  type="number"
                  value={formData.days || ""}
                  onChange={(e) => handleChange("days", e.target.value)}
                />
              </div>
              <div>
                <Label>Hours*</Label>
                <Input
                  type="number"
                  value={formData.hours || ""}
                  onChange={(e) => handleChange("hours", e.target.value)}
                />
              </div>
              <div>
                <Label>Rate*</Label>
                <Input
                  type="number"
                  value={formData.rate || ""}
                  onChange={(e) => handleChange("rate", e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Status*</Label>
                <Select
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "Inactive" },
                  ]}
                  defaultValue={formData.status || "Active"}
                  onChange={(val) => handleChange("status", val)}
                />
              </div>
              <div>
                <Label>Start Date*</Label>
                <Input
                  type="date"
                  value={formData.start_date ? formData.start_date.split("T")[0] : ""}
                  onChange={(e) => handleChange("start_date", e.target.value)}
                />
              </div>
              <div>
                <Label>End Date*</Label>
                <Input
                  type="date"
                  value={formData.end_date ? formData.end_date.split("T")[0] : ""}
                  onChange={(e) => handleChange("end_date", e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <TextArea
                  placeholder="Extra notes"
                  value={formData.notes || ""}
                  onChange={(val) => handleChange("notes", val)}
                />
              </div>
            </div>
          </>
        );
      default:
        return null;
    }
  };

  const title = data ? `Edit ${type.charAt(0).toUpperCase() + type.slice(1)}` : `Add ${type.charAt(0).toUpperCase() + type.slice(1)}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-lg p-8">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {renderForm()}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : data ? "Update" : "Add"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
