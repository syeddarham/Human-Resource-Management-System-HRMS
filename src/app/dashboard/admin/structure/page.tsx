"use client";
import { useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

type Department = { department_id: number; dept_name: string; location_id: number | null; };
type LocationNode  = { location_id: number; name: string; departments: Department[]; };
type OrgData       = { company: { company_name: string }; locations: LocationNode[]; unassigned_departments: Department[]; };

/* ─── Accent ─────────────────────────────────────────────────────────────────── */
const ACCENT = "#6366F1";

/* ─── Tiny arrow → guides the eye down the hierarchy ──────────────────────────── */
function ArrowIndicator({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none" className="flex-shrink-0">
      <path d="M2 5H7.5M7.5 5L5.2 2.8M7.5 5L5.2 7.2"
        stroke={ACCENT} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ─── Dept card (level 3 — lightest) ──────────────────────────────────────────── */
function DeptCard({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2 pl-10 pt-1.5">
      <ArrowIndicator size={9} />
      <div className="flex items-center gap-2 flex-1 rounded-lg px-3 py-1.5
        bg-gray-50 dark:bg-gray-800/60
        border border-gray-100 dark:border-gray-700/60
        hover:bg-white dark:hover:bg-gray-800 transition-colors">
        {/* Dot */}
        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: ACCENT, opacity: 0.5 }} />
        <span className="text-[12.5px] font-medium text-gray-500 dark:text-gray-400">{name}</span>
      </div>
    </div>
  );
}

/* ─── Location card (level 2 — medium) ────────────────────────────────────────── */
function LocationCard({ loc }: { loc: LocationNode }) {
  const [expanded, setExpanded] = useState(true);
  const hasDepts = loc.departments.length > 0;

  return (
    <div className="pl-6 pt-2">
      {/* Arrow + card row */}
      <div className="flex items-center gap-2">
        <ArrowIndicator size={11} />

        <div
          role={hasDepts ? "button" : undefined}
          onClick={() => hasDepts && setExpanded(p => !p)}
          className={`flex items-center gap-3 flex-1 rounded-xl px-3.5 py-2.5
            bg-white dark:bg-gray-900
            border border-gray-200 dark:border-gray-700
            shadow-sm hover:shadow-md
            transition-all duration-150
            ${hasDepts ? "cursor-pointer" : "cursor-default"}`}
        >
          {/* Icon */}
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: `${ACCENT}18` }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.686 2 6 4.686 6 8c0 4.418 6 12 6 12s6-7.582 6-12c0-3.314-2.686-6-6-6z"
                fill={ACCENT} fillOpacity="0.85"/>
              <circle cx="12" cy="8" r="2" fill="white"/>
            </svg>
          </div>

          {/* Label */}
          <span className="text-[13.5px] font-semibold text-gray-700 dark:text-gray-100 flex-1 leading-none">
            {loc.name}
          </span>

          {/* Dept count */}
          {hasDepts && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full flex-shrink-0"
              style={{ background: `${ACCENT}12`, color: ACCENT }}>
              {loc.departments.length} dept{loc.departments.length !== 1 ? "s" : ""}
            </span>
          )}

          {/* Expand chevron */}
          {hasDepts && (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0"
              style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>
              <path d="M3.5 5.25L7 8.75L10.5 5.25"
                stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </div>
      </div>

      {/* Dept children */}
      {hasDepts && expanded && (
        <div className="ml-[26px] pb-1">
          {loc.departments.map(d => <DeptCard key={d.department_id} name={d.dept_name} />)}
        </div>
      )}
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────────── */
export default function OrgStructurePage() {
  const [data,    setData]    = useState<OrgData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/org-structure")
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );

  if (!data?.company?.company_name)
    return (
      <div className="text-center py-16">
        <p className="text-sm text-gray-400">No company data found. Set up Company Settings first.</p>
      </div>
    );

  const hasUnassigned = data.unassigned_departments.length > 0;

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Company Structure" />

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">

        {/* Header */}
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-5">
          Organization Structure
        </p>

        {/* ── Company root (level 1) ──────────────────────────── */}
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl
          bg-gradient-to-r from-indigo-50 to-indigo-50/30
          dark:from-indigo-500/10 dark:to-transparent
          border border-indigo-100 dark:border-indigo-500/20">
          {/* Icon */}
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: ACCENT }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M3 21V7l9-4 9 4v14H3z" fill="white" fillOpacity="0.2"/>
              <path d="M3 21V7l9-4 9 4v14" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <rect x="9" y="14" width="6" height="7" rx="0.5" fill="white" fillOpacity="0.9"/>
              <rect x="9.75" y="10" width="4.5" height="3" rx="0.5" fill="white" fillOpacity="0.7"/>
            </svg>
          </div>
          <div>
            <p className="text-[15px] font-bold leading-none" style={{ color: ACCENT }}>
              {data.company.company_name}
            </p>
            <p className="text-[11px] text-indigo-400 dark:text-indigo-400/70 mt-0.5">
              {data.locations.length} location{data.locations.length !== 1 ? "s" : ""} ·{" "}
              {data.locations.reduce((n, l) => n + l.departments.length, 0) + data.unassigned_departments.length} departments
            </p>
          </div>
        </div>

        {/* ── Locations (level 2) ─────────────────────────────── */}
        {data.locations.map(loc => (
          <LocationCard key={loc.location_id} loc={loc} />
        ))}

        {/* ── Unassigned departments ──────────────────────────── */}
        {hasUnassigned && (
          <div className="pl-6 pt-2">
            <div className="flex items-center gap-2">
              <ArrowIndicator size={11} />
              <div className="flex items-center gap-3 flex-1 rounded-xl px-3.5 py-2.5
                bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="#9CA3AF" strokeWidth="1.5"/>
                    <path d="M12 8v4l3 3" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </div>
                <span className="text-[13px] font-medium text-gray-400 italic">No Location Assigned</span>
              </div>
            </div>
            <div className="ml-[26px]">
              {data.unassigned_departments.map(d => (
                <DeptCard key={d.department_id} name={d.dept_name} />
              ))}
            </div>
          </div>
        )}

        {/* ── Empty state ─────────────────────────────────────── */}
        {data.locations.length === 0 && !hasUnassigned && (
          <p className="pl-4 pt-4 text-sm text-gray-400">
            No locations or departments yet. Add them in the Admin panel.
          </p>
        )}
      </div>
    </div>
  );
}
