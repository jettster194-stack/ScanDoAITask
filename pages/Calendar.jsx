import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { ChevronLeft, ChevronRight, Calendar as CalIcon, LayoutGrid, List, Filter, Trash2 } from "lucide-react";
import { format, addMonths, subMonths, addWeeks, subWeeks, addDays, subDays, parseISO } from "date-fns";
import CalendarMonthView from "../components/calendar/CalendarMonthView";
import CalendarWeekView from "../components/calendar/CalendarWeekView";
import CalendarDayView from "../components/calendar/CalendarDayView";
import CalendarSidePanel from "../components/calendar/CalendarSidePanel";

const VIEWS = ["Month", "Week", "Day"];

export default function Calendar() {
  const [view, setView] = useState("Month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    base44.entities.CalendarEvent.list("-date").then(data => {
      setAllEvents(data);
      setEvents(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    let filtered = allEvents;
    if (categoryFilter !== "all") {
      filtered = filtered.filter(e => (e.calendar_source || "other") === categoryFilter);
    }
    setEvents(filtered);
  }, [categoryFilter, allEvents]);

  const handleDeleteEvent = async (eventId) => {
    await base44.entities.CalendarEvent.delete(eventId);
    setAllEvents(prev => prev.filter(e => e.id !== eventId));
  };

  const handleClearAll = async () => {
    if (!window.confirm("Delete all calendar events? This cannot be undone.")) return;
    for (const e of allEvents) {
      await base44.entities.CalendarEvent.delete(e.id);
    }
    setAllEvents([]);
  };

  const handleDropEvent = async (eventId, newDate, newTime) => {
    const update = { date: newDate };
    if (newTime) update.time = newTime;
    await base44.entities.CalendarEvent.update(eventId, update);
    setAllEvents(prev => prev.map(e => e.id === eventId ? { ...e, ...update } : e));
  };

  const navigatePrev = () => {
    if (view === "Month") setCurrentDate(subMonths(currentDate, 1));
    else if (view === "Week") setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 1));
  };

  const navigateNext = () => {
    if (view === "Month") setCurrentDate(addMonths(currentDate, 1));
    else if (view === "Week") setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  const formatHeader = () => {
    if (view === "Month") return format(currentDate, "MMMM yyyy").toUpperCase();
    if (view === "Week") return `Week of ${format(currentDate, "MMM d, yyyy")}`.toUpperCase();
    return format(currentDate, "EEEE, MMMM d yyyy").toUpperCase();
  };

  const categories = [...new Set(allEvents.map(e => e.calendar_source || "other").filter(Boolean))];

  return (
    <div className="min-h-screen bg-[#0d0d0d] pt-24 px-6 pb-16">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs tracking-[0.3em] text-[#ff4f1f] uppercase mb-2">CALENDAR</p>
          <h1 className="bebas text-white leading-none" style={{ fontSize: "clamp(3rem, 7vw, 5rem)" }}>
            Your <span className="text-[#ff4f1f]">Schedule.</span>
          </h1>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          {/* Nav */}
          <div className="flex items-center gap-3">
            <button onClick={navigatePrev} className="w-8 h-8 border border-[#2a2a2a] flex items-center justify-center text-gray-400 hover:border-[#ff4f1f] hover:text-white transition-colors">
              <ChevronLeft size={14} />
            </button>
            <h2 className="bebas text-white text-xl tracking-widest min-w-[200px] text-center">{formatHeader()}</h2>
            <button onClick={navigateNext} className="w-8 h-8 border border-[#2a2a2a] flex items-center justify-center text-gray-400 hover:border-[#ff4f1f] hover:text-white transition-colors">
              <ChevronRight size={14} />
            </button>
            <button onClick={() => setCurrentDate(new Date())} className="text-xs text-[#ff4f1f] border border-[#ff4f1f] border-opacity-40 px-3 py-1 hover:bg-[#ff4f1f] hover:bg-opacity-10 transition-colors tracking-widest">
              TODAY
            </button>
            {allEvents.length > 0 && (
              <button onClick={handleClearAll} className="flex items-center gap-1.5 text-xs text-gray-500 border border-[#2a2a2a] px-3 py-1 hover:border-red-500 hover:text-red-400 transition-colors tracking-widest">
                <Trash2 size={11} /> CLEAR ALL
              </button>
            )}
          </div>

          {/* View switcher + filter */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 border tracking-widest transition-colors ${showFilters ? "border-[#ff4f1f] text-[#ff4f1f]" : "border-[#2a2a2a] text-gray-500 hover:text-white"}`}
            >
              <Filter size={11} /> FILTER
            </button>
            <div className="flex border border-[#2a2a2a]">
              {VIEWS.map(v => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 text-xs tracking-widest uppercase transition-colors ${view === v ? "bg-[#ff4f1f] text-white" : "text-gray-500 hover:text-white"}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filter bar */}
        {showFilters && categories.length > 0 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-xs text-gray-600 tracking-widest">SOURCE:</span>
            {["all", ...categories].map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`text-xs px-3 py-1 border tracking-widest uppercase transition-colors ${categoryFilter === cat ? "bg-[#ff4f1f] border-[#ff4f1f] text-white" : "border-[#2a2a2a] text-gray-500 hover:text-white"}`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Main layout */}
        <div className={`grid gap-6 ${view === "Month" ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          <div className={`bg-[#111] border border-[#1e1e1e] p-4 ${view === "Month" ? "lg:col-span-2" : "lg:col-span-3"}`}>
            {view === "Month" && (
              <CalendarMonthView
                currentMonth={currentDate}
                events={events}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                onDropEvent={handleDropEvent}
              />
            )}
            {view === "Week" && (
              <CalendarWeekView
                currentDate={currentDate}
                events={events}
                onDropEvent={handleDropEvent}
              />
            )}
            {view === "Day" && (
              <CalendarDayView
                currentDate={currentDate}
                events={events}
                onDropEvent={handleDropEvent}
              />
            )}
          </div>

          <div className="lg:col-span-1">
            <CalendarSidePanel
              selectedDay={view === "Month" ? selectedDay : null}
              events={events}
              onDelete={handleDeleteEvent}
              loading={loading}
            />
          </div>
        </div>
      </div>
    </div>
  );
}