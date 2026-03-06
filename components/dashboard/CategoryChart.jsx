export default function CategoryChart({ tasks }) {
  const counts = {};
  tasks.forEach(t => {
    const cat = t.category || "Uncategorized";
    counts[cat] = (counts[cat] || 0) + 1;
  });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = sorted[0]?.[1] || 1;

  const colors = ["bg-[#ff4f1f]", "bg-blue-500", "bg-purple-500", "bg-cyan-500", "bg-pink-500", "bg-amber-500"];

  return (
    <div className="bg-[#111] border border-[#1e1e1e] p-5">
      <p className="text-xs text-gray-500 tracking-widest uppercase mb-4">Tasks by Category</p>
      {sorted.length === 0 ? (
        <p className="text-gray-600 text-xs">No categories yet.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map(([cat, count], i) => (
            <div key={cat} className="flex items-center gap-3">
              <span className="text-xs text-gray-400 truncate w-24 shrink-0">{cat}</span>
              <div className="flex-1 h-2 bg-[#1e1e1e] rounded-full overflow-hidden">
                <div
                  className={`h-full ${colors[i % colors.length]} rounded-full transition-all duration-700`}
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
              <span className="text-xs text-gray-500 w-5 text-right">{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}