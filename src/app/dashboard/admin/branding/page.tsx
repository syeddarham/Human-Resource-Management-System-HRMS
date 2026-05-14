"use client";
import { useRef, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { useBranding, BrandSettings, BRAND_DEFAULTS } from "@/context/BrandingContext";

// ─── Theme Colors ─────────────────────────────────────────────────────────────
const THEME_COLORS = [
  { hex: "#3B82F6", name: "Blue" },
  { hex: "#6366F1", name: "Indigo" },
  { hex: "#8B5CF6", name: "Violet" },
  { hex: "#F43F5E", name: "Rose" },
  { hex: "#F59E0B", name: "Amber" },
  { hex: "#10B981", name: "Emerald" },
];

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type }: { msg: string; type: "success" | "error" }) {
  return (
    <div className={`fixed bottom-6 right-6 z-[200000] flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl border text-sm font-medium
      ${type === "success"
        ? "bg-white dark:bg-gray-900 border-success-200 dark:border-success-500/30 text-success-700 dark:text-success-400"
        : "bg-white dark:bg-gray-900 border-error-200 dark:border-error-500/30 text-error-700 dark:text-error-400"}`}>
      <span className={type === "success" ? "text-success-500" : "text-error-500"}>
        {type === "success" ? "✓" : "✕"}
      </span>
      {msg}
    </div>
  );
}

