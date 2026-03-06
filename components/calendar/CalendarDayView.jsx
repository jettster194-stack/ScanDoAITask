import { format, isSameDay, parseISO } from "date-fns";
import { Clock, MapPin } from "lucide-react";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function CalendarDayView({ currentDate, events, onDropEvent }) {
  const dayEvents = events.filter(e => { try { return isSameDay(parseISO(e.date), currentDate); } catch { return false; } });

  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e, hour) => {
    e.preventDefault();
    const eventId = e.dataTransfer.getData("eventId");
    if (eventId) onDropEvent(eventId, format(currentDate, "yyyy-MM-dd"), `${String(hour).padStart(2, "0")}:00`);
  };

  return (
    <div className="overflow-auto" style={{ maxHeight: "600px" }}>
      <div className="text-center py-3 border-b border-[#1e1e1e]">
        <span className="text-[#ff4f1f] font-bold text-lg">{format(currentDate, "EEEE")}</span>
        <span className="text-gray-400 ml-2">{format(currentDate, "MMMM d, yyyy")}</span>
      </div>
      {HOURS.map(hour => {
        const hourEvs = dayEvents.filter(ev => {
          if (!ev.time) return hour === 0;
          return parseInt(ev.time.split(":")[0]) === hour;
        });
        return (
          <div
            key={hour}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, hour)}
            className="flex border-b border-[#1a1a1a] min-h-[48px] hover:bg-[#141414] transition-colors"
          >
            <div className="w-16 shrink-0 text-[10px] text-gray-700 px-2 py-2 text-right">
              {hour === 0 ? "12am" : hour < 12 ? `${hour}am` : hour === 12 ? "12pm" : `${hour - 12}pm`}
            </div>
            <div className="flex-1 border-l border-[#1a1a1a] p-1 space-y-1">
              {hourEvs.map(ev => (
                <div
                  key={ev.id}
                  draggable
                  onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.setData("eventId", ev.id); }}
                  className="bg-[#ff4f1f] bg-opacity-15 border border-[#ff4f1f] border-opacity-40 p-2 cursor-grab"
                >
                  <p className="text-white text-xs font-semibold">{ev.title}</p>
                  {ev.time && (
                    <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-0.5">
                      <Clock size={9} className="text-[#ff4f1f]" />{ev.time}{ev.duration_minutes ? ` · ${ev.duration_minutes}m` : ""}
                    </div>
                  )}
                  {ev.location && (
                    <div className="flex items-center gap-1 text-[10px] text-gray-400">
                      <MapPin size={9} className="text-[#ff4f1f]" />{ev.location}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}