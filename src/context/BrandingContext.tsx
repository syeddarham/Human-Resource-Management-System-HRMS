"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type BrandSettings = {
  lightLogo: string;
  darkLogo: string;
  favicon: string;
  titleText: string;
  footerText: string;
  themeColor: string;
  sidebarVariant: "inset" | "floating" | "minimal";
  sidebarStyle: "plain" | "colored" | "gradient";
  direction: "ltr" | "rtl";
  themeMode: "light" | "dark" | "system";
  company_name?: string;
};

export const BRAND_DEFAULTS: BrandSettings = {
  lightLogo: "",
  darkLogo: "",
  favicon: "",
  titleText: "HRMS Platform",
  footerText: "© 2025 HRMS Platform. All rights reserved.",
  themeColor: "#3B82F6",
  sidebarVariant: "inset",
  sidebarStyle: "plain",
  direction: "ltr",
  themeMode: "light",
};

type BrandingContextType = {
  settings: BrandSettings;
  updateSettings: (partial: Partial<BrandSettings>) => void;
  saveSettings: () => Promise<{ ok: boolean; message: string }>;
};

const BrandingContext = createContext<BrandingContextType>({
  settings: BRAND_DEFAULTS,
  updateSettings: () => {},
  saveSettings: async () => ({ ok: false, message: "" }),
});

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<BrandSettings>(BRAND_DEFAULTS);
  const styleElRef = useRef<HTMLStyleElement | null>(null);

  // Load from API on mount
  useEffect(() => {
    fetch("/api/admin/branding")
      .then((r) => r.json())
      .then((data) => {
        if (data && !data.message) {
          setSettings((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});
  }, []);

  // Apply all DOM effects when settings change
  useEffect(() => {
    const html = document.documentElement;

    // ── Dark / Light mode ────────────────────────────────
    if (settings.themeMode === "dark") {
      html.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else if (settings.themeMode === "light") {
      html.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
    // "system" → leave ThemeContext in control

    // ── Direction ─────────────────────────────────────────
    html.setAttribute("dir", settings.direction);

    // ── Browser tab title ─────────────────────────────────
    if (settings.titleText) {
      document.title = settings.titleText;
    }

    // ── Favicon ───────────────────────────────────────────
    if (settings.favicon) {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = settings.favicon;
    }

    // ── Brand color CSS injection ─────────────────────────
    if (!styleElRef.current) {
      const el = document.createElement("style");
      el.id = "branding-color-overrides";
      document.head.appendChild(el);
      styleElRef.current = el;
    }

    const c = settings.themeColor;
    // Convert hex → rgb for opacity variants
    const r = parseInt(c.slice(1, 3), 16);
    const g = parseInt(c.slice(3, 5), 16);
    const b = parseInt(c.slice(5, 7), 16);

    styleElRef.current.textContent = `
      :root { --brand-primary: ${c}; --brand-primary-rgb: ${r},${g},${b}; }

      /* Solid fills */
      .bg-brand-500  { background-color: ${c} !important; }
      .hover\\:bg-brand-500:hover { background-color: ${c} !important; }
      .hover\\:bg-brand-600:hover { background-color: ${c}dd !important; }

      /* Text */
      .text-brand-500  { color: ${c} !important; }
      .text-brand-600  { color: ${c} !important; }
      .text-brand-400  { color: ${c}bb !important; }
      .dark .dark\\:text-brand-400 { color: ${c}bb !important; }

      /* Tinted backgrounds */
      .bg-brand-50        { background-color: rgba(${r},${g},${b},0.08) !important; }
      .hover\\:bg-brand-100:hover { background-color: rgba(${r},${g},${b},0.15) !important; }
      .dark .dark\\:bg-brand-500\\/10 { background-color: rgba(${r},${g},${b},0.10) !important; }
      .dark .dark\\:hover\\:bg-brand-500\\/20:hover { background-color: rgba(${r},${g},${b},0.20) !important; }

      /* Borders */
      .border-brand-300  { border-color: rgba(${r},${g},${b},0.50) !important; }
      .focus\\:border-brand-300:focus { border-color: rgba(${r},${g},${b},0.50) !important; }
      .dark .dark\\:focus\\:border-brand-800:focus { border-color: rgba(${r},${g},${b},0.40) !important; }

      /* Rings */
      .focus\\:ring-brand-500\\/10:focus { --tw-ring-color: rgba(${r},${g},${b},0.10) !important; }
      .focus-within\\:ring-brand-500\\/10:focus-within { --tw-ring-color: rgba(${r},${g},${b},0.10) !important; }
    `;
  }, [settings]);

  const updateSettings = useCallback((partial: Partial<BrandSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const saveSettings = useCallback(async () => {
    const res = await fetch("/api/admin/branding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    return { ok: res.ok, message: data.message };
  }, [settings]);

  return (
    <BrandingContext.Provider value={{ settings, updateSettings, saveSettings }}>
      {children}
    </BrandingContext.Provider>
  );
}

export const useBranding = () => useContext(BrandingContext);
