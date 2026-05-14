"use client";
import { useState } from "react";
import { Field, Input, Select } from "./FormPrimitives";

type Row = Record<string, any>;

const RELATIONSHIPS = ["Spouse","Parent","Sibling","Child","Friend","Other"].map(v=>({value:v,label:v}));
const METHODS = ["Direct","Indirect","Functional"].map(v=>({value:v,label:v}));

function EmpSearch({ onSelect }: { onSelect: (id: string, name: string) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[]>([]);

  const search = async (v: string) => {
    setQ(v);
    if (!v) return setResults([]);
    const r = await fetch(`/api/employees?search=${encodeURIComponent(v)}`);
    const d = await r.json();
    setResults(Array.isArray(d) ? d.slice(0, 8) : []);
  };

  return (
    <div className="relative">
      <input value={q} onChange={e => search(e.target.value)} placeholder="Search employee…"
        className="w-full h-10 px-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-800 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition-colors"/>
      {results.length > 0 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-40 overflow-y-auto">
          {results.map(e => (
            <button key={e.employee_id} type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
              onClick={() => { onSelect(String(e.employee_id), `${e.first_name} ${e.last_name}`); setQ(`${e.first_name} ${e.last_name}`); setResults([]); }}>
              {e.first_name} {e.last_name} <span className="text-xs text-gray-400 ml-1">{e.employee_code}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SubSection({ title, items, extraFields, onAdd, onRemove }: {
  title: string; items: Row[];
  extraFields?: { key: string; label: string; options?: any[] }[];
  onAdd: (r: Row) => void; onRemove: (i: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Row>({});

  return (
    <div className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50">
        <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-200">{title}</h5>
        <button type="button" onClick={() => { setOpen(true); setForm({}); }}
          className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">+ Add</button>
      </div>

      {items.map((r, i) => (
        <div key={i} className="flex items-center justify-between px-4 py-2.5 border-t border-gray-50 dark:border-gray-800">
          <span className="text-sm text-gray-700 dark:text-gray-300">{r._name || r.name} {r.relationship ? `· ${r.relationship}` : ""} {r.reporting_name ? `· ${r.reporting_name}` : ""}</span>
          <button type="button" onClick={() => onRemove(i)} className="text-xs text-red-500 hover:underline">Remove</button>
        </div>
      ))}

      {open && (
        <div className="px-4 py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-3">
          <Field label="Name">
            <EmpSearch onSelect={(id, name) => setForm(p => ({ ...p, _ref_id: id, _name: name }))} />
          </Field>
          {extraFields?.map(f => (
            <Field key={f.key} label={f.label}>
              {f.options
                ? <Select value={form[f.key] || ""} onChange={v => setForm(p => ({ ...p, [f.key]: v }))} options={f.options!} />
                : <Input value={form[f.key] || ""} onChange={v => setForm(p => ({ ...p, [f.key]: v }))} placeholder={f.label} />
              }
            </Field>
          ))}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setOpen(false)} className="px-4 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="button" onClick={() => { onAdd(form); setForm({}); setOpen(false); }}
              className="px-4 h-8 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition-colors">Save</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TabReportingDependents({ rel, onChange }: {
  rel: { dependents: Row[]; supervisors: Row[]; subordinates: Row[] };
  onChange: (k: string, v: Row[]) => void;
}) {
  const add    = (k: string) => (r: Row) => onChange(k, [...(rel as any)[k], r]);
  const remove = (k: string) => (i: number) => onChange(k, (rel as any)[k].filter((_: any, idx: number) => idx !== i));

  return (
    <div className="space-y-5">
      <SubSection title="Dependents" items={rel.dependents}
        extraFields={[{ key: "relationship", label: "Relationship", options: RELATIONSHIPS }]}
        onAdd={add("dependents")} onRemove={remove("dependents")} />
      <SubSection title="Assigned Supervisors" items={rel.supervisors}
        extraFields={[{ key: "reporting_name", label: "Reporting Name" }, { key: "reporting_method", label: "Reporting Method", options: METHODS }]}
        onAdd={add("supervisors")} onRemove={remove("supervisors")} />
      <SubSection title="Assigned Subordinates" items={rel.subordinates}
        extraFields={[{ key: "reporting_name", label: "Reporting Name" }, { key: "reporting_method", label: "Reporting Method", options: METHODS }]}
        onAdd={add("subordinates")} onRemove={remove("subordinates")} />
    </div>
  );
}
