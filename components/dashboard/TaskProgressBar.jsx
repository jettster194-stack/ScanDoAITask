export default function TaskProgressBar({ tasks }) {
  const total = tasks.length;
  const done = tasks.filter(t => t.status === "done").length;
  const inProgress = tasks.filter(t => t.status === "in_progress").length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="bg-[#111] border border-[#1e1e1e] p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-gray-500 tracking-widest uppercase">Overall Progress</p>
        <span className="text-[#ff4f1f] font-bold bebas text-xl">{pct}%</span>
      </div>
      <div className="h-3 bg-[#1e1e1e] rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-gradient-to-r from-[#ff4f1f] to-[#ff8c6b] rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex gap-4 text-xs text-gray-500">
        <span><span className="text-green-400 font-semibold">{done}</span> done</span>
        <span><span className="text-blue-400 font-semibold">{inProgress}</span> in progress</span>
        <span><span className="text-gray-400 font-semibold">{total - done - inProgress}</span> pending</span>
      </div>
    </div>
  );
}