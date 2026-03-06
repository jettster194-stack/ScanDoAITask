import { useState } from "react";
import { CheckSquare, Circle, Trash2, Clock, Tag, RefreshCw, CalendarPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import RecurrencePanel, { recurrenceLabel } from "./RecurrencePanel";
import CalendarPickerModal from "./CalendarPickerModal";

function buildRRule(task) {
  const { recurrence_pattern, recurrence_interval, recurrence_days_of_week,
          recurrence_day_of_month, recurrence_end_date, recurrence_count } = task;
  let freq = "", parts = [];
  switch (recurrence_pattern) {
    case "daily":        freq = "DAILY"; break;
    case "weekdays":     freq = "WEEKLY"; parts.push("BYDAY=MO,TU,WE,TH,FR"); break;
    case "weekly":       freq = "WEEKLY"; break;
    case "biweekly":     freq = "WEEKLY"; parts.push("INTERVAL=2"); break;
    case "monthly":      freq = "MONTHLY"; break;
    case "monthly_last": freq = "MONTHLY"; parts.push("BYDAY=-1MO"); break;
    case "yearly":       freq = "YEARLY"; break;
    case "custom":       freq = "DAILY"; if (recurrence_interval > 1) parts.push(`INTERVAL=${recurrence_interval}`); break;
    default: return "";
  }
  if (recurrence_days_of_week?.length > 0 && (recurrence_pattern === "weekly" || recurrence_pattern === "biweekly")) {
    parts.push(`BYDAY=${recurrence_days_of_week.join(",")}`);
  }
  if (recurrence_day_of_month && recurrence_pattern === "monthly") parts.push(`BYMONTHDAY=${recurrence_day_of_month}`);
  let rrule = `RRULE:FREQ=${freq}`;
  if (parts.length) rrule += ";" + parts.join(";");
  if (recurrence_end_date) rrule += `;UNTIL=${recurrence_end_date.replace(/-/g, "")}T235959Z`;
  else if (recurrence_count) rrule += `;COUNT=${recurrence_count}`;
  return rrule;
}

function downloadIcs(task) {
  const date = task.due_date;
  if (!date) return;
  const dateStr = date.replace(/-/g, "");
  const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Scando//EN",
    "BEGIN:VEVENT",
    `UID:scando-task-${task.id}@scando`,
    `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${dateStr}`,
    `DTEND;VALUE=DATE:${dateStr}`,
    `SUMMARY:✅ ${task.title}`,
    task.description ? `DESCRIPTION:${task.description.replace(/\n/g, "\\n")}` : "",
    task.is_recurring ? buildRRule(task) : "",
    "END:VEVENT",
    "END:VCALENDAR"
  ].filter(Boolean).join("\r\n");

  const blob = new Blob([lines], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${task.title.replace(/\s+/g, "_")}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

const priorityColors = {
  high: "text-red-400 bg-red-950 bg-opacity-40",
  medium: "text-yellow-400 bg-yellow-950 bg-opacity-40",
  low: "text-green-400 bg-green-950 bg-opacity-40",
};

function buildRecurrenceState(task) {
  return {
    is_recurring: task.is_recurring || false,
    recurrence_pattern: task.recurrence_pattern || "weekly",
    recurrence_interval: task.recurrence_interval || 1,
    recurrence_days_of_week: task.recurrence_days_of_week || [],
    recurrence_day_of_month: task.recurrence_day_of_month || undefined,
    recurrence_end_date: task.recurrence_end_date || "",
    recurrence_count: task.recurrence_count || undefined,
  };
}

export default function TaskCard({ task, onStatusChange, onDelete, isPro }) {
  const [showRecurrence, setShowRecurrence] = useState(false);
  const [showCalModal, setShowCalModal] = useState(false);
  const [recurrence, setRecurrence] = useState(buildRecurrenceState(task));
  const [saving, setSaving] = useState(false);
  const [synced, setSynced] = useState(false);
  const [localTask, setLocalTask] = useState(task);
  const isDone = localTask.status === "done";

  const saveRecurrence = async () => {
    setSaving(true);
    await base44.entities.Task.update(localTask.id, recurrence);
    setSaving(false);
    setShowRecurrence(false);
  };

  const label = recurrenceLabel(recurrence);

  return (
    <>
      <div className={`bg-[#111] border p-5 relative group transition-colors ${
        isDone ? "border-[#1e1e1e] opacity-60" : "border-[#1e1e1e] hover:border-[#ff4f1f]"
      }`}>
        <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#ff4f1f] opacity-0 group-hover:opacity-100 transition-opacity" />

        <div className="flex items-start justify-between gap-3 mb-3">
          <button
            onClick={() => onStatusChange(localTask.id, isDone ? "pending" : "done")}
            className={`mt-0.5 shrink-0 transition-colors ${isDone ? "text-[#ff4f1f]" : "text-gray-600 hover:text-[#ff4f1f]"}`}
          >
            {isDone ? <CheckSquare size={18} /> : <Circle size={18} />}
          </button>
          <p className={`text-sm font-medium flex-1 leading-snug ${isDone ? "line-through text-gray-600" : "text-white"}`}>
            {localTask.title}
          </p>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => setShowRecurrence(!showRecurrence)}
              className={`p-1 transition-colors ${recurrence.is_recurring ? "text-[#ff4f1f]" : "text-gray-700 hover:text-[#ff4f1f]"}`}
              title="Set recurrence"
            >
              <RefreshCw size={13} />
            </button>
            <button
              onClick={() => setShowCalModal(true)}
              className={`p-1 transition-colors ${synced ? "text-green-400" : "text-gray-700 hover:text-blue-400"}`}
              title="Add to Calendar"
            >
              <CalendarPlus size={13} />
            </button>
            <button onClick={() => onDelete(localTask.id)} className="p-1 text-gray-700 hover:text-red-400 transition-colors">
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {localTask.description && (
          <p className="text-gray-500 text-xs leading-relaxed mb-3 pl-7">{localTask.description}</p>
        )}

        <div className="flex items-center gap-2 pl-7 flex-wrap">
          {localTask.priority && (
            <span className={`text-xs px-2 py-0.5 tracking-widest uppercase font-medium ${priorityColors[localTask.priority] || priorityColors.medium}`}>
              {localTask.priority}
            </span>
          )}
          {label && (
            <span className="flex items-center gap-1 text-xs text-[#ff4f1f] bg-[#ff4f1f] bg-opacity-10 px-2 py-0.5">
              <RefreshCw size={9} />{label}
            </span>
          )}
          {localTask.category && (
            <span className="flex items-center gap-1 text-xs text-gray-600">
              <Tag size={10} />{localTask.category}
            </span>
          )}
          {localTask.due_date && (
            <span className="flex items-center gap-1 text-xs text-gray-600">
              <Clock size={10} />{localTask.due_date}
            </span>
          )}
          {localTask.calendar_name && (
            <span className="flex items-center gap-1 text-xs text-blue-400 bg-blue-950 bg-opacity-30 px-2 py-0.5">
              <CalendarPlus size={9} />{localTask.calendar_name}
            </span>
          )}
        </div>

        {showRecurrence && (
          <RecurrencePanel
            entityType="task"
            id={localTask.id}
            value={recurrence}
            onChange={setRecurrence}
            onSave={saveRecurrence}
            saving={saving}
          />
        )}
      </div>

      {showCalModal && (
        <CalendarPickerModal
          task={localTask}
          onClose={() => setShowCalModal(false)}
          onSaved={(updated) => {
            setLocalTask(updated);
            setSynced(true);
            setShowCalModal(false);
          }}
        />
      )}
    </>
  );
}