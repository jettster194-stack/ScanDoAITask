import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Check, Zap, Shield, Infinity, Loader2, CheckCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";

const plans = [
  {
    name: "FREE",
    price: "$0",
    period: "forever",
    description: "Get started with AI-powered scanning.",
    features: [
      "5 scans per month",
      "Task extraction",
      "Calendar event extraction",
      "Basic AI analysis",
    ],
    highlight: false,
    isFree: true,
  },
  {
    name: "PRO",
    price: "$9",
    period: "per month",
    description: "For students and professionals who scan daily.",
    features: [
      "Unlimited scans",
      "Priority AI processing",
      "Recurring task & event detection",
      "Google Calendar export",
      "Advanced task categorization",
      "Bulk document scanning",
    ],
    highlight: true,
    badge: "MOST POPULAR",
    isFree: false,
  },
];

export default function Pricing() {
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    const params = new URLSearchParams(window.location.search);
    if (params.get("success") === "true") setIsSuccess(true);
  }, []);

  const handleUpgrade = async () => {
    const inIframe = window.self !== window.top;
    if (inIframe) {
      alert("Checkout only works from the published app, not inside the preview. Please open the published URL.");
      return;
    }

    if (!user) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }

    setLoading(true);
    const res = await base44.functions.invoke("createCheckout", {
      success_url: window.location.origin + "/Pricing?success=true",
      cancel_url: window.location.origin + "/Pricing"
    });
    if (res.data?.url) {
      window.location.href = res.data.url;
    } else {
      alert("Could not start checkout. Please try again.");
      setLoading(false);
    }
  };

  const isPro = user?.role === "pro" || user?.role === "admin";

  return (
    <div className="min-h-screen bg-[#0d0d0d] pt-24 px-6 pb-16">
      <div className="max-w-5xl mx-auto">
        {/* Success banner */}
        {isSuccess && (
          <div className="mb-8 border border-green-700 bg-green-950 bg-opacity-30 p-4 flex items-center gap-3">
            <CheckCircle size={18} className="text-green-400" />
            <p className="text-green-400 font-medium">You're now Pro! Enjoy unlimited scans and all Pro features.</p>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs tracking-[0.3em] text-[#ff4f1f] uppercase mb-4">PRICING</p>
          <h1 className="bebas text-white leading-none mb-4" style={{ fontSize: "clamp(3rem, 8vw, 6rem)" }}>
            Simple <span className="text-[#ff4f1f]">Pricing.</span>
          </h1>
          <p className="text-gray-400 max-w-lg mx-auto leading-relaxed">
            No hidden fees. No complexity. Choose the plan that fits your workflow.
          </p>
        </div>

        {/* Plans */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto mb-16">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative border p-8 flex flex-col transition-all ${
                plan.highlight
                  ? "border-[#ff4f1f] bg-[#ff4f1f] bg-opacity-5"
                  : "border-[#1e1e1e] bg-[#111]"
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-[#ff4f1f] text-white text-xs px-4 py-1 tracking-widest font-semibold">
                    {plan.badge}
                  </span>
                </div>
              )}
              {plan.highlight && (
                <>
                  <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#ff4f1f]" />
                  <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#ff4f1f]" />
                </>
              )}

              <div className="mb-6">
                <p className="bebas text-gray-500 tracking-widest text-sm mb-2">{plan.name}</p>
                <div className="flex items-end gap-2 mb-2">
                  <span className="bebas text-white text-5xl">{plan.price}</span>
                  <span className="text-gray-500 text-sm pb-1">/{plan.period}</span>
                </div>
                <p className="text-gray-500 text-sm">{plan.description}</p>
              </div>

              <div className="flex-1 mb-8">
                {plan.features.map(f => (
                  <div key={f} className="flex items-start gap-3 mb-3">
                    <Check size={14} className="text-[#ff4f1f] mt-0.5 shrink-0" />
                    <span className="text-gray-300 text-sm">{f}</span>
                  </div>
                ))}
              </div>

              {plan.isFree ? (
                <Link
                  to={createPageUrl("Workspace")}
                  className="block text-center py-3 text-sm font-semibold tracking-widest uppercase border border-[#2a2a2a] text-gray-400 hover:border-[#ff4f1f] hover:text-white transition-colors"
                >
                  Get Started Free
                </Link>
              ) : isPro ? (
                <div className="flex items-center justify-center gap-2 py-3 border border-green-700 text-green-400 text-sm font-semibold tracking-widest uppercase">
                  <CheckCircle size={14} />
                  Current Plan
                </div>
              ) : (
                <button
                  onClick={handleUpgrade}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 py-3 text-sm font-semibold tracking-widest uppercase bg-[#ff4f1f] text-white hover:bg-[#e04418] transition-colors disabled:opacity-60"
                >
                  {loading ? <><Loader2 size={14} className="animate-spin" />Processing...</> : "Upgrade to Pro — $9/mo"}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Bottom features */}
        <div className="grid md:grid-cols-3 gap-6 border-t border-[#1a1a1a] pt-16">
          {[
            { icon: <Zap size={24} />, title: "Instant Processing", desc: "AI analysis completes in under a second for most documents." },
            { icon: <Shield size={24} />, title: "Secure Storage", desc: "Your documents and tasks are encrypted and never shared." },
            { icon: <Infinity size={24} />, title: "No Lock-in", desc: "Export all your data anytime. Cancel or switch plans freely." },
          ].map((item, i) => (
            <div key={i} className="flex gap-4">
              <div className="text-[#ff4f1f] shrink-0 mt-1">{item.icon}</div>
              <div>
                <h3 className="text-white font-semibold mb-1">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}