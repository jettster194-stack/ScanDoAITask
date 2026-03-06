export default function StatCard({ label, value, sub, color = "text-white", icon: Icon }) {
  return (
    <div className="bg-[#111] border border-[#1e1e1e] p-5 relative group hover:border-[#ff4f1f] transition-colors">
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#ff4f1f] opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs text-gray-500 tracking-widest uppercase">{label}</span>
        {Icon && <Icon size={14} className="text-gray-600" />}
      </div>
      <p className={`text-3xl font-bold bebas tracking-wide ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-600 mt-1">{sub}</p>}
    </div>
  );
}