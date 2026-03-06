import { useState } from "react";
import { Calendar, Clock, MapPin, Trash2, RefreshCw, ExternalLink, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";
import RecurrencePanel, { recurrenceLabel } from "./RecurrencePanel";

function buildRecurrenceState(event) {
  return {
    is_recurring: event.is_recurring || false,
    recurrence_pattern: event.recurrence_pattern || "weekly",
    recurrence_interval: event.recurrence_interval || 1,
    recurrence_days_of_week: event.recurrence_days_of_week || [],
    recurrence_day_of_month: event.recurrence_day_of_month || undefined,
    recurrence_end_date: event.recurrence_end_date || "",
    recurrence_count: event.recurrence_count || undefined,
  };
}

export default function EventCard({ event, onDelete, isPro }) {
  const [showRecurrence, setShowRecurrence] = useState(false);
  const [recurrence, setRecurrence] = useState(buildRecurrenceState(event));
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(!!event.google_calendar_event_id);
  const [exportError, setExportError] = useState(null);

  const saveRecurrence = async () => {
    setSaving(true);
    await base44.entities.CalendarEvent.update(event.id, recurrence);
    setSaving(false);
    setShowRecurrence(false);
  };

  const exportToGoogle = async () => {
    if (!isPro) {
      alert("Google Calendar export is a Pro feature. Upgrade to Pro to unlock it!");
      return;
    }
    setExporting(true);
    setExportError(null);
    const mergedEvent = { ...event, ...recurrence };
    const res = await base44.functions.invoke("exportToGoogleCalendar", { event: mergedEvent });
    if (res.data?.success) {
      setExported(true);
    } else {
      setExportError(res.data?.error || "Unknown error");
    }
    setExporting(false);
  };

  const label = recurrenceLabel(recurrence);

  return (
    <div className="bg-[#111] border border-[#1e1e1e] p-5 relative group hover:border-[#ff4f1f] transition-colors">
      <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#ff4f1f] opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="flex items-start justify-between gap-3 mb-3">
        <Calendar size={16} className="text-[#ff4f1f] mt-0.5 shrink-0" />
        <p className="text-white text-sm font-medium flex-1 leading-snug">{event.title}</p>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setShowRecurrence(!showRecurrence)}
            className={`p-1 transition-colors ${recurrence.is_recurring ? "text-[#ff4f1f]" : "text-gray-700 hover:text-[#ff4f1f]"}`}
            title="Set recurrence"
          >
            <RefreshCw size={13} />
          </button>
          <button onClick={() => onDelete(event.id)} className="p-1 text-gray-700 hover:text-red-400 transition-colors">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {event.description && (
        <p className="text-gray-500 text-xs leading-relaxed mb-3 pl-6">{event.description}</p>
      )}

      <div className="flex flex-col gap-1.5 pl-6">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Calendar size={10} className="text-[#ff4f1f]" />
          <span>{event.date}</span>
          {event.time && <><Clock size={10} className="text-[#ff4f1f] ml-1" /><span>{event.time}</span></>}
        </div>
        {event.location && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <MapPin size={10} className="text-[#ff4f1f]" /><span>{event.location}</span>
          </div>
        )}
        {label && (
          <div className="flex items-center gap-2 text-xs text-[#ff4f1f]">
            <RefreshCw size={10} /><span>{label}</span>
          </div>
        )}
      </div>

      {/* Export to Google Calendar */}
      <div className="mt-3 pl-6 flex flex-col gap-1">
        <button
          onClick={exportToGoogle}
          disabled={exporting || exported}
          className={`flex items-center gap-2 text-xs px-3 py-1.5 border transition-colors w-fit ${
            exported
              ? "border-green-700 text-green-500 cursor-default"
              : isPro
              ? "border-[#2a2a2a] text-gray-500 hover:border-[#ff4f1f] hover:text-white"
              : "border-[#1e1e1e] text-gray-700 cursor-not-allowed"
          }`}
        >
          {exported
            ? <><Check size={11} />Saved to Google</>
            : exporting
            ? "Exporting..."
            : <><ExternalLink size={11} />Add to Google Calendar {!isPro && "🔒"}</>
          }
        </button>
        {exportError && <p className="text-red-400 text-xs">{exportError}</p>}
      </div>

      {showRecurrence && (
        <RecurrencePanel
          entityType="event"
          id={event.id}
          value={recurrence}
          onChange={setRecurrence}
          onSave={saveRecurrence}
          saving={saving}
        />
      )}
    </div>
  );
}