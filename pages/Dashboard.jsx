import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import {
  CheckSquare, AlertTriangle, Clock, RefreshCw,
  Filter, ArrowUpDown, ScanLine, Settings2, TrendingUp, Trash2
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import StatCard from "../components/dashboard/StatCard";
import PriorityChart from "../components/dashboard/PriorityChart";
import CategoryChart from "../components/dashboard/CategoryChart";
import TaskProgressBar from "../components/dashboard/TaskProgressBar";
import TaskDashboardList from "../components/dashboard/TaskDashboardList";
import WidgetCustomizer, { DEFAULT_WIDGETS } from "../components/dashboard/WidgetCustomizer";

const SORT_OPTIONS = [
  { value: "due_asc", label: "Due Date ↑" },
  { value: "due_desc", label: "Due Date ↓" },
  { value: "priority", label: "Priority" },
  { value: "status", label: "Status" },
];

const STORAGE_KEY = "scando_dashboard_widgets";

function sortTasks(tasks, sort) {
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const statusOrder = { in_progress: 0, pending: 1, done: 2 };
  return [...tasks].sort((a, b) => {
    if (sort === "due_asc") return (a.due_date || "9999") < (b.due_date || "9999") ? -1 : 1;
    if (sort === "due_desc") return (a.due_date || "") > (b.due_date || "") ? -1 : 1;
    if (sort === "priority") return (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1);
    if (sort === "status") return (statusOrder[a.status] ?? 1) - (statusOrder[b.status] ?? 1);
    return 0;
  });
}

function loadWidgets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const ids = parsed.map(w => w.id);
      const missing = DEFAULT_WIDGETS.filter(w => !ids.includes(w.id));
      return [...parsed, ...missing];
    }
  } catch {}
  return DEFAULT_WIDGETS;
}

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("due_asc");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [widgets, setWidgets] = useState(loadWidgets);
  const [selected, setSelected] = useState(new Set());

  useEffect(() => {
    base44.entities.Task.list("-created_date", 200).then(data => {
      setTasks(data);
      setLoading(false);
    });
  }, []);

  const handleWidgetsChange = (updated) => {
    setWidgets(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const handleStatusChange = async (taskId, newStatus) => {
    await base44.entities.Task.update(taskId, { status: newStatus });
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
  };

  const handleClearAll = async () => {
    if (!window.confirm(`Delete all ${tasks.length} tasks? This cannot be undone.`)) return;
    await Promise.all(tasks.map(t => base44.entities.Task.delete(t.id)));
    setTasks([]);
    setSelected(new Set());
  };

  const handleClearSelected = async () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} selected task(s)?`)) return;
    await Promise.all([...selected].map(id => base44.entities.Task.delete(id)));
    setTasks(prev => prev.filter(t => !selected.has(t.id)));
    setSelected(new Set());
  };

  const toggleSelect = (taskId) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(taskId) ? next.delete(taskId) : next.add(taskId);
      return next;
    });
  };

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const overdue = tasks.filter(t => t.due_date && new Date(t.due_date) < today && t.status !== "done");
  const upcoming = tasks.filter(t => {
    if (!t.due_date || t.status === "done") return false;
    const diff = Math.round((new Date(t.due_date) - today) / 86400000);
    return diff >= 0 && diff <= 7;
  });
  const recurring = tasks.filter(t => t.is_recurring);
  const done = tasks.filter(t => t.status === "done");

  let filtered = tasks;
  if (filter === "overdue") filtered = overdue;
  else if (filter === "upcoming") filtered = upcoming;
  else if (filter === "recurring") filtered = recurring;
  else if (filter === "done") filtered = done;
  else if (filter === "pending") filtered = tasks.filter(t => t.status === "pending");
  else if (filter === "in_progress") filtered = tasks.filter(t => t.status === "in_progress");
  if (priorityFilter !== "all") filtered = filtered.filter(t => t.priority === priorityFilter);
  const sorted = sortTasks(filtered, sort);

  const filterTabs = [
    { key: "all", label: "All", count: tasks.length },
    { key: "overdue", label: "Overdue", count: overdue.length, alert: true },
    { key: "upcoming", label: "This Week", count: upcoming.length },
    { key: "pending", label: "Pending", count: tasks.filter(t => t.status === "pending").length },
    { key: "in_progress", label: "In Progress", count: tasks.filter(t => t.status === "in_progress").length },
    { key: "recurring", label: "Recurring", count: recurring.length },
    { key: "done", label: "Done", count: done.length },
  ];

  const isVisible = (id) => widgets.find(w => w.id === id)?.visible !== false;
  const doneCount = done.length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#0d0d0d] pt-24 px-4 md:px-8 pb-16">
      <div className="max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="mb-8 flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs tracking-[0.3em] text-[#ff4f1f] uppercase mb-1">TASK DASHBOARD</p>
            <h1 className="bebas text-white leading-none" style={{ fontSize: "clamp(2.2rem, 5vw, 3.5rem)" }}>
              Mission <span className="text-[#ff4f1f]">Control.</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {selected.size > 0 && (
              <button
                onClick={handleClearSelected}
                className="flex items-center gap-2 border border-red-800 text-red-400 text-xs px-4 py-2 tracking-widest uppercase hover:bg-red-950 hover:bg-opacity-40 transition-colors"
              >
                <Trash2 size={12} /> Clear Selected ({selected.size})
              </button>
            )}
            <button
              onClick={handleClearAll}
              className="flex items-center gap-2 border border-[#2a2a2a] text-gray-500 text-xs px-4 py-2 tracking-widest uppercase hover:border-red-800 hover:text-red-400 transition-colors"
            >
              <Trash2 size={12} /> Clear All
            </button>
            <button
              onClick={() => setShowCustomizer(true)}
              className="flex items-center gap-2 border border-[#2a2a2a] text-gray-400 text-xs px-4 py-2 tracking-widest uppercase hover:border-[#ff4f1f] hover:text-white transition-colors"
            >
              <Settings2 size={12} /> Customize
            </button>
            <Link
              to={createPageUrl("Workspace")}
              className="flex items-center gap-2 bg-[#ff4f1f] text-white text-xs px-4 py-2 tracking-widest uppercase hover:bg-[#e04418] transition-colors"
            >
              <ScanLine size={12} /> New Scan
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="w-8 h-8 border-2 border-[#ff4f1f] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid lg:grid-cols-[300px_1fr] gap-6">

            {/* ── LEFT SIDEBAR ── */}
            <aside className="flex flex-col gap-4">

              {/* Overall progress */}
              {isVisible("progress") && (
                <div className="bg-[#111] border border-[#1e1e1e] p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp size={13} className="text-[#ff4f1f]" />
                    <span className="text-xs text-gray-400 tracking-widest uppercase">Overall Progress</span>
                  </div>
                  <div className="flex items-end gap-2 mb-3">
                    <span className="bebas text-4xl text-white">{pct}%</span>
                    <span className="text-gray-600 text-xs mb-1">complete</span>
                  </div>
                  <div className="w-full bg-[#1e1e1e] h-1.5 mb-3">
                    <div className="bg-[#ff4f1f] h-1.5 transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Done", value: done.length, color: "text-green-400" },
                      { label: "Active", value: tasks.filter(t => t.status === "in_progress").length, color: "text-yellow-400" },
                      { label: "Pending", value: tasks.filter(t => t.status === "pending").length, color: "text-gray-400" },
                    ].map(s => (
                      <div key={s.label} className="bg-[#0d0d0d] border border-[#1e1e1e] p-2">
                        <div className={`font-bold text-lg ${s.color}`}>{s.value}</div>
                        <div className="text-gray-600 text-[10px] tracking-widest uppercase">{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick stat cards */}
              {isVisible("stats") && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#111] border border-[#1e1e1e] p-4">
                    <CheckSquare size={14} className="text-[#ff4f1f] mb-2" />
                    <div className="text-2xl font-bold text-white">{tasks.length}</div>
                    <div className="text-[10px] text-gray-600 tracking-widest uppercase mt-0.5">Total</div>
                  </div>
                  <div className={`bg-[#111] border p-4 ${overdue.length > 0 ? "border-red-900" : "border-[#1e1e1e]"}`}>
                    <AlertTriangle size={14} className={`mb-2 ${overdue.length > 0 ? "text-red-400" : "text-gray-600"}`} />
                    <div className={`text-2xl font-bold ${overdue.length > 0 ? "text-red-400" : "text-white"}`}>{overdue.length}</div>
                    <div className="text-[10px] text-gray-600 tracking-widest uppercase mt-0.5">Overdue</div>
                  </div>
                  <div className="bg-[#111] border border-[#1e1e1e] p-4">
                    <Clock size={14} className="text-yellow-400 mb-2" />
                    <div className="text-2xl font-bold text-yellow-400">{upcoming.length}</div>
                    <div className="text-[10px] text-gray-600 tracking-widest uppercase mt-0.5">This Week</div>
                  </div>
                  <div className="bg-[#111] border border-[#1e1e1e] p-4">
                    <RefreshCw size={14} className="text-blue-400 mb-2" />
                    <div className="text-2xl font-bold text-white">{recurring.length}</div>
                    <div className="text-[10px] text-gray-600 tracking-widest uppercase mt-0.5">Recurring</div>
                  </div>
                </div>
              )}

              {/* Priority breakdown */}
              {isVisible("priority") && (
                <div className="bg-[#111] border border-[#1e1e1e] p-5">
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mb-3">By Priority</p>
                  <PriorityChart tasks={tasks} />
                </div>
              )}

              {/* Category breakdown */}
              {isVisible("category") && (
                <div className="bg-[#111] border border-[#1e1e1e] p-5">
                  <p className="text-[10px] text-gray-500 tracking-widest uppercase mb-3">By Category</p>
                  <CategoryChart tasks={tasks} />
                </div>
              )}
            </aside>

            {/* ── MAIN CONTENT ── */}
            <main className="flex flex-col gap-4 min-w-0">

              {/* Overdue alert */}
              {isVisible("overdue_alert") && overdue.length > 0 && (
                <div className="border border-red-900 bg-red-950 bg-opacity-20 p-4 flex items-center gap-3">
                  <AlertTriangle size={14} className="text-red-400 shrink-0" />
                  <p className="text-red-400 text-sm">
                    <span className="font-semibold">{overdue.length} overdue task{overdue.length > 1 ? "s" : ""}</span> — tackle these first.
                  </p>
                  <button
                    onClick={() => setFilter("overdue")}
                    className="ml-auto text-xs text-red-400 border border-red-900 px-3 py-1 hover:bg-red-950 transition-colors tracking-widest uppercase"
                  >
                    View
                  </button>
                </div>
              )}

              {/* Task list */}
              {isVisible("task_list") && (
                <div className="bg-[#111] border border-[#1e1e1e] p-5">
                  {/* Filter tabs */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {filterTabs.map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setFilter(tab.key)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold tracking-widest uppercase transition-colors border ${
                          filter === tab.key
                            ? "bg-[#ff4f1f] border-[#ff4f1f] text-white"
                            : tab.alert && tab.count > 0
                            ? "border-red-900 text-red-400 hover:bg-red-950 hover:bg-opacity-30"
                            : "border-[#1e1e1e] text-gray-500 hover:text-white hover:border-[#2a2a2a]"
                        }`}
                      >
                        {tab.label}
                        <span className={`text-xs ${filter === tab.key ? "text-white opacity-75" : "text-gray-600"}`}>{tab.count}</span>
                      </button>
                    ))}
                  </div>

                  {/* Sort / Priority row */}
                  <div className="flex items-center gap-3 mb-5 border-t border-[#1e1e1e] pt-4">
                    <div className="flex items-center gap-1.5 ml-auto">
                      <Filter size={11} className="text-gray-600" />
                      <select
                        value={priorityFilter}
                        onChange={e => setPriorityFilter(e.target.value)}
                        className="bg-[#0d0d0d] border border-[#1e1e1e] text-xs text-gray-400 px-2 py-1 outline-none focus:border-[#ff4f1f] cursor-pointer"
                      >
                        <option value="all">All Priorities</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ArrowUpDown size={11} className="text-gray-600" />
                      <select
                        value={sort}
                        onChange={e => setSort(e.target.value)}
                        className="bg-[#0d0d0d] border border-[#1e1e1e] text-xs text-gray-400 px-2 py-1 outline-none focus:border-[#ff4f1f] cursor-pointer"
                      >
                        {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                    <span className="text-xs text-gray-600">{sorted.length} task{sorted.length !== 1 ? "s" : ""}</span>
                  </div>

                  {sorted.length === 0 ? (
                    <div className="text-center py-16 text-gray-600">
                      <CheckSquare size={32} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm">No tasks match this filter.</p>
                    </div>
                  ) : (
                    <TaskDashboardList tasks={sorted} onStatusChange={handleStatusChange} selected={selected} onToggleSelect={toggleSelect} />
                  )}
                </div>
              )}
            </main>
          </div>
        )}
      </div>

      {showCustomizer && (
        <WidgetCustomizer
          widgets={widgets}
          onChange={handleWidgetsChange}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
}