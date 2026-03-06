export default function PriorityChart({ tasks }) {
  const counts = { high: 0, medium: 0, low: 0 };
  tasks.forEach(t => { if (counts[t.priority] !== undefined) counts[t.priority]++; });
  const total = tasks.length || 1;

  const bars = [
    { key: "high", label: "HIGH", color: "bg-red-500", text: "text-red-400" },
    { key: "medium", label: "MED", color: "bg-yellow-500", text: "text-yellow-400" },
    { key: "low", label: "LOW", color: "bg-green-500", text: "text-green-400" },
  ];

  return (
    <div className="bg-[#111] border border-[#1e1e1e] p-5">
      <p className="text-xs text-gray-500 tracking-widest uppercase mb-4">Tasks by Priority</p>
      <div className="space-y-3">
        {bars.map(({ key, label, color, text }) => (
          <div key={key} className="flex items-center gap-3">
            <span className={`text-xs font-semibold w-8 shrink-0 ${text}`}>{label}</span>
            <div className="flex-1 h-2 bg-[#1e1e1e] rounded-full overflow-hidden">
              <div
                className={`h-full ${color} rounded-full transition-all duration-700`}
                style={{ width: `${(counts[key] / total) * 100}%` }}
              />
            </div>
            <span className="text-xs text-gray-500 w-5 text-right">{counts[key]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}