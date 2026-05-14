"use client";
import { useEffect, useState, useCallback } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Select from "@/components/form/Select";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import Switch from "@/components/form/switch/Switch";

type CurrencyConfig = {
  currency: string;
  currency_symbol: string;
  currency_decimal_places: number;
  currency_symbol_position: string;
  currency_decimal_separator: string;
  currency_thousands_separator: string;
  currency_show_decimals: boolean;
  currency_add_space: boolean;
};

const CURRENCIES = [
  { value: "USD", label: "USD - US Dollar", symbol: "$" },
  { value: "EUR", label: "EUR - Euro", symbol: "€" },
  { value: "GBP", label: "GBP - British Pound", symbol: "£" },
  { value: "PKR", label: "PKR - Pakistani Rupee", symbol: "₨" },
  { value: "INR", label: "INR - Indian Rupee", symbol: "₹" },
  { value: "AED", label: "AED - UAE Dirham", symbol: "د.إ" },
  { value: "SAR", label: "SAR - Saudi Riyal", symbol: "﷼" },
  { value: "CAD", label: "CAD - Canadian Dollar", symbol: "CA$" },
  { value: "AUD", label: "AUD - Australian Dollar", symbol: "A$" },
];

const DECIMAL_OPTIONS = [
  { value: "0", label: "0 (e.g., 1235)" },
  { value: "1", label: "1 (e.g., 1234.6)" },
  { value: "2", label: "2 (e.g., 1234.56)" },
  { value: "3", label: "3 (e.g., 1234.567)" },
];

const THOUSANDS_OPTIONS = [
  { value: "comma", label: "Comma (1,234.56)" },
  { value: "dot", label: "Dot (1.234,56)" },
  { value: "space", label: "Space (1 234.56)" },
  { value: "none", label: "None (123456)" },
];

const DEFAULT_CFG: CurrencyConfig = {
  currency: "USD", currency_symbol: "$", currency_decimal_places: 2,
  currency_symbol_position: "before", currency_decimal_separator: "dot",
  currency_thousands_separator: "comma", currency_show_decimals: true, currency_add_space: false,
};

function formatSample(cfg: CurrencyConfig, rawValue: string): string {
  let num = parseFloat(rawValue.replace(/,/g, "")) || 1234.56;
  const dp = cfg.currency_show_decimals ? cfg.currency_decimal_places : 0;

  const parts = num.toFixed(dp).split(".");
  let intPart = parts[0];
  const decPart = parts[1];

  // Thousands separator
  if (cfg.currency_thousands_separator !== "none") {
    const sep = cfg.currency_thousands_separator === "comma" ? "," : cfg.currency_thousands_separator === "dot" ? "." : " ";
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }

  // Decimal separator
  const decSep = cfg.currency_decimal_separator === "dot" ? "." : ",";
  let formatted = dp > 0 ? `${intPart}${decSep}${decPart}` : intPart;

  // Symbol
  const space = cfg.currency_add_space ? " " : "";
  const sym = cfg.currency_symbol;
  return cfg.currency_symbol_position === "before"
    ? `${sym}${space}${formatted}`
    : `${formatted}${space}${sym}`;
}

