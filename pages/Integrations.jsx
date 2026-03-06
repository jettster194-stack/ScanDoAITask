import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import CanvasConnect from "../components/integrations/CanvasConnect";
import SchoologyConnect from "../components/integrations/SchoologyConnect";
import GoogleClassroomConnect from "../components/integrations/GoogleClassroomConnect";
import AssignmentPreview from "../components/integrations/AssignmentPreview";
import { Link2, BookOpen, CheckCircle, GraduationCap, RefreshCw } from "lucide-react";

export default function Integrations() {
  const [user, setUser] = useState(null);

  // Canvas state
  const [canvasConnected, setCanvasConnected] = useState(false);
  const [canvasConfig, setCanvasConfig] = useState(null);
  const [canvasAssignments, setCanvasAssignments] = useState([]);
  const [canvasStep, setCanvasStep] = useState("connect");

  // Schoology state
  const [schoologyConnected, setSchoologyConnected] = useState(false);
  const [schoologyFeedUrl, setSchoologyFeedUrl] = useState("");
  const [schoologyAssignments, setSchoologyAssignments] = useState([]);
  const [schoologyStep, setSchoologyStep] = useState("connect");

  // Google Classroom state
  const [classroomConnected, setClassroomConnected] = useState(false);
  const [classroomFeedUrl, setClassroomFeedUrl] = useState("");

  // Shared preview state
  const [assignments, setAssignments] = useState([]);
  const [step, setStep] = useState("connect");
  const [activeSource, setActiveSource] = useState(null); // "canvas" | "schoology"

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      if (u?.canvas_domain && u?.canvas_token) {
        setCanvasConfig({ domain: u.canvas_domain, token: u.canvas_token });
        setCanvasConnected(true);
      }
      if (u?.schoology_feed_url) {
        setSchoologyFeedUrl(u.schoology_feed_url);
        setSchoologyConnected(true);
      }
      if (u?.classroom_feed_url) {
        setClassroomFeedUrl(u.classroom_feed_url);
        setClassroomConnected(true);
      }
    }).catch(() => {});
  }, []);

  const isPro = user?.role === "pro" || user?.role === "admin";

  // Canvas handlers
  const handleCanvasConnect = async (config) => {
    setCanvasConfig(config);
    setCanvasConnected(true);
    await base44.auth.updateMe({ canvas_domain: config.domain, canvas_token: config.token });
  };

  const handleFetchAssignments = async () => {
    setActiveSource("canvas");
    setStep("preview");
    const res = await base44.functions.invoke("fetchCanvasAssignments", {
      canvasDomain: canvasConfig.domain,
      canvasToken: canvasConfig.token
    });
    setAssignments(res.data?.assignments || []);
  };

  const handleCanvasDisconnect = async () => {
    await base44.auth.updateMe({ canvas_domain: "", canvas_token: "" });
    setCanvasConfig(null);
    setCanvasConnected(false);
  };

  // Schoology handlers
  const handleSchoologyConnect = async ({ feedUrl }) => {
    setSchoologyFeedUrl(feedUrl);
    setSchoologyConnected(true);
    await base44.auth.updateMe({ schoology_feed_url: feedUrl });
  };

  const handleFetchSchoologyAssignments = async () => {
    setActiveSource("schoology");
    setStep("preview");
    const res = await base44.functions.invoke("fetchSchoologyFeed", {
      feedUrl: schoologyFeedUrl
    });
    setAssignments(res.data?.assignments || []);
  };

  const handleSchoologyDisconnect = async () => {
    await base44.auth.updateMe({ schoology_feed_url: "" });
    setSchoologyFeedUrl("");
    setSchoologyConnected(false);
  };

  // Google Classroom handlers
  const handleClassroomConnect = async ({ feedUrl }) => {
    setClassroomFeedUrl(feedUrl);
    setClassroomConnected(true);
    await base44.auth.updateMe({ classroom_feed_url: feedUrl });
  };

  const handleFetchClassroomAssignments = async () => {
    setActiveSource("classroom");
    setStep("preview");
    const res = await base44.functions.invoke("fetchSchoologyFeed", {
      feedUrl: classroomFeedUrl
    });
    setAssignments(res.data?.assignments || []);
  };

  const handleClassroomDisconnect = async () => {
    await base44.auth.updateMe({ classroom_feed_url: "" });
    setClassroomFeedUrl("");
    setClassroomConnected(false);
  };

  // Re-sync all connected sources
  const handleResyncAll = async () => {
    setStep("resyncing");
    let allAssignments = [];

    if (canvasConnected && canvasConfig) {
      const res = await base44.functions.invoke("fetchCanvasAssignments", {
        canvasDomain: canvasConfig.domain,
        canvasToken: canvasConfig.token
      });
      allAssignments = [...allAssignments, ...(res.data?.assignments || []).map(a => ({...a, source: "Canvas"}))];
    }
    if (schoologyConnected && schoologyFeedUrl) {
      const res = await base44.functions.invoke("fetchSchoologyFeed", { feedUrl: schoologyFeedUrl });
      allAssignments = [...allAssignments, ...(res.data?.assignments || []).map(a => ({...a, source: "Schoology"}))];
    }
    if (classroomConnected && classroomFeedUrl) {
      const res = await base44.functions.invoke("fetchSchoologyFeed", { feedUrl: classroomFeedUrl });
      allAssignments = [...allAssignments, ...(res.data?.assignments || []).map(a => ({...a, source: "Google Classroom"}))];
    }

    if (allAssignments.length > 0) {
      const res = await base44.functions.invoke("syncAndNotify", {
        source: "All Sources",
        assignments: allAssignments,
        isPro
      });
      setResyncResult(res.data);
    }
    setStep("connect");
  };

  const [resyncResult, setResyncResult] = useState(null);

  const handleImportDone = () => {
    setStep("done");
  };

  const handleDisconnect = handleCanvasDisconnect;

  return (
    <div className="min-h-screen bg-[#0d0d0d] pt-24 px-4 md:px-8 pb-16">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="mb-10">
          <p className="text-xs tracking-[0.3em] text-[#ff4f1f] uppercase mb-1">INTEGRATIONS</p>
          <h1 className="bebas text-white leading-none" style={{ fontSize: "clamp(2.2rem, 5vw, 3.5rem)" }}>
            School <span className="text-[#ff4f1f]">Connect.</span>
          </h1>
          <p className="text-gray-500 text-sm mt-2">Link your school platforms to auto-import assignments into Scando.</p>
        </div>

        {!user ? (
          <div className="bg-[#111] border border-[#1e1e1e] p-8 text-center">
            <p className="text-gray-400 text-sm mb-4">You need to be signed in to use integrations.</p>
            <button
              onClick={() => base44.auth.redirectToLogin(window.location.href)}
              className="bg-[#ff4f1f] text-white text-xs px-6 py-2 tracking-widest uppercase hover:bg-[#e04418] transition-colors"
            >
              Sign In
            </button>
          </div>
        ) : step === "preview" ? (
          <div className="bg-[#111] border border-[#1e1e1e] p-6">
            <AssignmentPreview
              assignments={assignments}
              isPro={isPro}
              onDone={handleImportDone}
              onBack={() => setStep("connect")}
            />
          </div>
        ) : step === "done" ? (
          <div className="bg-[#111] border border-[#1e1e1e] p-10 text-center">
            <CheckCircle size={36} className="text-green-400 mx-auto mb-3" />
            <p className="text-white text-sm font-medium">Assignments imported & synced to Google Calendar!</p>
            <button
              onClick={() => { setStep("connect"); setAssignments([]); }}
              className="mt-5 text-xs text-gray-400 border border-[#2a2a2a] px-5 py-2 hover:border-[#ff4f1f] hover:text-white transition-colors tracking-widest uppercase"
            >
              Back to Integrations
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">

            {/* Re-sync all button */}
            {(canvasConnected || schoologyConnected || classroomConnected) && (
              <div className="flex items-center justify-between bg-[#111] border border-[#1e1e1e] px-5 py-4">
                <div>
                  <p className="text-white text-sm font-medium">Sync All Sources</p>
                  <p className="text-gray-500 text-xs">Check all connected platforms for new assignments</p>
                </div>
                <button
                  onClick={handleResyncAll}
                  className="flex items-center gap-2 bg-[#ff4f1f] text-white text-xs px-5 py-2 tracking-widest uppercase hover:bg-[#e04418] transition-colors"
                >
                  <RefreshCw size={12} /> Sync Now
                </button>
              </div>
            )}

            {resyncResult && (
              <div className="bg-[#0a0a0a] border border-green-800 px-4 py-3 text-xs text-green-400">
                ✅ {resyncResult.message}
              </div>
            )}

            {/* Canvas LMS */}
            <div className="bg-[#111] border border-[#1e1e1e] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 bg-[#e66000] rounded flex items-center justify-center">
                  <BookOpen size={14} className="text-white" />
                </div>
                <div>
                  <h2 className="text-white font-semibold text-sm tracking-wide">Canvas LMS</h2>
                  <p className="text-gray-600 text-xs">Instructure Canvas · yourschool.instructure.com</p>
                </div>
                {canvasConnected && (
                  <div className="ml-auto flex items-center gap-1.5 text-green-400 text-xs">
                    <CheckCircle size={12} /> Connected
                  </div>
                )}
              </div>
              <CanvasConnect
                connected={canvasConnected}
                config={canvasConfig}
                onConnect={handleCanvasConnect}
                onFetch={handleFetchAssignments}
                onDisconnect={handleCanvasDisconnect}
              />
            </div>

            {/* Schoology */}
            <div className="bg-[#111] border border-[#1e1e1e] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 bg-[#2d6cc0] rounded flex items-center justify-center">
                  <GraduationCap size={14} className="text-white" />
                </div>
                <div>
                  <h2 className="text-white font-semibold text-sm tracking-wide">Schoology</h2>
                  <p className="text-gray-600 text-xs">Import via iCal calendar feed</p>
                </div>
                {schoologyConnected && (
                  <div className="ml-auto flex items-center gap-1.5 text-green-400 text-xs">
                    <CheckCircle size={12} /> Connected
                  </div>
                )}
              </div>
              <SchoologyConnect
                connected={schoologyConnected}
                feedUrl={schoologyFeedUrl}
                onConnect={handleSchoologyConnect}
                onFetch={handleFetchSchoologyAssignments}
                onDisconnect={handleSchoologyDisconnect}
              />
            </div>

            {/* Google Classroom */}
            <div className="bg-[#111] border border-[#1e1e1e] p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 bg-[#4285F4] rounded flex items-center justify-center">
                  <Link2 size={14} className="text-white" />
                </div>
                <div>
                  <h2 className="text-white font-semibold text-sm tracking-wide">Google Classroom</h2>
                  <p className="text-gray-600 text-xs">Import via Google Calendar iCal feed</p>
                </div>
                {classroomConnected && (
                  <div className="ml-auto flex items-center gap-1.5 text-green-400 text-xs">
                    <CheckCircle size={12} /> Connected
                  </div>
                )}
              </div>
              <GoogleClassroomConnect
                connected={classroomConnected}
                feedUrl={classroomFeedUrl}
                onConnect={handleClassroomConnect}
                onFetch={handleFetchClassroomAssignments}
                onDisconnect={handleClassroomDisconnect}
              />
            </div>

          </div>
        )}
      </div>
    </div>
  );
}