// ─── Logo Upload Slot ─────────────────────────────────────────────────────────
function LogoSlot({ label, hint, slot, bgClass, value, onChange }: {
  label: string; hint: string; slot: string;
  bgClass: string; value: string; onChange: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const upload = async (file: File) => {
    setError("");
    if (file.size > 2 * 1024 * 1024) { setError("Max 2 MB."); return; }
    setUploading(true);
    setFileName(file.name);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("slot", slot);
    const res = await fetch("/api/admin/branding/upload", { method: "POST", body: fd });
    const data = await res.json();
    setUploading(false);
    if (res.ok) onChange(data.url);
    else setError(data.message);
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-gray-800 dark:text-white">{label}</p>
        <p className="text-xs text-gray-400 dark:text-gray-500">{hint}</p>
      </div>
      <div className="flex gap-4 items-start">
        <div className={`w-36 h-16 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center flex-shrink-0 overflow-hidden ${bgClass}`}>
          {value ? (
            <img src={value} alt={label} className="max-w-full max-h-full object-contain p-2" />
          ) : (
            <span className="text-xs text-gray-400">Preview</span>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 h-10 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {fileName || (value ? value.split("/").pop() : "No file chosen")}
              </span>
            </div>
            <button
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="px-4 h-10 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors flex-shrink-0 disabled:opacity-60"
            >
              {uploading ? <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" /> : (
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
              )}
              Browse
            </button>
            {value && (
              <button onClick={() => { onChange(""); setFileName(""); }}
                className="w-10 h-10 rounded-lg bg-error-50 dark:bg-error-500/10 text-error-500 hover:bg-error-100 dark:hover:bg-error-500/20 flex items-center justify-center text-lg transition-colors flex-shrink-0">X</button>
            )}
          </div>
          {error && <p className="text-xs text-error-500">{error}</p>}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*,.ico" className="hidden"
        onChange={(e) => { if (e.target.files?.[0]) upload(e.target.files[0]); }} />
    </div>
  );
}

// ─── Segmented Control ────────────────────────────────────────────────────────
function SegControl<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button key={opt.value} onClick={() => onChange(opt.value)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 border
                ${active
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600"}`}>
              {active && (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Live Preview ─────────────────────────────────────────────────────────────
function LivePreview({ s }: { s: BrandSettings }) {
  const isDark = s.themeMode === "dark";
  const isRTL = s.direction === "rtl";
  const bg = isDark ? "#111827" : "#F9FAFB";
  const sidebar = isDark ? "#1F2937" : "#FFFFFF";
  const card = isDark ? "#1F2937" : "#FFFFFF";
  const text = isDark ? "#F9FAFB" : "#111827";
  const muted = isDark ? "#6B7280" : "#9CA3AF";
  const border = isDark ? "#374151" : "#E5E7EB";
  const getSidebarBg = () => {
    if (s.sidebarStyle === "colored") return { background: s.themeColor };
    if (s.sidebarStyle === "gradient") return { background: `linear-gradient(180deg, ${s.themeColor} 0%, ${s.themeColor}99 100%)` };
    return { background: sidebar };
  };
  const sidebarFg = s.sidebarStyle !== "plain" ? "#fff" : text;
  const isFloating = s.sidebarVariant === "floating";

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700" style={{ background: bg, direction: isRTL ? "rtl" : "ltr" }}>
      <div className="flex items-center justify-between px-3 py-2 border-b" style={{ background: card, borderColor: border }}>
        <div className="flex items-center gap-2">
          {s.lightLogo ? (
            <img src={isDark ? (s.darkLogo || s.lightLogo) : s.lightLogo} alt="logo" className="h-5 object-contain" />
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded" style={{ background: s.themeColor }} />
              <span className="text-xs font-bold" style={{ color: text }}>{s.company_name || s.titleText}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          {[1, 2].map(i => <div key={i} className="w-5 h-5 rounded-full" style={{ background: border }} />)}
        </div>
      </div>
      <div className="flex" style={{ minHeight: "160px" }}>
        <div className={`flex-shrink-0 flex flex-col gap-1 ${isFloating ? "m-2 rounded-lg" : ""}`}
          style={{ width: "52px", ...getSidebarBg(), borderRight: isFloating ? "none" : `1px solid ${border}` }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="mx-1.5 my-0.5 rounded-md flex items-center justify-center" style={{
              height: "20px", background: i === 1 ? s.themeColor : "transparent", opacity: i === 1 ? 1 : 0.4,
            }}>
              <div className="w-3 h-1.5 rounded-sm" style={{ background: i === 1 ? "#fff" : sidebarFg }} />
            </div>
          ))}
        </div>
        <div className="flex-1 p-3 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-lg p-2" style={{ background: card, border: `1px solid ${border}` }}>
                <div className="h-1.5 w-1/2 rounded mb-1.5" style={{ background: i === 1 ? s.themeColor : muted, opacity: 0.7 }} />
                <div className="h-3 w-3/4 rounded" style={{ background: muted, opacity: 0.3 }} />
              </div>
            ))}
          </div>
          <div className="rounded-lg p-2" style={{ background: card, border: `1px solid ${border}` }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-2 items-center py-1">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: muted, opacity: 0.4 }} />
                <div className="h-1.5 rounded flex-1" style={{ background: muted, opacity: 0.3 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="px-3 py-1.5 border-t text-center" style={{ background: card, borderColor: border }}>
        <p className="text-[9px]" style={{ color: muted }}>{s.footerText}</p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function BrandingPage() {
  // Pull from the global branding context — changes apply to the whole app in real-time
  const { settings: s, updateSettings, saveSettings } = useBranding();

  const [tab, setTab] = useState<"logos" | "text" | "theme">("logos");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // Typed helper — update context (and DOM) immediately
  const set = <K extends keyof BrandSettings>(key: K, val: BrandSettings[K]) =>
    updateSettings({ [key]: val });

  const showToast = (msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const save = async () => {
    setSaving(true);
    const { ok, message } = await saveSettings();
    setSaving(false);
    showToast(message || (ok ? "Saved!" : "Error saving."), ok ? "success" : "error");
  };

  const TABS = [
    { key: "logos" as const, label: "Logos" },
    { key: "text"  as const, label: "Text" },
    { key: "theme" as const, label: "Theme" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <PageBreadcrumb pageTitle="Branding Settings" />
        <button onClick={save} disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-colors disabled:opacity-60">
          {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          )}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="flex gap-6 items-start">
        {/* ── Left 65% ── */}
        <div className="flex-1 min-w-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-gray-100 dark:border-gray-800">
            {TABS.map((t) => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex-1 py-4 text-sm font-medium transition-all border-b-2 -mb-px
                  ${tab === t.key
                    ? "border-brand-500 text-brand-600 dark:text-brand-400"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6 space-y-8">
            {/* LOGOS */}
            {tab === "logos" && (
              <>
                <LogoSlot label="Light Mode Logo" hint="Displayed on light backgrounds. Recommended: 100x30 px, PNG/SVG." slot="light"
                  bgClass="bg-white" value={s.lightLogo} onChange={(v) => set("lightLogo", v)} />
                <div className="border-t border-gray-100 dark:border-gray-800" />
                <LogoSlot label="Dark Mode Logo" hint="Displayed on dark backgrounds. Recommended: 100x30 px, PNG/SVG." slot="dark"
                  bgClass="bg-gray-900" value={s.darkLogo} onChange={(v) => set("darkLogo", v)} />
                <div className="border-t border-gray-100 dark:border-gray-800" />
                <LogoSlot label="Favicon" hint="Browser tab icon. Recommended: 32x32 px, ICO/PNG." slot="favicon"
                  bgClass="bg-gray-100 dark:bg-gray-800" value={s.favicon} onChange={(v) => set("favicon", v)} />
              </>
            )}

            {/* TEXT */}
            {tab === "text" && (
              <>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-800 dark:text-white">Title Text</label>
                  <input type="text" value={s.titleText}
                    onChange={(e) => set("titleText", e.target.value)}
                    className="w-full h-11 rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent dark:bg-gray-800 px-4 text-sm text-gray-800 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-400 transition-colors"
                    placeholder="HRMS Platform" />
                  <p className="text-xs text-gray-400 dark:text-gray-500">Shown in the browser tab. Updates in real-time.</p>
                </div>
                <div className="border-t border-gray-100 dark:border-gray-800" />
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-800 dark:text-white">Footer Text</label>
                  <input type="text" value={s.footerText}
                    onChange={(e) => set("footerText", e.target.value)}
                    className="w-full h-11 rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent dark:bg-gray-800 px-4 text-sm text-gray-800 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-400 transition-colors"
                    placeholder="© 2025 HRMS Platform. All rights reserved." />
                  <p className="text-xs text-gray-400 dark:text-gray-500">Displayed in the application footer. Updates in real-time.</p>
                </div>
              </>
            )}

            {/* THEME */}
            {tab === "theme" && (
              <>
                <div className="space-y-3">
                  <p className="text-sm font-medium text-gray-800 dark:text-white">Theme Color</p>
                  <div className="flex gap-3 flex-wrap">
                    {THEME_COLORS.map((c) => {
                      const active = s.themeColor === c.hex;
                      return (
                        <button key={c.hex} title={c.name} onClick={() => set("themeColor", c.hex)}
                          className="relative w-10 h-10 rounded-xl transition-transform duration-150 hover:scale-110"
                          style={{ background: c.hex, boxShadow: active ? `0 0 0 3px white, 0 0 0 5px ${c.hex}` : undefined }}>
                          {active && (
                            <svg className="absolute inset-0 m-auto w-5 h-5 text-white drop-shadow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                    <label className="relative w-10 h-10 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center cursor-pointer hover:border-gray-400 overflow-hidden" title="Custom color">
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                      <input type="color" value={s.themeColor} onChange={(e) => set("themeColor", e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                    </label>
                  </div>
                </div>
                <div className="border-t border-gray-100 dark:border-gray-800" />
                <SegControl label="Sidebar Variant"
                  options={[{ value: "inset", label: "Inset" }, { value: "floating", label: "Floating" }, { value: "minimal", label: "Minimal" }]}
                  value={s.sidebarVariant} onChange={(v) => set("sidebarVariant", v)} />
                <SegControl label="Sidebar Style"
                  options={[{ value: "plain", label: "Plain" }, { value: "colored", label: "Colored" }, { value: "gradient", label: "Gradient" }]}
                  value={s.sidebarStyle} onChange={(v) => set("sidebarStyle", v)} />
                <div className="border-t border-gray-100 dark:border-gray-800" />
                <SegControl label="Layout Direction"
                  options={[{ value: "ltr", label: "LTR (Left to Right)" }, { value: "rtl", label: "RTL (Right to Left)" }]}
                  value={s.direction} onChange={(v) => set("direction", v)} />
                <div className="border-t border-gray-100 dark:border-gray-800" />
                <SegControl label="Theme Mode"
                  options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }]}
                  value={s.themeMode} onChange={(v) => set("themeMode", v)} />
              </>
            )}
          </div>
        </div>

        {/* ── Right 35% — Live Preview ── */}
        <div className="w-72 flex-shrink-0 sticky top-20 space-y-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Live Preview</h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                Real-time
              </span>
            </div>
            <LivePreview s={s} />
            <div className="mt-4 space-y-2 pt-3 border-t border-gray-100 dark:border-gray-800">
              {[
                { label: "Theme Color", value: <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full" style={{ background: s.themeColor }} /><span className="font-mono">{s.themeColor}</span></div> },
                { label: "Mode", value: <span className="capitalize">{s.themeMode}</span> },
                { label: "Sidebar", value: <span className="capitalize">{s.sidebarVariant} / {s.sidebarStyle}</span> },
                { label: "Direction", value: <span className="uppercase">{s.direction}</span> },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-xs">
                  <span className="text-gray-400 dark:text-gray-500">{label}</span>
                  <span className="text-gray-600 dark:text-gray-300">{value}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-center text-gray-400 dark:text-gray-500">
            Changes apply instantly to the entire app.<br/>Click <strong>Save Changes</strong> to persist them.
          </p>
        </div>
      </div>

      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}
