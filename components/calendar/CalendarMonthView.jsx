import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, parseISO } from "date-fns";
import { useState } from "react";

export default function CalendarMonthView({ currentMonth, events, selectedDay, onSelectDay, onDropEvent }) {
  const [dragOverDay, setDragOverDay] = useState(null);

  const daysInMonth = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const startDayOfWeek = startOfMonth(currentMonth).getDay();

  const eventsOnDay = (day) =>
    events.filter(e => { try { return isSameDay(parseISO(e.date), day); } catch { return false; } });

  const handleDragOver = (e, day) => {
    e.preventDefault();
    setDragOverDay(day.toISOString());
  };

  const handleDrop = (e, day) => {
    e.preventDefault();
    const eventId = e.dataTransfer.getData("eventId");
    if (eventId) onDropEvent(eventId, format(day, "yyyy-MM-dd"));
    setDragOverDay(null);
  };

  return (
    <div>
      <div className="grid grid-cols-7 mb-2">
        {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map(d => (
          <div key={d} className="text-center text-xs text-gray-600 tracking-widest py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startDayOfWeek }).map((_, i) => <div key={`e-${i}`} />)}
        {daysInMonth.map(day => {
          const dayEvents = eventsOnDay(day);
          const isToday = isSameDay(day, new Date());
          const isSelected = selectedDay && isSameDay(day, selectedDay);
          const isDragOver = dragOverDay === day.toISOString();
          return (
            <div
              key={day.toISOString()}
              onClick={() => onSelectDay(isSameDay(day, selectedDay) ? null : day)}
              onDragOver={(e) => handleDragOver(e, day)}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => handleDrop(e, day)}
              className={`min-h-[60px] flex flex-col p-1 cursor-pointer text-xs transition-colors relative ${
                isDragOver ? "bg-[#ff4f1f] bg-opacity-20 border border-[#ff4f1f]" :
                isSelected ? "bg-[#ff4f1f] bg-opacity-20 border border-[#ff4f1f]" :
                isToday ? "bg-[#ff4f1f] bg-opacity-10 border border-[#ff4f1f] border-opacity-40" :
                "hover:bg-[#1a1a1a] border border-transparent"
              }`}
            >
              <span className={`font-medium mb-1 ${isToday ? "text-[#ff4f1f]" : "text-gray-400"}`}>
                {format(day, "d")}
              </span>
              {dayEvents.slice(0, 2).map(ev => (
                <div
                  key={ev.id}
                  draggable
                  onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.setData("eventId", ev.id); }}
                  onClick={(e) => e.stopPropagation()}
                  className="text-xs bg-[#ff4f1f] bg-opacity-80 text-white px-1 py-0.5 mb-0.5 truncate cursor-grab rounded-sm"
                >
                  {ev.title}
                </div>
              ))}
              {dayEvents.length > 2 && (
                <span className="text-[10px] text-gray-500">+{dayEvents.length - 2} more</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}