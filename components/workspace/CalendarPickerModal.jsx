import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { X, Calendar, Clock, Bell, Loader2, Check } from "lucide-react";

const REMINDER_OPTIONS = [
  { label: "At time of event", value: 0 },
  { label: "15 minutes before", value: 15 },
  { label: "30 minutes before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "2 hours before", value: 120 },
  { label: "3 hours before", value: 180 },
  { label: "12 hours before", value: 720 },
  { label: "1 day before", value: 1440 },
  { label: "2 days before", value: 2880 },
  { label: "3 days before", value: 4320 },
  { label: "1 week before", value: 10080 },
];

export default function CalendarPickerModal({ task, onClose, onSaved }) {
  const [calendars, setCalendars] = useState([]);
  const [loadingCals, setLoadingCals] = useState(true);
  const [calError, setCalError] = useState(null);

  // Editable fields
  const [title, setTitle] = useState(task.title || "");
  const [description, setDescription] = useState(task.description || "");
  const [dueDate, setDueDate] = useState(task.due_date || "");
  const [dueTime, setDueTime] = useState(task.due_time || "");
  const [selectedCalId, setSelectedCalId] = useState(task.calendar_id || "primary");
  const [selectedCalName, setSelectedCalName] = useState(task.calendar_name || "Primary Calendar");
  const [reminders, setReminders] = useState(task.reminders || [1440]); // default: 1 day before

  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    base44.functions.invoke("listGoogleCalendars", {})
      .then(res => {
        setCalendars(res.data?.calendars || []);
        setLoadingCals(false);
      })
      .catch(() => {
        setCalError("Could not load calendars. Using primary.");
        setLoadingCals(false);
      });
  }, []);

  const toggleReminder = (val) => {
    setReminders(prev =>
      prev.includes(val) ? prev.filter(r => r !== val) : [...prev, val]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    // Save updated task details
    const updates = { title, description, due_date: dueDate, due_time: dueTime, calendar_id: selectedCalId, calendar_name: selectedCalName, reminders };
    await base44.entities.Task.update(task.id, updates);
    setSaving(false);
    onSaved({ ...task, ...updates });
  };

  const handleSyncAndClose = async () => {
    setSyncing(true);
    const updates = { title, description, due_date: dueDate, due_time: dueTime, calendar_id: selectedCalId, calendar_name: selectedCalName, reminders };
    await base44.entities.Task.update(task.id, updates);
    const updatedTask = { ...task, ...updates };
    try {
      await base44.functions.invoke("autoSyncToCalendar", { tasks: [updatedTask], events: [] });
    } catch {
      // fallback handled in parent
    }
    setDone(true);
    setSyncing(false);
    setTimeout(() => { onSaved(updatedTask); onClose(); }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 px-4">
      <div className="bg-[#111] border border-[#2a2a2a] w-full max-w-md relative overflow-y-auto max-h-[90vh]">
        {/* Corner accent */}
        <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[#ff4f1f]" />
        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[#ff4f1f]" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e1e1e]">
          <p className="text-xs tracking-[0.25em] text-[#ff4f1f] uppercase font-semibold">Sync to Calendar</p>
          <button onClick={onClose} className="text-gray-600 hover:text-white transition-colors"><X size={16} /></button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Title */}
          <div>
            <label className="text-xs text-gray-500 tracking-widest uppercase mb-1 block">Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full bg-[#0d0d0d] border border-[#2a2a2a] text-white text-sm px-3 py-2 outline-none focus:border-[#ff4f1f] transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-gray-500 tracking-widest uppercase mb-1 block">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              className="w-full bg-[#0d0d0d] border border-[#2a2a2a] text-white text-sm px-3 py-2 outline-none focus:border-[#ff4f1f] transition-colors resize-none"
            />
          </div>

          {/* Date + Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase mb-1 block flex items-center gap-1"><Calendar size={10} /> Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full bg-[#0d0d0d] border border-[#2a2a2a] text-white text-sm px-3 py-2 outline-none focus:border-[#ff4f1f] transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 tracking-widest uppercase mb-1 block flex items-center gap-1"><Clock size={10} /> Time (optional)</label>
              <input
                type="time"
                value={dueTime}
                onChange={e => setDueTime(e.target.value)}
                className="w-full bg-[#0d0d0d] border border-[#2a2a2a] text-white text-sm px-3 py-2 outline-none focus:border-[#ff4f1f] transition-colors"
              />
            </div>
          </div>

          {/* Calendar picker */}
          <div>
            <label className="text-xs text-gray-500 tracking-widest uppercase mb-2 block flex items-center gap-1"><Calendar size={10} /> Calendar</label>
            {loadingCals ? (
              <div className="flex items-center gap-2 text-xs text-gray-500"><Loader2 size={12} className="animate-spin" /> Loading calendars…</div>
            ) : calError ? (
              <p className="text-xs text-gray-600">{calError}</p>
            ) : (
              <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                {calendars.map(cal => (
                  <button
                    key={cal.id}
                    onClick={() => { setSelectedCalId(cal.id); setSelectedCalName(cal.summary); }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-left text-sm border transition-colors ${
                      selectedCalId === cal.id
                        ? "border-[#ff4f1f] bg-[#ff4f1f] bg-opacity-10 text-white"
                        : "border-[#1e1e1e] text-gray-400 hover:border-[#2a2a2a] hover:text-white"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ background: cal.backgroundColor || "#ff4f1f" }}
                    />
                    <span className="flex-1 truncate">{cal.summary}</span>
                    {selectedCalId === cal.id && <Check size={12} className="text-[#ff4f1f] shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reminders */}
          <div>
            <label className="text-xs text-gray-500 tracking-widest uppercase mb-2 block flex items-center gap-1"><Bell size={10} /> Reminders</label>
            <div className="grid grid-cols-2 gap-1">
              {REMINDER_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => toggleReminder(opt.value)}
                  className={`px-2 py-1.5 text-xs text-left border transition-colors ${
                    reminders.includes(opt.value)
                      ? "border-[#ff4f1f] bg-[#ff4f1f] bg-opacity-10 text-[#ff4f1f]"
                      : "border-[#1e1e1e] text-gray-500 hover:border-[#2a2a2a] hover:text-white"
                  }`}
                >
                  {reminders.includes(opt.value) && <Check size={9} className="inline mr-1" />}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 border-t border-[#1e1e1e] flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving || syncing}
            className="flex-1 border border-[#2a2a2a] text-gray-400 text-xs py-2.5 tracking-widest uppercase hover:border-[#ff4f1f] hover:text-white transition-colors"
          >
            {saving ? <Loader2 size={12} className="animate-spin mx-auto" /> : "Save Only"}
          </button>
          <button
            onClick={handleSyncAndClose}
            disabled={saving || syncing || !dueDate || done}
            className={`flex-1 text-xs py-2.5 tracking-widest uppercase transition-colors ${
              done
                ? "bg-green-600 text-white"
                : "bg-[#ff4f1f] text-white hover:bg-[#e04418] disabled:opacity-40"
            }`}
          >
            {done ? "Synced ✓" : syncing ? <Loader2 size={12} className="animate-spin mx-auto" /> : "Save & Sync"}
          </button>
        </div>
      </div>
    </div>
  );
}