import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { ScanLine, CheckSquare, Calendar, FileText, X, AlertCircle, Lock, CloudUpload, Check } from "lucide-react";
import TaskCard from "../components/workspace/TaskCard";
import EventCard from "../components/workspace/EventCard";
import ScanDropzone from "../components/workspace/ScanDropzone";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Workspace() {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("tasks");
  const [user, setUser] = useState(null);
  const [autoSync, setAutoSync] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncDone, setSyncDone] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const isPro = user?.role === "pro" || user?.role === "admin";

  const handleAutoSync = async (tasks, events) => {
    if (!isPro || !autoSync) return;
    setSyncing(true);
    setSyncDone(false);
    try {
      await base44.functions.invoke("autoSyncToCalendar", { tasks, events });
      setSyncDone(true);
    } catch (e) {
      console.error("Auto-sync failed:", e);
    }
    setSyncing(false);
  };

  const handleFileScan = async (file) => {
    if (scanning) return; // prevent double-trigger
    setScanning(true);
    setError(null);
    setScanResult(null);

    try {
      // Upload the file first
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // Create a scan record
      const scan = await base44.entities.Scan.create({
        file_url,
        file_name: file.name,
        status: "processing"
      });

      // Call the backend function to analyze
      const response = await base44.functions.invoke("scanDocument", {
        file_url,
        scan_id: scan.id
      });

      const data = response.data;
      setScanResult(data);
      // Auto-sync after scan if enabled
      handleAutoSync(data?.tasks || [], data?.events || []);
    } catch (err) {
      setError(err?.message || "Scan failed. Please try again.");
    } finally {
      setScanning(false);
    }
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    await base44.entities.Task.update(taskId, { status: newStatus });
    setScanResult(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t)
    }));
  };

  const handleDeleteTask = async (taskId) => {
    await base44.entities.Task.delete(taskId);
    setScanResult(prev => ({
      ...prev,
      tasks: prev.tasks.filter(t => t.id !== taskId)
    }));
  };

  const handleDeleteEvent = async (eventId) => {
    await base44.entities.CalendarEvent.delete(eventId);
    setScanResult(prev => ({
      ...prev,
      events: prev.events.filter(e => e.id !== eventId)
    }));
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] pt-24 px-6 pb-16">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <p className="text-xs tracking-[0.3em] text-[#ff4f1f] uppercase mb-2">WORKSPACE</p>
          <h1 className="bebas text-white leading-none" style={{ fontSize: "clamp(3rem, 7vw, 5rem)" }}>
            Scan & <span className="text-[#ff4f1f]">Extract.</span>
          </h1>
          <p className="text-gray-500 mt-3 max-w-lg">
            Upload any document — notes, syllabi, screenshots — and AI will extract your tasks and events instantly.
          </p>
        </div>

        {/* Auto-sync toggle (Pro only) */}
        {isPro && (
          <div className="mb-6 bg-[#111] border border-[#1e1e1e] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {syncing ? (
                <div className="w-3 h-3 rounded-full bg-[#ff4f1f] animate-pulse" />
              ) : syncDone ? (
                <Check size={14} className="text-green-400" />
              ) : (
                <CloudUpload size={14} className="text-[#ff4f1f]" />
              )}
              <div>
                <p className="text-white text-sm font-medium">Auto-sync to Google Calendar</p>
                <p className="text-gray-500 text-xs">Automatically push all extracted tasks & events to your Google Calendar after each scan</p>
              </div>
            </div>
            <button
              onClick={() => setAutoSync(v => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${autoSync ? "bg-[#ff4f1f]" : "bg-[#2a2a2a]"}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${autoSync ? "translate-x-5" : "translate-x-0.5"}`} />
            </button>
          </div>
        )}

        {/* Pro badge */}
        {user && !isPro && (
          <div className="mb-6 border border-[#ff4f1f] border-opacity-30 bg-[#ff4f1f] bg-opacity-5 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Lock size={14} className="text-[#ff4f1f]" />
              <p className="text-gray-400 text-sm">Free plan: 5 scans/month. <span className="text-white">Google Calendar export & recurring detection require Pro.</span></p>
            </div>
            <Link to={createPageUrl("Pricing")} className="shrink-0 bg-[#ff4f1f] text-white text-xs px-4 py-2 tracking-widest uppercase hover:bg-[#e04418] transition-colors">
              Upgrade
            </Link>
          </div>
        )}

        {/* Dropzone */}
        {!scanResult && !scanning && (
          <ScanDropzone onFileDrop={handleFileScan} />
        )}

        {/* Scanning state */}
        {scanning && (
          <div className="border border-[#1e1e1e] bg-[#111] p-16 flex flex-col items-center justify-center gap-6">
            <div className="relative w-24 h-24 rounded-full border-2 border-[#ff4f1f] flex items-center justify-center overflow-hidden">
              <div
                className="absolute inset-0 bg-gradient-to-b from-transparent via-[#ff4f1f] to-transparent opacity-30"
                style={{ animation: "scanline 1.5s linear infinite", height: "200%", top: "-50%" }}
              />
              <style>{`@keyframes scanline { 0% { transform: translateY(-50%); } 100% { transform: translateY(50%); } }`}</style>
              <ScanLine size={36} className="text-[#ff4f1f] relative z-10" />
            </div>
            <div className="text-center">
              <p className="text-white font-semibold tracking-widest uppercase bebas text-2xl">Analyzing Document</p>
              <p className="text-gray-500 text-sm mt-1">AI is extracting tasks and events...</p>
            </div>
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-[#ff4f1f]"
                  style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }}
                />
              ))}
            </div>
            <style>{`@keyframes pulse { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1.2)} }`}</style>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="border border-red-900 bg-red-950 bg-opacity-30 p-6 flex items-start gap-4">
            <AlertCircle size={20} className="text-red-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-red-400 font-semibold">Scan Failed</p>
              <p className="text-gray-400 text-sm mt-1">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="ml-auto text-gray-500 hover:text-white">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Results */}
        {scanResult && !scanning && (
          <div>
            {/* Summary */}
            {scanResult.summary && (
              <div className="bg-[#111] border border-[#1e1e1e] p-6 mb-6 relative">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#ff4f1f]" />
                <div className="flex items-center gap-3 mb-3">
                  <FileText size={16} className="text-[#ff4f1f]" />
                  <span className="text-xs tracking-widest text-gray-400 uppercase">Document Summary</span>
                  <button
                    onClick={() => { setScanResult(null); setError(null); }}
                    className="ml-auto text-gray-600 hover:text-white"
                  >
                    <X size={14} />
                  </button>
                </div>
                <p className="text-gray-300 text-sm leading-relaxed">{scanResult.summary}</p>
              </div>
            )}

            {/* Stats bar */}
            <div className="flex items-center gap-6 mb-6 bg-[#111] border border-[#1e1e1e] p-4">
              <div className="flex items-center gap-2">
                <CheckSquare size={16} className="text-[#ff4f1f]" />
                <span className="text-white font-bold">{scanResult.tasks?.length || 0}</span>
                <span className="text-gray-500 text-sm">Tasks extracted</span>
              </div>
              <div className="w-px h-6 bg-[#2a2a2a]" />
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-[#ff4f1f]" />
                <span className="text-white font-bold">{scanResult.events?.length || 0}</span>
                <span className="text-gray-500 text-sm">Events extracted</span>
              </div>
              <div className="ml-auto flex items-center gap-3">
                {syncDone && (
                  <span className="flex items-center gap-1.5 text-xs text-green-400">
                    <Check size={11} />Synced to Google
                  </span>
                )}
                {syncing && (
                  <span className="flex items-center gap-1.5 text-xs text-[#ff4f1f]">
                    <div className="w-2 h-2 rounded-full bg-[#ff4f1f] animate-pulse" />Syncing…
                  </span>
                )}
                <button
                  onClick={() => { setScanResult(null); setError(null); setSyncDone(false); }}
                  className="flex items-center gap-2 border border-[#2a2a2a] px-4 py-2 text-xs text-gray-400 hover:border-[#ff4f1f] hover:text-white transition-colors tracking-widest uppercase"
                >
                  <ScanLine size={12} />
                  New Scan
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 mb-6 border-b border-[#1e1e1e]">
              {["tasks", "events"].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 text-xs font-semibold tracking-widest uppercase transition-colors ${
                    activeTab === tab
                      ? "text-[#ff4f1f] border-b-2 border-[#ff4f1f]"
                      : "text-gray-500 hover:text-white"
                  }`}
                >
                  {tab === "tasks" ? `Tasks (${scanResult.tasks?.length || 0})` : `Events (${scanResult.events?.length || 0})`}
                </button>
              ))}
            </div>

            {/* Tasks */}
            {activeTab === "tasks" && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {scanResult.tasks?.length === 0 && (
                  <p className="text-gray-500 col-span-3 py-8 text-center">No tasks found in this document.</p>
                )}
                {scanResult.tasks?.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onStatusChange={handleTaskStatusChange}
                    onDelete={handleDeleteTask}
                    isPro={isPro}
                  />
                ))}
              </div>
            )}

            {/* Events */}
            {activeTab === "events" && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {scanResult.events?.length === 0 && (
                  <p className="text-gray-500 col-span-3 py-8 text-center">No calendar events found in this document.</p>
                )}
                {scanResult.events?.map(event => (
                  <EventCard key={event.id} event={event} onDelete={handleDeleteEvent} isPro={isPro} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}