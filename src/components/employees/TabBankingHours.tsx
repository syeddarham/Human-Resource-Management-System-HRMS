"use client";
import { Field, Input } from "./FormPrimitives";

type Emp = Record<string, any>;

export function TabBanking({ data, onChange }: { data: Emp; onChange: (k: string, v: any) => void }) {
  const fields = [
    { key: "bank_name",       label: "Bank Name",            required: true,  placeholder: "Habib Bank Limited" },
    { key: "account_holder",  label: "Account Holder Name",  required: true,  placeholder: "John Doe" },
    { key: "account_number",  label: "Account Number",       required: true,  placeholder: "1234567890" },
    { key: "bank_code",       label: "Bank Identifier Code", required: true,  placeholder: "HBBLPKKA" },
    { key: "bank_branch",     label: "Bank Branch",          required: true,  placeholder: "Main Branch, Lahore" },
    { key: "tax_payer_id",    label: "Tax Payer ID",         required: false, placeholder: "1234567890123" },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map(f => (
        <Field key={f.key} label={f.label} required={f.required}>
          <Input value={data[f.key] || ""} onChange={v => onChange(f.key, v)} placeholder={f.placeholder} />
        </Field>
      ))}
    </div>
  );
}

export function TabHoursRate({ data, onChange }: { data: Emp; onChange: (k: string, v: any) => void }) {
  const fields = [
    { key: "basic_salary",   label: "Basic Salary",   required: true,  placeholder: "50000", type: "number" },
    { key: "hours_per_day",  label: "Hours Per Day",  required: false, placeholder: "8",     type: "number" },
    { key: "days_per_week",  label: "Days Per Week",  required: false, placeholder: "5",     type: "number" },
    { key: "rate_per_hour",  label: "Rate Per Hour",  required: false, placeholder: "Auto",  type: "number" },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map(f => (
        <Field key={f.key} label={f.label} required={f.required}>
          <Input type={f.type} value={data[f.key] || ""} onChange={v => onChange(f.key, v)} placeholder={f.placeholder} />
        </Field>
      ))}
    </div>
  );
}
