import { useState } from "react";
import { RefreshCw } from "lucide-react";

export const RECURRENCE_OPTIONS = [
  { value: "daily",         label: "Daily" },
  { value: "weekdays",      label: "Every Weekday (Mon–Fri)" },
  { value: "weekly",        label: "Weekly" },
  { value: "biweekly",      label: "Every 2 Weeks" },
  { value: "monthly",       label: "Monthly (same date)" },
  { value: "monthly_last",  label: "Monthly (last day)" },
  { value: "yearly",        label: "Yearly" },
  { value: "custom",        label: "Custom interval…" },
];

const DAYS = [
  { value: "MO", label: "M" },
  { value: "TU", label: "T" },
  { value: "WE", label: "W" },
  { value: "TH", label: "T" },
  { value: "FR", label: "F" },
  { value: "SA", label: "S" },
  { value: "SU", label: "S" },
];

export function recurrenceLabel(rec) {
  if (!rec?.is_recurring) return null;
  const base = RECURRENCE_OPTIONS.find(o => o.value === rec.recurrence_pattern)?.label || rec.recurrence_pattern;
  if (rec.recurrence_pattern === "custom" && rec.recurrence_interval) {
    return `Every ${rec.recurrence_interval} days`;
  }
  if (rec.recurrence_days_of_week?.length > 0 && rec.recurrence_pattern === "weekly") {
    return `Weekly · ${rec.recurrence_days_of_week.join(", ")}`;
  }
  return base;
}

export default function RecurrencePanel({ entityType, id, value, onChange, onSave, saving }) {
  const toggleDay = (day) => {
    const days = value.recurrence_days_of_week || [];
    const next = days.includes(day) ? days.filter(d => d !== day) : [...days, day];
    onChange({ ...value, recurrence_days_of_week: next });
  };

  const needsDays = value.recurrence_pattern === "weekly" || value.recurrence_pattern === "biweekly";
  const needsDayOfMonth = value.recurrence_pattern === "monthly";
  const isCustom = value.recurrence_pattern === "custom";

  return (
    <div className="mt-4 pt-4 border-t border-[#1e1e1e]">
      {/* Toggle */}
      <div className="flex items-center gap-2 mb-3">
        <input
          type="checkbox"
          id={`rec-${id}`}
          checked={value.is_recurring}
          onChange={e => onChange({ ...value, is_recurring: e.target.checked })}
          className="accent-[#ff4f1f]"
        />
        <label htmlFor={`rec-${id}`} className="text-xs text-gray-400">
          Recurring {entityType}
        </label>
      </div>

      {value.is_recurring && (
        <div className="flex flex-col gap-2">
          {/* Pattern select */}
          <select
            value={value.recurrence_pattern || "weekly"}
            onChange={e => onChange({ ...value, recurrence_pattern: e.target.value, recurrence_days_of_week: [] })}
            className="bg-[#0d0d0d] border border-[#2a2a2a] text-gray-300 text-xs px-2 py-1.5 w-full"
          >
            {RECURRENCE_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Day-of-week picker */}
          {needsDays && (
            <div className="flex gap-1.5">
              {DAYS.map(d => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleDay(d.value)}
                  className={`w-7 h-7 text-xs font-bold transition-colors ${
                    (value.recurrence_days_of_week || []).includes(d.value)
                      ? "bg-[#ff4f1f] text-white"
                      : "bg-[#1a1a1a] text-gray-500 hover:text-white border border-[#2a2a2a]"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}

          {/* Day of month */}
          {needsDayOfMonth && (
            <input
              type="number"
              min={1} max={31}
              value={value.recurrence_day_of_month || ""}
              onChange={e => onChange({ ...value, recurrence_day_of_month: parseInt(e.target.value) || undefined })}
              placeholder="Day of month (1–31)"
              className="bg-[#0d0d0d] border border-[#2a2a2a] text-gray-300 text-xs px-2 py-1.5 w-full"
            />
          )}

          {/* Custom interval */}
          {isCustom && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Every</span>
              <input
                type="number"
                min={1} max={365}
                value={value.recurrence_interval || 1}
                onChange={e => onChange({ ...value, recurrence_interval: parseInt(e.target.value) || 1 })}
                className="bg-[#0d0d0d] border border-[#2a2a2a] text-gray-300 text-xs px-2 py-1.5 w-16"
              />
              <span className="text-xs text-gray-500">days</span>
            </div>
          )}

          {/* End condition */}
          <div className="flex flex-col gap-1.5 mt-1">
            <p className="text-xs text-gray-600 uppercase tracking-widest">End</p>
            <div className="flex gap-2">
              <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                <input
                  type="radio"
                  name={`end-${id}`}
                  checked={!value.recurrence_end_date && !value.recurrence_count}
                  onChange={() => onChange({ ...value, recurrence_end_date: "", recurrence_count: undefined })}
                  className="accent-[#ff4f1f]"
                />
                Never
              </label>
              <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                <input
                  type="radio"
                  name={`end-${id}`}
                  checked={!!value.recurrence_end_date && !value.recurrence_count}
                  onChange={() => onChange({ ...value, recurrence_end_date: value.recurrence_end_date || "", recurrence_count: undefined })}
                  className="accent-[#ff4f1f]"
                />
                On date
              </label>
              <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                <input
                  type="radio"
                  name={`end-${id}`}
                  checked={!!value.recurrence_count && !value.recurrence_end_date}
                  onChange={() => onChange({ ...value, recurrence_count: value.recurrence_count || 10, recurrence_end_date: "" })}
                  className="accent-[#ff4f1f]"
                />
                After N times
              </label>
            </div>

            {!!value.recurrence_end_date && !value.recurrence_count && (
              <input
                type="date"
                value={value.recurrence_end_date}
                onChange={e => onChange({ ...value, recurrence_end_date: e.target.value })}
                className="bg-[#0d0d0d] border border-[#2a2a2a] text-gray-300 text-xs px-2 py-1.5 w-full"
              />
            )}
            {!!value.recurrence_count && !value.recurrence_end_date && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={value.recurrence_count}
                  onChange={e => onChange({ ...value, recurrence_count: parseInt(e.target.value) || 1 })}
                  className="bg-[#0d0d0d] border border-[#2a2a2a] text-gray-300 text-xs px-2 py-1.5 w-20"
                />
                <span className="text-xs text-gray-500">occurrences</span>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        onClick={onSave}
        disabled={saving}
        className="mt-3 bg-[#ff4f1f] text-white text-xs px-3 py-1.5 tracking-widest uppercase hover:bg-[#e04418] disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save"}
      </button>
    </div>
  );
}