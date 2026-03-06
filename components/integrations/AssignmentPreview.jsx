import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { CheckSquare, Square, Calendar, Loader2, CheckCircle, Clock, ChevronDown } from "lucide-react";

const today = new Date().toISOString().split("T")[0];

// Default reminders: 1 hour, 3 hours, 1 day before
const DEFAULT_REMINDERS = [60, 180, 1440];

function assignmentKey(a) {
  return a.id || `${a.title}__${a.due_date}__${a.category}`;
}

export default function AssignmentPreview({ assignments, isPro, onDone, onBack, source }) {
  const normalized = assignments.map(a => ({ ...a, _key: assignmentKey(a) }));
  const upcoming = normalized.filter(a => !a.due_date || a.due_date >= today);
  const past = normalized.filter(a => a.due_date && a.due_date < today);

  // Selecting = import as task AND add to Google Calendar
  const [selected, setSelected] = useState(new Set(upcoming.map(a => a._key)));
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState("");
  const [calendars, setCalendars] = useState([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState("primary");
  const [loadingCalendars, setLoadingCalendars] = useState(true);

  useEffect(() => {
    base44.functions.invoke("listGoogleCalendars").then(res => {
      const cals = res.data?.calendars || [];
      setCalendars(cals);
      const primary = cals.find(c => c.primary);
      if (primary) setSelectedCalendarId(primary.id);
    }).catch(() => {}).finally(() => setLoadingCalendars(false));
  }, []);

  const toggle = (key) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === upcoming.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(upcoming.map(a => a._key)));
    }
  };

  const handleImport = async () => {
    setImporting(true);
    const toImport = upcoming.filter(a => selected.has(a._key));

    setProgress("Saving assignments as tasks...");
    const savedTasks = [];
    for (const a of toImport) {
      const task = await base44.entities.Task.create({
        title: a.title,
        description: a.description,
        due_date: a.due_date,
        due_time: a.due_time,
        category: a.category,
        priority: a.priority || "medium",
        status: "pending",
        reminders: DEFAULT_REMINDERS,
        calendar_id: selectedCalendarId
      });
      savedTasks.push(task);
    }

    // Sync all selected tasks to Google Calendar
    if (savedTasks.length > 0) {
      setProgress(`Syncing ${savedTasks.length} assignment${savedTasks.length !== 1 ? "s" : ""} to Google Calendar...`);
      await base44.functions.invoke("autoSyncToCalendar", {
        tasks: savedTasks,
        events: []
      });
    }

    // Send email notification (best-effort)
    try {
      setProgress("Sending email summary...");
      await base44.functions.invoke("sendAssignmentEmail", {
        tasks: savedTasks,
        source: source || "unknown"
      });
    } catch (_) {
      // Gmail not connected — silently skip
    }

    setImporting(false);
    onDone(savedTasks.length);
  };

  if (assignments.length === 0) {
    return (
      <div className="text-center py-10">
        <div className="w-8 h-8 border-2 border-[#ff4f1f] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 text-sm">Fetching your assignments...</p>
      </div>
    );
  }

  const getDueDateColor = (due_date) => {
    if (!due_date) return "text-gray-500";
    const diff = Math.round((new Date(due_date) - new Date()) / 86400000);
    if (diff <= 2) return "text-orange-400";
    if (diff <= 7) return "text-yellow-400";
    return "text-green-400";
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className="text-gray-400 text-xs tracking-widest uppercase">
          {upcoming.length} upcoming — {selected.size} selected
        </p>
        <button onClick={toggleAll} className="text-xs text-[#ff4f1f] hover:underline">
          {selected.size === upcoming.length ? "Deselect All" : "Select All"}
        </button>
      </div>

      {/* Column labels */}
      <div className="flex items-center px-3 gap-3 text-[10px] text-gray-600 uppercase tracking-widest">
        <div className="w-4 shrink-0" />
        <div className="flex-1">Assignment</div>
        <div className="w-20 text-right shrink-0">Due</div>
      </div>

      {/* Assignment list */}
      <div className="flex flex-col gap-1 max-h-80 overflow-y-auto pr-1">
        {upcoming.map(a => {
          const isSelected = selected.has(a._key);
          return (
            <div
              key={a._key}
              className={`flex items-center gap-3 p-3 border transition-colors cursor-pointer ${
                isSelected ? "border-[#ff4f1f] bg-[#0d0d0d]" : "border-[#1e1e1e] bg-[#0d0d0d] opacity-50"
              }`}
              onClick={() => toggle(a._key)}
            >
              <div className="shrink-0">
                {isSelected
                  ? <CheckSquare size={14} className="text-[#ff4f1f]" />
                  : <Square size={14} className="text-gray-600" />
                }
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{a.title}</p>
                {a.category && <p className="text-gray-600 text-xs truncate">{a.category}</p>}
              </div>

              {a.due_date && (
                <div className={`flex items-center gap-1 text-xs shrink-0 w-20 justify-end ${getDueDateColor(a.due_date)}`}>
                  <Calendar size={11} />
                  {a.due_date}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Calendar picker */}
      {calendars.length > 0 && (
        <div className="flex items-center gap-3 border border-[#1e1e1e] p-3">
          <Calendar size={12} className="text-[#ff4f1f] shrink-0" />
          <span className="text-xs text-gray-500 uppercase tracking-widest shrink-0">Add to:</span>
          <div className="relative flex-1">
            <select
              value={selectedCalendarId}
              onChange={e => setSelectedCalendarId(e.target.value)}
              className="w-full appearance-none bg-transparent text-white text-xs border border-[#2a2a2a] px-3 py-1.5 pr-7 focus:outline-none focus:border-[#ff4f1f] cursor-pointer"
            >
              {calendars.map(cal => (
                <option key={cal.id} value={cal.id} style={{ background: "#111" }}>
                  {cal.summary}{cal.primary ? " (Primary)" : ""}
                </option>
              ))}
            </select>
            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>
        </div>
      )}

      {/* Reminder info */}
      <div className="text-xs text-gray-600 px-1">
        Reminders: 1 hour, 3 hours, and 1 day before each assignment
      </div>

      {past.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-gray-600 border border-[#1e1e1e] p-3">
          <Clock size={12} className="text-gray-500 shrink-0" />
          <span>{past.length} past assignment{past.length > 1 ? "s" : ""} were skipped (already overdue)</span>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          disabled={importing}
          className="border border-[#2a2a2a] text-gray-500 text-xs px-5 py-3 hover:border-[#ff4f1f] hover:text-white transition-colors tracking-widest uppercase"
        >
          Back
        </button>
        <button
          onClick={handleImport}
          disabled={importing || selected.size === 0}
          className="flex-1 flex items-center justify-center gap-2 bg-[#ff4f1f] text-white text-xs py-3 tracking-widest uppercase hover:bg-[#e04418] transition-colors font-semibold disabled:opacity-50"
        >
          {importing ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              {progress}
            </>
          ) : (
            <>
              <CheckCircle size={13} />
              Import {selected.size} Assignment{selected.size !== 1 ? "s" : ""} + Sync to Calendar
            </>
          )}
        </button>
      </div>
    </div>
  );
}