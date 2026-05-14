"use client";
import { useRef, useState } from "react";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import TextArea from "@/components/form/input/TextArea";
import Button from "@/components/ui/button/Button";
import ComponentCard from "@/components/common/ComponentCard";

type CompanyData = {
  company_name: string;
  email: string;
  telephone: string;
  registration_number: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  notes: string;
  tax_type: string;
  tax_number: string;
  logo_url: string;
  employee_id_prefix: string;
};

type Props = { initial: CompanyData };

// ─── Logo Uploader Sub-Component ─────────────────────────────────────────────
function LogoUploader({
  currentUrl,
  onUploaded,
}: {
  currentUrl: string;
  onUploaded: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>(currentUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File) => {
    setError("");
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Invalid type. Use PNG, JPG, SVG or WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("File too large. Max 2 MB.");
      return;
    }

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);

    // Upload to server
    setUploading(true);
    const fd = new FormData();
    fd.append("logo", file);
    const res = await fetch("/api/admin/logo", { method: "POST", body: fd });
    const data = await res.json();
    setUploading(false);

    if (!res.ok) {
      setError(data.message ?? "Upload failed.");
      setPreview(currentUrl);
    } else {
      onUploaded(data.url);
      setPreview(data.url);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemove = () => {
    setPreview("");
    onUploaded("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-3">
      {preview ? (
        /* ── Preview State ── */
        <div className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="w-20 h-20 flex-shrink-0 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex items-center justify-center overflow-hidden p-2">
            <img
              src={preview}
              alt="Company logo"
              className="max-w-full max-h-full object-contain"
            />
          </div>
          <div className="flex-1 min-w-0">


            <div className="flex gap-2 mt-3">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="text-xs px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 font-medium transition-colors"
              >
                Change
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="text-xs px-3 py-1.5 rounded-lg bg-error-50 text-error-600 hover:bg-error-100 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20 font-medium transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
          {uploading && (
            <div className="flex-shrink-0">
              <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      ) : (
        /* ── Drop Zone ── */
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200 py-10 px-6
            ${isDragging
              ? "border-brand-400 bg-brand-50 dark:bg-brand-500/10"
              : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:border-brand-300 hover:bg-brand-50/50 dark:hover:bg-brand-500/5"
            }`}
        >
          {uploading ? (
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
              <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
            </div>
          )}
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {uploading ? "Uploading..." : "Click to upload or drag & drop"}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              PNG, JPG, SVG or WebP · Max 2 MB
            </p>
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-error-500 dark:text-error-400">{error}</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  );
}

// ─── Main Form ────────────────────────────────────────────────────────────────
export default function CompanySettingsForm({ initial }: Props) {
  const [form, setForm] = useState<CompanyData>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const set = (key: keyof CompanyData, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);
    setMsg({ text: data.message, type: res.ok ? "success" : "error" });
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Company Settings</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage your company profile and business details.</p>
        </div>
        <Button size="sm" onClick={handleSave} disabled={saving}>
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

      {/* General Information */}
      <ComponentCard title="General Information">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Logo Upload */}
          <div className="sm:col-span-2">
            <Label>Company Logo</Label>
            <LogoUploader
              currentUrl={form.logo_url}
              onUploaded={(url) => set("logo_url", url)}
            />
          </div>

          <div>
            <Label>Company Name <span className="text-error-500">*</span></Label>
            <Input value={form.company_name} onChange={(e) => set("company_name", e.target.value)} placeholder="Acme Corp" />
          </div>
          <div>
            <Label>Company Email</Label>
            <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="hello@company.com" />
          </div>
          <div>
            <Label>Registration Number</Label>
            <Input value={form.registration_number} onChange={(e) => set("registration_number", e.target.value)} placeholder="REG-0001234" />
          </div>
          <div>
            <Label>Telephone</Label>
            <Input value={form.telephone} onChange={(e) => set("telephone", e.target.value)} placeholder="+1 (555) 000-0000" />
          </div>
          <div>
            <Label>
              Employee ID Prefix
              <span className="ml-2 text-xs font-normal text-gray-400">(used when generating employee IDs)</span>
            </Label>
            <div className="flex items-center gap-3">
              <Input
                value={form.employee_id_prefix}
                onChange={(e) => set("employee_id_prefix", e.target.value.toUpperCase())}
                placeholder="EMP"
              />
              {form.employee_id_prefix && (
                <div className="flex-shrink-0 flex items-center gap-1.5 px-3 h-11 rounded-lg border border-brand-200 dark:border-brand-500/30 bg-brand-50 dark:bg-brand-500/10">
                  <span className="text-xs text-gray-400 dark:text-gray-500">Preview:</span>
                  <span className="text-sm font-bold text-brand-600 dark:text-brand-400 font-mono">
                    {form.employee_id_prefix}-0001
                  </span>
                </div>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
              Employee IDs will be generated as <strong>{form.employee_id_prefix || "EMP"}-0001</strong>, <strong>{form.employee_id_prefix || "EMP"}-0002</strong>, etc.
            </p>
          </div>
        </div>
      </ComponentCard>

      {/* Address */}
      <ComponentCard title="Address">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Street Address</Label>
            <Input value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Business Ave" />
          </div>
          <div>
            <Label>City</Label>
            <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="New York" />
          </div>
          <div>
            <Label>State / Province</Label>
            <Input value={form.state} onChange={(e) => set("state", e.target.value)} placeholder="NY" />
          </div>
          <div>
            <Label>Country</Label>
            <Input value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="United States" />
          </div>
          <div>
            <Label>ZIP / Postal Code</Label>
            <Input value={form.zip_code} onChange={(e) => set("zip_code", e.target.value)} placeholder="10001" />
          </div>
        </div>
      </ComponentCard>

      {/* Tax Information */}
      <ComponentCard title="Tax Information">
        <div className="space-y-4">
          <div>
            <Label>Tax Type</Label>
            <div className="flex gap-6 mt-2">
              {[
                { value: "vat", label: "VAT Number" },
                { value: "gst", label: "GST Number" },
              ].map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="tax_type"
                    value={value}
                    checked={form.tax_type === value}
                    onChange={() => set("tax_type", value)}
                    className="w-4 h-4 text-brand-500 border-gray-300 focus:ring-brand-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <Label>{form.tax_type === "gst" ? "GST Number" : "VAT Number"}</Label>
            <Input
              value={form.tax_number}
              onChange={(e) => set("tax_number", e.target.value)}
              placeholder={form.tax_type === "gst" ? "27AAECX1234H1Z5" : "GB123456789"}
            />
          </div>
        </div>
      </ComponentCard>

      {/* Notes */}
      <ComponentCard title="Notes">
        <Label>Internal Notes <span className="text-gray-400 text-xs">(Optional)</span></Label>
        <TextArea
          value={form.notes}
          onChange={(value) => set("notes", value)}
          placeholder="Any internal notes about this company..."
          rows={3}
        />
      </ComponentCard>
    </div>
  );
}
