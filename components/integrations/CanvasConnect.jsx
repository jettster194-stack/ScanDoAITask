import { useState } from "react";
import { ExternalLink, Key, Globe, ChevronRight, Trash2 } from "lucide-react";

export default function CanvasConnect({ connected, config, onConnect, onFetch, onDisconnect }) {
  const [domain, setDomain] = useState(config?.domain || "");
  const [token, setToken] = useState(config?.token || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    if (!domain.trim() || !token.trim()) {
      setError("Both domain and token are required.");
      return;
    }
    setSaving(true);
    await onConnect({ domain: domain.trim(), token: token.trim() });
    setSaving(false);
  };

  if (connected && config) {
    return (
      <div className="flex flex-col gap-4">
        <div className="bg-[#0d0d0d] border border-[#1e1e1e] p-4 flex items-center gap-3">
          <Globe size={14} className="text-gray-500" />
          <span className="text-gray-300 text-sm font-mono">{config.domain}</span>
          <span className="ml-auto text-xs text-gray-600">Token saved ••••••</span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onFetch}
            className="flex-1 flex items-center justify-center gap-2 bg-[#ff4f1f] text-white text-xs px-5 py-3 tracking-widest uppercase hover:bg-[#e04418] transition-colors font-semibold"
          >
            Fetch Assignments <ChevronRight size={13} />
          </button>
          <button
            onClick={onDisconnect}
            className="flex items-center gap-1.5 border border-[#2a2a2a] text-gray-500 text-xs px-4 py-3 hover:border-red-800 hover:text-red-400 transition-colors tracking-widest uppercase"
          >
            <Trash2 size={12} /> Disconnect
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-4">
      <div className="bg-[#0a0a0a] border border-[#1e1e1e] p-4 text-xs text-gray-500 leading-relaxed">
        <p className="text-gray-300 font-semibold mb-3 text-sm">📋 Step-by-step: Get your Canvas API Token</p>
        
        <div className="space-y-3">
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#ff4f1f] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
            <div>
              <p className="text-gray-300">Log into your school's Canvas</p>
              <p className="text-gray-600 mt-0.5">Go to <span className="font-mono bg-[#1a1a1a] px-1 py-0.5 text-gray-400">yourschool.instructure.com</span> and sign in</p>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#ff4f1f] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
            <div>
              <p className="text-gray-300">Click your profile picture (top-left)</p>
              <p className="text-gray-600 mt-0.5">Then click <strong className="text-gray-400">Account</strong> → <strong className="text-gray-400">Settings</strong></p>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#ff4f1f] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
            <div>
              <p className="text-gray-300">Scroll down to "Approved Integrations"</p>
              <p className="text-gray-600 mt-0.5">Click <strong className="text-gray-400">+ New Access Token</strong> → give it any name (e.g. "Scando") → click <strong className="text-gray-400">Generate Token</strong></p>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="w-5 h-5 rounded-full bg-[#ff4f1f] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">4</span>
            <div>
              <p className="text-gray-300">Copy the token & paste it below</p>
              <p className="text-gray-600 mt-0.5">⚠️ Canvas only shows this token <strong className="text-yellow-500">once</strong> — copy it before closing!</p>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#1e1e1e]">
          <p className="text-gray-500 mb-1">Your Canvas domain is the URL you use to log in, e.g.:</p>
          <div className="flex flex-col gap-1">
            <span className="font-mono bg-[#1a1a1a] px-2 py-1 text-gray-400">pcc.instructure.com</span>
            <span className="font-mono bg-[#1a1a1a] px-2 py-1 text-gray-400">canvas.ucdenver.edu</span>
            <span className="font-mono bg-[#1a1a1a] px-2 py-1 text-gray-400">yourschool.instructure.com</span>
          </div>
        </div>

        <a
          href="https://community.canvaslms.com/t5/Canvas-Basics-Guide/How-do-I-manage-API-access-tokens-in-my-user-account/ta-p/615312"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[#ff4f1f] mt-3 hover:underline"
        >
          Official Canvas guide <ExternalLink size={10} />
        </a>
      </div>

      <div>
        <label className="text-xs text-gray-500 tracking-widest uppercase mb-1.5 block">Canvas Domain</label>
        <div className="flex items-center bg-[#0d0d0d] border border-[#1e1e1e] focus-within:border-[#ff4f1f] transition-colors">
          <Globe size={13} className="ml-3 text-gray-600 shrink-0" />
          <input
            type="text"
            value={domain}
            onChange={e => setDomain(e.target.value)}
            placeholder="yourschool.instructure.com"
            className="w-full bg-transparent text-white text-sm px-3 py-3 outline-none placeholder:text-gray-700"
          />
        </div>
      </div>

      <div>
        <label className="text-xs text-gray-500 tracking-widest uppercase mb-1.5 block">Access Token</label>
        <div className="flex items-center bg-[#0d0d0d] border border-[#1e1e1e] focus-within:border-[#ff4f1f] transition-colors">
          <Key size={13} className="ml-3 text-gray-600 shrink-0" />
          <input
            type="password"
            value={token}
            onChange={e => setToken(e.target.value)}
            placeholder="Paste your Canvas API token"
            className="w-full bg-transparent text-white text-sm px-3 py-3 outline-none placeholder:text-gray-700"
          />
        </div>
      </div>

      {error && <p className="text-red-400 text-xs">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full bg-[#ff4f1f] text-white text-xs py-3 tracking-widest uppercase hover:bg-[#e04418] transition-colors font-semibold disabled:opacity-50"
      >
        {saving ? "Connecting..." : "Connect Canvas"}
      </button>
    </form>
  );
}