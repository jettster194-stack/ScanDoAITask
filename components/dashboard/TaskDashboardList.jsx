import { useState } from "react";
import { CheckSquare, Circle, Clock, Tag, RefreshCw, AlertTriangle, ChevronDown } from "lucide-react";
import { base44 } from "@/api/base44Client";

const priorityColors = {
  high: "text-red-400 bg-red-950 bg-opacity-40",
  medium: "text-yellow-400 bg-yellow-950 bg-opacity-40",
  low: "text-green-400 bg-green-950 bg-opacity-40",
};

function urgencyBadge(dueDate) {
  if (!dueDate) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const due = new Date(dueDate);
  const diff = Math.round((due - today) / 86400000);
  if (diff < 0) return <span className="text-xs text-red-400 bg-red-950 bg-opacity-40 px-2 py-0.5">OVERDUE</span>;
  if (diff === 0) return <span className="text-xs text-orange-400 bg-orange-950 bg-opacity-40 px-2 py-0.5">TODAY</span>;
  if (diff <= 2) return <span className="text-xs text-yellow-400 bg-yellow-950 bg-opacity-40 px-2 py-0.5">{diff}D LEFT</span>;
  return null;
}

export default function TaskDashboardList({ tasks, onStatusChange, selected = new Set(), onToggleSelect }) {
  const [expanded, setExpanded] = useState({});

  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));

  return (
    <div className="space-y-1">
      {tasks.map(task => {
        const isDone = task.status === "done";
        const open = expanded[task.id];
        const isSelected = selected.has(task.id);
        return (
          <div key={task.id} className={`bg-[#111] border transition-colors ${isSelected ? "border-red-800" : isDone ? "border-[#1a1a1a] opacity-50" : "border-[#1e1e1e] hover:border-[#2a2a2a]"}`}>
            <div className="flex items-center gap-3 p-3">
              {onToggleSelect && (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect(task.id)}
                  className="shrink-0 accent-[#ff4f1f] cursor-pointer"
                />
              )}
              <button
                onClick={() => onStatusChange(task.id, isDone ? "pending" : "done")}
                className={`shrink-0 transition-colors ${isDone ? "text-[#ff4f1f]" : "text-gray-600 hover:text-[#ff4f1f]"}`}
              >
                {isDone ? <CheckSquare size={16} /> : <Circle size={16} />}
              </button>
              <p className={`text-sm flex-1 truncate ${isDone ? "line-through text-gray-600" : "text-white"}`}>{task.title}</p>
              <div className="flex items-center gap-1.5 shrink-0">
                {urgencyBadge(task.due_date)}
                {task.priority && (
                  <span className={`text-xs px-1.5 py-0.5 tracking-widest uppercase font-medium ${priorityColors[task.priority] || priorityColors.medium}`}>
                    {task.priority}
                  </span>
                )}
                {task.is_recurring && <RefreshCw size={10} className="text-[#ff4f1f]" />}
                {task.description && (
                  <button onClick={() => toggle(task.id)} className="text-gray-600 hover:text-gray-400 transition-colors">
                    <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                )}
              </div>
            </div>
            {open && task.description && (
              <div className="px-10 pb-3 text-xs text-gray-500 border-t border-[#1a1a1a] pt-2">
                {task.description}
                <div className="flex gap-3 mt-2">
                  {task.due_date && <span className="flex items-center gap-1 text-gray-600"><Clock size={9} />{task.due_date}</span>}
                  {task.category && <span className="flex items-center gap-1 text-gray-600"><Tag size={9} />{task.category}</span>}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}