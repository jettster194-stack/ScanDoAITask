import { format, parseISO, isSameDay } from "date-fns";
import { Calendar as CalIcon, Clock, MapPin, Trash2 } from "lucide-react";

export default function CalendarSidePanel({ selectedDay, events, onDelete, loading }) {
  const selectedDayEvents = selectedDay
    ? events.filter(e => { try { return isSameDay(parseISO(e.date), selectedDay); } catch { return false; } })
    : [];

  const upcoming = events
    .filter(e => { try { return parseISO(e.date) >= new Date(); } catch { return false; } })
    .sort((a, b) => (a.date > b.date ? 1 : -1))
    .slice(0, 8);

  return (
    <div className="bg-[#111] border border-[#1e1e1e] p-6 overflow-auto" style={{ maxHeight: "680px" }}>
      {selectedDay ? (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <CalIcon size={16} className="text-[#ff4f1f]" />
            <h3 className="text-white font-semibold">{format(selectedDay, "MMMM d, yyyy")}</h3>
          </div>
          {selectedDayEvents.length === 0 ? (
            <p className="text-gray-600 text-sm">No events on this day.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {selectedDayEvents.map(event => (
                <EventCard key={event.id} event={event} onDelete={onDelete} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <h3 className="text-white font-semibold mb-6 flex items-center gap-2">
            <CalIcon size={16} className="text-[#ff4f1f]" />
            Upcoming Events
          </h3>
          {loading ? (
            <p className="text-gray-600 text-sm">Loading...</p>
          ) : upcoming.length === 0 ? (
            <p className="text-gray-600 text-sm">No events yet. Scan a document to extract events.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {upcoming.map(event => (
                <div key={event.id} className="border border-[#1e1e1e] p-3 hover:border-[#ff4f1f] transition-colors group relative">
                  <div className="flex justify-between items-start">
                    <p className="text-white text-xs font-medium">{event.title}</p>
                    <button onClick={() => onDelete(event.id)} className="text-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <p className="text-[#ff4f1f] text-xs mt-1">{event.date}{event.time ? ` · ${event.time}` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EventCard({ event, onDelete }) {
  return (
    <div className="border border-[#2a2a2a] p-4 relative group">
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#ff4f1f]" />
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-white text-sm font-medium">{event.title}</p>
        <button onClick={() => onDelete(event.id)} className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
          <Trash2 size={12} />
        </button>
      </div>
      {event.description && <p className="text-gray-500 text-xs mb-2">{event.description}</p>}
      {event.time && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Clock size={10} className="text-[#ff4f1f]" />
          <span>{event.time}</span>
          {event.duration_minutes && <span>({event.duration_minutes}m)</span>}
        </div>
      )}
      {event.location && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1">
          <MapPin size={10} className="text-[#ff4f1f]" />
          <span>{event.location}</span>
        </div>
      )}
    </div>
  );
}