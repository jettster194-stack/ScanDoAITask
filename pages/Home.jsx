import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowDown, ScanLine, Brain, Zap, CheckSquare, Calendar } from "lucide-react";

export default function Home() {
  return (
    <div className="bg-[#0d0d0d] min-h-screen overflow-x-hidden">
      {/* Hero Section */}
      <section className="min-h-screen flex items-center relative overflow-hidden pt-20">
        {/* Huge watermark text */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
          <span
            className="bebas text-[20vw] text-white opacity-[0.03] tracking-widest leading-none"
          >
            SCANDO
          </span>
        </div>

        {/* Corner decorations */}
        <div className="absolute top-24 right-16 hidden lg:block">
          <div className="w-4 h-4 border-t-2 border-r-2 border-[#ff4f1f]" />
        </div>
        <div className="absolute bottom-24 right-16 hidden lg:block">
          <div className="w-4 h-4 border-b-2 border-r-2 border-[#ff4f1f]" />
        </div>

        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center w-full">
          {/* Left: text */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-px bg-gray-500" />
              <span className="text-xs tracking-[0.3em] text-gray-400 uppercase">
                Digital Craft // AI Engine
              </span>
            </div>

            <h1 className="bebas leading-none mb-2">
              <span className="text-white block" style={{ fontSize: "clamp(4rem, 10vw, 8rem)" }}>
                PRECISION
              </span>
              <span className="text-[#ff4f1f] block" style={{ fontSize: "clamp(4rem, 10vw, 8rem)" }}>
                EXTRACTION.
              </span>
            </h1>

            {/* Stats */}
            <div className="flex gap-8 my-8">
              <div>
                <p className="text-white font-bold text-3xl">0.8s</p>
                <p className="text-gray-500 text-xs tracking-widest uppercase">Extraction Speed</p>
              </div>
              <div className="w-px bg-[#2a2a2a]" />
              <div>
                <p className="text-white font-bold text-3xl">99%</p>
                <p className="text-gray-500 text-xs tracking-widest uppercase">OCR Accuracy</p>
              </div>
            </div>

            <p className="text-gray-400 text-base leading-relaxed max-w-lg mb-8">
              We engineer the success of your studies through high-fidelity task extraction and strategic execution plans powered by AI.
            </p>

            <div className="flex gap-4 flex-wrap">
              <Link
                to={createPageUrl("Workspace")}
                className="bg-[#ff4f1f] text-white px-8 py-3 text-sm font-semibold tracking-widest uppercase hover:bg-[#e04418] transition-colors"
              >
                Initialize Workspace
              </Link>
              <Link
                to={createPageUrl("Pricing")}
                className="border border-[#333] text-gray-400 px-8 py-3 text-sm font-semibold tracking-widest uppercase hover:border-[#ff4f1f] hover:text-white transition-colors"
              >
                View Pricing
              </Link>
            </div>
          </div>

          {/* Right: scan visual */}
          <div className="flex justify-center items-center">
            <div className="relative w-72 h-72 lg:w-80 lg:h-80">
              <div className="absolute inset-0 rounded-full bg-[#111] border border-[#2a2a2a] flex items-center justify-center overflow-hidden">
                {/* Scanline animation */}
                <div
                  className="absolute inset-0 bg-gradient-to-b from-transparent via-[#ff4f1f] to-transparent opacity-10"
                  style={{
                    animation: "scanline 2s linear infinite",
                    height: "200%",
                    top: "-50%",
                  }}
                />
                <style>{`
                  @keyframes scanline {
                    0% { transform: translateY(-50%); }
                    100% { transform: translateY(50%); }
                  }
                `}</style>

                {/* Scan corners icon */}
                <div className="relative z-10">
                  <ScanLine size={80} className="text-[#ff4f1f] opacity-80" />
                </div>

                {/* Corner marks */}
                <div className="absolute top-8 left-8 w-6 h-6 border-t-2 border-l-2 border-[#ff4f1f]" />
                <div className="absolute top-8 right-8 w-6 h-6 border-t-2 border-r-2 border-[#ff4f1f]" />
                <div className="absolute bottom-8 left-8 w-6 h-6 border-b-2 border-l-2 border-[#ff4f1f]" />
                <div className="absolute bottom-8 right-8 w-6 h-6 border-b-2 border-r-2 border-[#ff4f1f]" />
              </div>

              {/* Outer ring */}
              <div className="absolute inset-[-12px] rounded-full border border-[#ff4f1f] opacity-20" />

              {/* Bottom accent line */}
              <div className="absolute bottom-[-20px] left-1/2 -translate-x-1/2 w-20 h-px bg-[#ff4f1f] opacity-50" />
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          <ArrowDown size={16} className="text-gray-600 animate-bounce" />
        </div>

        {/* Bottom line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#ff4f1f] to-transparent opacity-40" />
      </section>

      {/* How it works */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16">
            <p className="text-xs tracking-[0.3em] text-[#ff4f1f] uppercase mb-4">
              Operational Core
            </p>
            <h2 className="bebas text-white leading-none" style={{ fontSize: "clamp(3rem, 7vw, 6rem)" }}>
              How We <br />
              <span className="text-[#ff4f1f]">Engineer Your Time.</span>
            </h2>
            <p className="text-gray-400 mt-6 max-w-2xl leading-relaxed">
              ScanDo isn't a to-do list. It's an extraction engine designed to bridge the gap between static information and actionable digital workflows.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: <ScanLine size={28} />,
                title: "Multimodal OCR",
                desc: "Our AI layer recognizes handwriting, printed text, and screenshots with near-perfect fidelity.",
              },
              {
                icon: <Brain size={28} />,
                title: "Deep Reasoning",
                desc: "AI analyzes context to infer priorities, categories, and due dates even when they aren't explicit.",
              },
              {
                icon: <Zap size={28} />,
                title: "Instant Extraction",
                desc: "Tasks and calendar events are extracted in under a second and organized into your workspace.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-[#111] border border-[#1e1e1e] p-8 relative group hover:border-[#ff4f1f] transition-colors"
              >
                <div className="text-[#ff4f1f] mb-6">{item.icon}</div>
                <h3 className="text-white font-bold text-lg mb-3">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                {/* Corner accent */}
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[#ff4f1f] opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Task detected demo */}
      <section className="py-16 px-6 border-t border-[#1a1a1a]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <div className="flex-1">
            <p className="text-xs tracking-[0.3em] text-gray-500 uppercase mb-2">PROCESS_LOG::0x42A</p>
            <div className="bg-[#111] border border-[#1e1e1e] p-6 relative max-w-sm">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#ff4f1f]" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#ff4f1f]" />
              <div className="flex items-center gap-3 mb-3">
                <CheckSquare size={16} className="text-[#ff4f1f]" />
                <span className="text-xs tracking-widest text-[#ff4f1f] uppercase">Task Detected</span>
                <span className="ml-auto text-xs text-gray-500">99.4% CONFIDENCE</span>
              </div>
              <p className="text-white font-medium">Review Chapter 4 Physics PR</p>
              <div className="mt-3 flex gap-2">
                <span className="text-xs bg-[#ff4f1f] bg-opacity-20 text-[#ff4f1f] px-2 py-0.5">HIGH PRIORITY</span>
                <span className="text-xs bg-[#1a1a1a] text-gray-500 px-2 py-0.5">STUDY</span>
              </div>
            </div>
          </div>

          <div className="flex-1">
            <h2 className="bebas text-white leading-none mb-4" style={{ fontSize: "clamp(2.5rem, 5vw, 4.5rem)" }}>
              Terminate <span className="text-[#ff4f1f]">Chaos.</span>
            </h2>
            <p className="text-gray-400 leading-relaxed mb-6">
              Ready to engineer success? Upload any document — handwritten notes, syllabi, lecture slides — and watch ScanDo extract every task and event automatically.
            </p>
            <Link
              to={createPageUrl("Workspace")}
              className="inline-flex items-center gap-3 bg-[#ff4f1f] text-white px-8 py-3 text-sm font-semibold tracking-widest uppercase hover:bg-[#e04418] transition-colors"
            >
              <ScanLine size={16} />
              Initialize Workspace
            </Link>
            <p className="text-gray-600 text-xs mt-3 tracking-widest">STABLE V.2.4.1 · SECURE · INSTANT · SCALABLE</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1a1a1a] py-8 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#ff4f1f] rounded-sm flex items-center justify-center">
              <span className="text-white text-xs font-bold bebas">S</span>
            </div>
            <span className="bebas tracking-widest">SCANDO</span>
          </div>
          <p className="text-gray-600 text-xs">© 2026 Scando. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}