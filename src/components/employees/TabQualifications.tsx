"use client";
import { useState } from "react";
import { Field, Input, Select, Textarea } from "./FormPrimitives";

type Row = Record<string, any>;

function Section({ title, items, fields, onAdd, onRemove, onSave }: {
  title: string;
  items: Row[];
  fields: { key: string; label: string; type?: string; options?: { value: string; label: string }[] }[];
  onAdd: (row: Row) => void;
  onRemove: (i: number) => void;
  onSave: (i: number, row: Row) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Row>({});
  const [editIdx, setEditIdx] = useState<number | null>(null);

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const save = () => {
    if (editIdx !== null) { onSave(editIdx, form); setEditIdx(null); }
    else onAdd(form);
    setForm({});
    setOpen(false);
  };

  const startEdit = (i: number) => { setEditIdx(i); setForm(items[i]); setOpen(true); };

  return (
    <div className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50">
        <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-200">{title}</h5>
        <button type="button" onClick={() => { setOpen(true); setEditIdx(null); setForm({}); }}
          className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
          Add
        </button>
      </div>

      {items.length > 0 && (
        <div className="divide-y divide-gray-50 dark:divide-gray-800">
          {items.map((item, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-2.5">
              <div className="text-sm text-gray-700 dark:text-gray-300">
                {Object.values(item).filter(Boolean).slice(0, 3).join(" · ")}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => startEdit(i)} className="text-xs text-brand-500 hover:underline">Edit</button>
                <button type="button" onClick={() => onRemove(i)} className="text-xs text-red-500 hover:underline">Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="px-4 py-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            {fields.map(f => (
              <Field key={f.key} label={f.label}>
                {f.options ? (
                  <Select value={form[f.key] || ""} onChange={v => set(f.key, v)} options={f.options!} />
                ) : f.key === "comment" || f.key === "comments" ? (
                  <Textarea value={form[f.key] || ""} onChange={v => set(f.key, v)} rows={2} />
                ) : (
                  <Input type={f.type ?? "text"} value={form[f.key] || ""} onChange={v => set(f.key, v)} placeholder={f.label} />
                )}
              </Field>
            ))}
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => { setOpen(false); setForm({}); setEditIdx(null); }}
              className="px-4 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Cancel
            </button>
            <button type="button" onClick={save}
              className="px-4 h-8 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition-colors">
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const LEVELS = [{ value: "High School", label: "High School" }, { value: "Diploma", label: "Diploma" }, { value: "Bachelor's", label: "Bachelor's" }, { value: "Master's", label: "Master's" }, { value: "PhD", label: "PhD" }];
const FLUENCY = [{ value: "Basic", label: "Basic" }, { value: "Conversational", label: "Conversational" }, { value: "Fluent", label: "Fluent" }, { value: "Native", label: "Native" }];

export default function TabQualifications({ qual, onChange }: {
  qual: { experience: Row[]; education: Row[]; skills: Row[]; languages: Row[] };
  onChange: (section: string, items: Row[]) => void;
}) {
  const update = (section: string, fn: (prev: Row[]) => Row[]) =>
    onChange(section, fn((qual as any)[section]));

  const add    = (s: string) => (r: Row) => update(s, p => [...p, r]);
  const remove = (s: string) => (i: number) => update(s, p => p.filter((_, idx) => idx !== i));
  const save   = (s: string) => (i: number, r: Row) => update(s, p => p.map((v, idx) => idx === i ? r : v));

  return (
    <div className="space-y-5">
      <Section title="Work Experience" items={qual.experience}
        fields={[{ key: "company", label: "Company" }, { key: "job_title", label: "Job Title" }, { key: "from_date", label: "From", type: "date" }, { key: "to_date", label: "To", type: "date" }, { key: "comment", label: "Comment" }]}
        onAdd={add("experience")} onRemove={remove("experience")} onSave={save("experience")} />

      <Section title="Education" items={qual.education}
        fields={[{ key: "level", label: "Level", options: LEVELS }, { key: "institute", label: "Institute" }, { key: "major", label: "Major/Specialization" }, { key: "year", label: "Year", type: "number" }, { key: "gpa", label: "GPA/Score" }, { key: "start_date", label: "Start Date", type: "date" }, { key: "end_date", label: "End Date", type: "date" }]}
        onAdd={add("education")} onRemove={remove("education")} onSave={save("education")} />

      <Section title="Skills" items={qual.skills}
        fields={[{ key: "skill", label: "Skill" }, { key: "years_exp", label: "Years of Experience", type: "number" }, { key: "comments", label: "Comments" }]}
        onAdd={add("skills")} onRemove={remove("skills")} onSave={save("skills")} />

      <Section title="Languages" items={qual.languages}
        fields={[{ key: "language", label: "Language" }, { key: "fluency", label: "Fluency", options: FLUENCY }, { key: "comments", label: "Comments" }]}
        onAdd={add("languages")} onRemove={remove("languages")} onSave={save("languages")} />
    </div>
  );
}
