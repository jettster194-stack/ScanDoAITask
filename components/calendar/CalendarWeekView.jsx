import { format, startOfWeek, addDays, isSameDay, parseISO } from "date-fns";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function CalendarWeekView({ currentDate, events, onDropEvent }) {
  const weekStart = startOfWeek(currentDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const eventsOnDay = (day) =>
    events.filter(e => { try { return isSameDay(parseISO(e.date), day); } catch { return false; } });

  const handleDragOver = (e) => e.preventDefault();

  const handleDrop = (e, day, hour) => {
    e.preventDefault();
    const eventId = e.dataTransfer.getData("eventId");
    if (eventId) onDropEvent(eventId, format(day, "yyyy-MM-dd"), `${String(hour).padStart(2, "0")}:00`);
  };

  return (
    <div className="overflow-auto" style={{ maxHeight: "600px" }}>
      {/* Day headers */}
      <div className="grid grid-cols-8 sticky top-0 z-10 bg-[#111]">
        <div className="text-xs text-gray-600 p-2 border-b border-[#1e1e1e]" />
        {days.map(day => (
          <div key={day.toISOString()} className={`text-center p-2 border-b border-l border-[#1e1e1e] text-xs ${isSameDay(day, new Date()) ? "text-[#ff4f1f]" : "text-gray-400"}`}>
            <div className="tracking-widest uppercase">{format(day, "EEE")}</div>
            <div className="font-bold text-base">{format(day, "d")}</div>
          </div>
        ))}
      </div>
      {/* Hour rows */}
      {HOURS.map(hour => (
        <div key={hour} className="grid grid-cols-8 border-b border-[#1a1a1a]">
          <div className="text-[10px] text-gray-700 px-2 py-1 text-right">{hour === 0 ? "12am" : hour < 12 ? `${hour}am` : hour === 12 ? "12pm" : `${hour - 12}pm`}</div>
          {days.map(day => {
            const dayEvs = eventsOnDay(day).filter(ev => {
              if (!ev.time) return hour === 0;
              const evHour = parseInt(ev.time.split(":")[0]);
              return evHour === hour;
            });
            return (
              <div
                key={day.toISOString()}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, day, hour)}
                className="border-l border-[#1a1a1a] min-h-[40px] p-0.5 relative hover:bg-[#1a1a1a] transition-colors"
              >
                {dayEvs.map(ev => (
                  <div
                    key={ev.id}
                    draggable
                    onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.setData("eventId", ev.id); }}
                    className="text-xs bg-[#ff4f1f] bg-opacity-80 text-white px-1 py-0.5 rounded-sm truncate cursor-grab mb-0.5"
                  >
                    {ev.time && <span className="opacity-70">{ev.time} </span>}{ev.title}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}