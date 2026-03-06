import { useState } from "react";
import { ExternalLink, Link2, Loader2, RefreshCw, Unlink } from "lucide-react";

export default function GoogleClassroomConnect({ connected, feedUrl, onConnect, onFetch, onDisconnect }) {
  const [inputUrl, setInputUrl] = useState(feedUrl || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const url = inputUrl.trim();
    if (!url) return setError("Please paste your Google Classroom iCal feed URL.");
    if (!url.includes("google.com") && !url.includes("ical") && !url.includes("webcal")) {
      return setError("That doesn't look like a Google Classroom iCal URL.");
    }
    setLoading(true);
    await onConnect({ feedUrl: url });
    setLoading(false);
  };

  if (connected) {
    return (
      <div className="flex flex-col gap-3">
        <div className="bg-[#0a0a0a] border border-[#1e1e1e] p-3 flex items-center gap-2">
          <Link2 size={12} className="text-green-400" />
          <span className="text-gray-400 text-xs font-mono truncate">{feedUrl}</span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onFetch}
            className="flex items-center gap-2 bg-[#ff4f1f] text-white text-xs px-5 py-2 tracking-widest uppercase hover:bg-[#e04418] transition-colors"
          >
            <RefreshCw size={12} /> Fetch Assignments
          </button>
          <button
            onClick={onDisconnect}
            className="flex items-center gap-2 text-gray-500 border border-[#2a2a2a] text-xs px-4 py-2 tracking-widest uppercase hover:border-red-500 hover:text-red-400 transition-colors"
          >
            <Unlink size={12} /> Disconnect
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="bg-[#0a0a0a] border border-[#1e1e1e] p-4 text-xs text-gray-500 leading-relaxed">
        <p className="text-gray-300 font-semibold mb-3 text-sm">📋 Step-by-step: Get your Google Classroom iCal Feed</p>
        <div className="space-y-3">
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#4285F4] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
            <div>
              <p className="text-gray-300">Open Google Calendar</p>
              <p className="text-gray-600 mt-0.5">Go to <a href="https://calendar.google.com" target="_blank" rel="noreferrer" className="text-[#4285F4]">calendar.google.com</a> and sign in with your school account</p>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#4285F4] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
            <div>
              <p className="text-gray-300">Find "Classroom" calendar in the left sidebar</p>
              <p className="text-gray-600 mt-0.5">Look under "Other calendars" for your Classroom calendar</p>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#4285F4] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
            <div>
              <p className="text-gray-300">Click the 3 dots → "Settings"</p>
              <p className="text-gray-600 mt-0.5">Hover over the calendar name and click the <strong className="text-gray-400">⋮</strong> menu</p>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#4285F4] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">4</span>
            <div>
              <p className="text-gray-300">Scroll to "Integrate calendar" → copy the iCal link</p>
              <p className="text-gray-600 mt-0.5">Copy the <strong className="text-gray-400">Secret address in iCal format</strong> and paste below</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="text-xs text-gray-500 tracking-widest uppercase mb-2 block">Google Classroom iCal URL</label>
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          placeholder="https://calendar.google.com/calendar/ical/..."
          className="w-full bg-[#0a0a0a] border border-[#1e1e1e] text-gray-300 text-xs px-3 py-3 focus:outline-none focus:border-[#4285F4] font-mono"
        />
        {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex items-center justify-center gap-2 bg-[#4285F4] text-white text-xs px-6 py-2.5 tracking-widest uppercase hover:bg-[#3367d6] transition-colors disabled:opacity-50"
      >
        {loading ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
        {loading ? "Connecting..." : "Connect Google Classroom"}
      </button>
    </form>
  );
}