"use client";
import { useEffect, useRef, useState } from "react";
import { Field, Select } from "./FormPrimitives";

type Doc = { doc_id?: number; doc_type: string; file_path: string; _file?: File; _preview?: string };

export default function TabDocuments({
  docs, onChange, employeeId,
}: { docs: Doc[]; onChange: (d: Doc[]) => void; employeeId?: string }) {
  const [docTypes, setDocTypes] = useState<{ id: number; doc_name: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Partial<Doc>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/admin/types?category=document")
      .then(r => r.json())
      .then(d => setDocTypes(Array.isArray(d) ? d : []));
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm(p => ({ ...p, _file: file, file_path: file.name }));
  };

  const add = () => {
    if (!form.doc_type || !form._file) return;
    onChange([...docs, { doc_type: form.doc_type, file_path: form.file_path || "", _file: form._file }]);
    setForm({});
    setAdding(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const remove = (i: number) => onChange(docs.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-4">
      {/* Existing docs */}
      {docs.map((d, i) => (
        <div key={i} className="flex items-center justify-between px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{d.doc_type}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">{d.file_path}</p>
            </div>
          </div>
          <button type="button" onClick={() => remove(i)} className="text-xs text-red-500 hover:underline">Remove</button>
        </div>
      ))}

      {/* Add form */}
      {adding ? (
        <div className="rounded-xl border border-gray-100 dark:border-gray-800 p-4 space-y-3">
          <Field label="Document Type" required>
            <Select
              value={form.doc_type || ""}
              onChange={v => setForm(p => ({ ...p, doc_type: v }))}
              options={docTypes.map(d => ({ value: d.doc_name, label: d.doc_name }))}
            />
          </Field>
          <Field label="Document File" required>
            <div
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-3 h-10 px-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 cursor-pointer hover:border-brand-400 transition-colors">
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"/></svg>
              <span className="text-sm text-gray-500">{form._file?.name || "Click to upload file"}</span>
            </div>
            <input ref={fileRef} type="file" className="hidden" onChange={handleFile} />
          </Field>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => { setAdding(false); setForm({}); }}
              className="px-4 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="button" onClick={add}
              className="px-4 h-8 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition-colors">Save</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)}
          className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 text-sm text-gray-500 dark:text-gray-400 hover:border-brand-400 hover:text-brand-500 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
          Add Document
        </button>
      )}
    </div>
  );
}
