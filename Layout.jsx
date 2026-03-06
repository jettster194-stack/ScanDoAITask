import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useState, useEffect } from "react";
import { Menu, X, Settings, LogIn, LogOut, User } from "lucide-react";
import { base44 } from "@/api/base44Client";

function AuthButton() {
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    base44.auth.me().then(u => { setUser(u); setLoaded(true); }).catch(() => setLoaded(true));
  }, []);

  if (!loaded) return null;

  if (!user) {
    return (
      <button
        onClick={() => base44.auth.redirectToLogin(window.location.href)}
        className="flex items-center gap-2 bg-[#ff4f1f] text-white text-xs px-4 py-2 rounded-full font-semibold tracking-widest uppercase hover:bg-[#e04418] transition-colors"
      >
        <LogIn size={12} />
        Sign In
      </button>
    );
  }

  const isPro = user.role === "pro" || user.role === "admin";

  return (
    <div className="flex items-center gap-2">
      {isPro && (
        <span className="text-xs bg-[#ff4f1f] text-white px-2 py-0.5 rounded-full font-semibold tracking-widest">PRO</span>
      )}
      <button
        onClick={() => base44.auth.logout()}
        className="w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-colors"
        title={`${user.full_name} · Sign out`}
      >
        <User size={14} />
      </button>
    </div>
  );
}

export default function Layout({ children, currentPageName }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "HOME", page: "Home" },
    { label: "WORKSPACE", page: "Workspace" },
    { label: "DASHBOARD", page: "Dashboard" },
    { label: "CALENDAR", page: "Calendar" },
    { label: "INTEGRATIONS", page: "Integrations" },
    { label: "PRICING", page: "Pricing" },
  ];

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@300;400;500;600;700;900&display=swap');
        .bebas { font-family: 'Bebas Neue', sans-serif; letter-spacing: 0.05em; }
        .scando-red { color: #ff4f1f; }
        .scando-border { border: 1px solid rgba(255, 79, 31, 0.25); }
        .nav-active { color: #ff4f1f; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0d0d0d; }
        ::-webkit-scrollbar-thumb { background: #ff4f1f; border-radius: 2px; }
      `}</style>

      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4">
        {/* Language badge */}
        <div className="flex items-center gap-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-full px-3 py-1.5 text-xs font-medium">
          <span>🇺🇸</span>
          <span>EN</span>
        </div>

        {/* Center nav */}
        <div className="hidden md:flex items-center bg-[#111] border border-[#2a2a2a] rounded-full px-2 py-1 gap-1">
          <div className="flex items-center gap-1 mr-3 pl-2">
            <div className="w-5 h-5 bg-[#ff4f1f] rounded-sm flex items-center justify-center">
              <span className="text-white text-xs font-bold bebas">S</span>
            </div>
            <span className="bebas text-sm tracking-widest">SCANDO</span>
          </div>
          {navLinks.map((link) => (
            <Link
              key={link.page}
              to={createPageUrl(link.page)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest transition-colors ${
                currentPageName === link.page
                  ? "bg-[#ff4f1f] text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <AuthButton />
          <button className="w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-colors">
            <Settings size={14} />
          </button>
          <button
            className="md:hidden w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-full flex items-center justify-center"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={14} /> : <Menu size={14} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[#0d0d0d] pt-20 px-6 md:hidden">
          <div className="flex flex-col gap-4">
            {navLinks.map((link) => (
              <Link
                key={link.page}
                to={createPageUrl(link.page)}
                onClick={() => setMobileOpen(false)}
                className={`bebas text-3xl tracking-widest ${
                  currentPageName === link.page ? "scando-red" : "text-white"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Page content */}
      <main>{children}</main>
    </div>
  );
}