export default function CurrencySettingsPage() {
  const [cfg, setCfg] = useState<CurrencyConfig>(DEFAULT_CFG);
  const [previewInput, setPreviewInput] = useState("1234.56");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.currency) setCfg((prev) => ({
          ...prev,
          currency: data.currency ?? prev.currency,
          currency_symbol: data.currency_symbol ?? prev.currency_symbol,
          currency_decimal_places: Number(data.currency_decimal_places ?? prev.currency_decimal_places),
          currency_symbol_position: data.currency_symbol_position ?? prev.currency_symbol_position,
          currency_decimal_separator: data.currency_decimal_separator ?? prev.currency_decimal_separator,
          currency_thousands_separator: data.currency_thousands_separator ?? prev.currency_thousands_separator,
          currency_show_decimals: Boolean(data.currency_show_decimals ?? prev.currency_show_decimals),
          currency_add_space: Boolean(data.currency_add_space ?? prev.currency_add_space),
        }));
      });
  }, []);

  const set = (key: keyof CurrencyConfig, value: any) => setCfg((p) => ({ ...p, [key]: value }));

  const handleCurrencyChange = (value: string) => {
    const found = CURRENCIES.find((c) => c.value === value);
    set("currency", value);
    if (found) set("currency_symbol", found.symbol);
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cfg, currency_decimal_places: Number(cfg.currency_decimal_places), currency_show_decimals: cfg.currency_show_decimals ? 1 : 0, currency_add_space: cfg.currency_add_space ? 1 : 0 }),
    });
    setSaving(false);
    const data = await res.json();
    setMsg({ text: data.message, type: res.ok ? "success" : "error" });
  };

  const preview = formatSample(cfg, previewInput);
  const currencyLabel = CURRENCIES.find((c) => c.value === cfg.currency)?.label ?? cfg.currency;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <PageBreadcrumb pageTitle="Currency Settings" />
          <p className="text-sm text-gray-500 dark:text-gray-400 -mt-1">Configure how currency values are displayed throughout the application</p>
        </div>
        <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
      </div>

      {msg && (
        <div className={`rounded-lg px-4 py-3 text-sm border ${msg.type === "success" ? "bg-success-50 border-success-200 text-success-700 dark:bg-success-500/10 dark:border-success-500/30 dark:text-success-400" : "bg-error-50 border-error-200 text-error-700"}`}>
          {msg.text}
        </div>
      )}

      {/* Live Preview */}
      <div className="rounded-2xl border border-gray-200 dark:border-white/[0.07] bg-white dark:bg-gray-900 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{preview}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{currencyLabel}</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={previewInput}
            onChange={(e) => setPreviewInput(e.target.value)}
            className="w-36 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-right text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button
            onClick={() => setPreviewInput("1234.56")}
            className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Config Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Default Currency */}
        <ComponentCard title="Default Currency">
          <Select
            options={CURRENCIES.map((c) => ({ value: c.value, label: `${c.symbol}  ${c.label}` }))}
            value={cfg.currency}
            onChange={handleCurrencyChange}
            placeholder="Select currency"
          />
        </ComponentCard>

        {/* Decimal Places */}
        <ComponentCard title="Decimal Places">
          <Select
            options={DECIMAL_OPTIONS}
            value={String(cfg.currency_decimal_places)}
            onChange={(v) => set("currency_decimal_places", Number(v))}
            placeholder="Select decimal places"
          />
        </ComponentCard>

        {/* Symbol Position */}
        <ComponentCard title="Symbol Position">
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: "before", label: `${cfg.currency_symbol} 100` },
              { value: "after", label: `100 ${cfg.currency_symbol}` },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => set("currency_symbol_position", opt.value)}
                className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                  cfg.currency_symbol_position === opt.value
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-300"
                }`}
              >
                {opt.value === "before" && <span className="text-lg">{cfg.currency_symbol}</span>}
                <span>100</span>
                {opt.value === "after" && <span className="text-lg">{cfg.currency_symbol}</span>}
              </button>
            ))}
          </div>
        </ComponentCard>

        {/* Decimal Separator */}
        <ComponentCard title="Decimal Separator">
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: "dot", label: "Dot (123.45)" },
              { value: "comma", label: "Comma (123,45)" },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => set("currency_decimal_separator", opt.value)}
                className={`flex items-center justify-center rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                  cfg.currency_decimal_separator === opt.value
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-300"
                }`}
              >
                {opt.label}
                {cfg.currency_decimal_separator === opt.value && <span className="ml-2">✓</span>}
              </button>
            ))}
          </div>
        </ComponentCard>

        {/* Thousands Separator */}
        <ComponentCard title="Thousands Separator">
          <Select
            options={THOUSANDS_OPTIONS}
            value={cfg.currency_thousands_separator}
            onChange={(v) => set("currency_thousands_separator", v)}
            placeholder="Select separator"
          />
        </ComponentCard>

        {/* Toggles */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-100 dark:border-white/[0.07] bg-white dark:bg-gray-900 p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-800 dark:text-white text-sm">Show Decimals</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Display decimal places in amounts</p>
            </div>
            <Switch checked={cfg.currency_show_decimals} onChange={(v) => set("currency_show_decimals", v)} />
          </div>
          <div className="rounded-2xl border border-gray-100 dark:border-white/[0.07] bg-white dark:bg-gray-900 p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-800 dark:text-white text-sm">Add Space</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Space between amount and symbol</p>
            </div>
            <Switch checked={cfg.currency_add_space} onChange={(v) => set("currency_add_space", v)} />
          </div>
        </div>
      </div>
    </div>
  );
}
