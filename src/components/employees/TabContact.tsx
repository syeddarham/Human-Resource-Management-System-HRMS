"use client";
import { Field, Input } from "./FormPrimitives";

type Emp = Record<string, any>;

export default function TabContact({ data, onChange }: { data: Emp; onChange: (k: string, v: any) => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Address</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Address Line 1" required>
            <Input value={data.address_line1 || ""} onChange={v => onChange("address_line1", v)} placeholder="123 Main Street" />
          </Field>
          <Field label="Address Line 2">
            <Input value={data.address_line2 || ""} onChange={v => onChange("address_line2", v)} placeholder="Apt, Suite, Floor" />
          </Field>
          <Field label="City" required>
            <Input value={data.city || ""} onChange={v => onChange("city", v)} placeholder="Lahore" />
          </Field>
          <Field label="State" required>
            <Input value={data.state || ""} onChange={v => onChange("state", v)} placeholder="Punjab" />
          </Field>
          <Field label="Country" required>
            <Input value={data.country || ""} onChange={v => onChange("country", v)} placeholder="Pakistan" />
          </Field>
          <Field label="Postal Code" required>
            <Input value={data.postal_code || ""} onChange={v => onChange("postal_code", v)} placeholder="54000" />
          </Field>
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Emergency Contact</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Contact Name" required>
            <Input value={data.emergency_name || ""} onChange={v => onChange("emergency_name", v)} placeholder="Jane Doe" />
          </Field>
          <Field label="Relationship" required>
            <Input value={data.emergency_relationship || ""} onChange={v => onChange("emergency_relationship", v)} placeholder="Spouse" />
          </Field>
          <Field label="Contact Number" required>
            <Input value={data.emergency_phone || ""} onChange={v => onChange("emergency_phone", v)} placeholder="+92 300 0000000" />
          </Field>
        </div>
      </div>
    </div>
  );
}
