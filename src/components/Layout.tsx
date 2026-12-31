import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  Menu,
  Radio,
  Search,
  ShieldCheck,
  UserCircle2,
  Video,
  X,
} from 'lucide-react';
import { ASSET, SEO_LANDING_PAGES } from '../data/catalog';
import { useStore } from '../lib/store';

const MAIN_NAV = [
  { label: 'Home', to: '/' },
  { label: 'Live', to: '/live' },
  { label: 'Movies', to: '/movies' },
  { label: 'Series', to: '/series' },
  { label: 'Music', to: '/music' },
  { label: 'Gaming', to: '/gaming' },
  { label: 'Creators', to: '/creators' },
  { label: 'Channels', to: '/channels' },
  { label: 'Categories', to: '/categories' },
  { label: 'Trending', to: '/trending' },
  { label: 'About', to: '/about' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { currentUser, supabaseConnected } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/categories?q=${encodeURIComponent(q)}` : '/categories');
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050914] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050914]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-3">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <img src={ASSET.logo} alt="STREAMNEXA logo" className="w-9 h-9 rounded-lg" />
              <div className="leading-tight">
                <span className="font-display font-bold tracking-tight text-white text-lg block">
                  STREAM<span className="text-cyan-400">NEXA</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-slate-400 hidden sm:block">
                  Every Stream • Worldwide
                </span>
              </div>
            </Link>

            {/* Search */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search movies, live channels, creators..."
                className="w-full bg-[#091022] border border-white/10 focus:border-cyan-400/70 rounded-full pl-10 pr-4 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition"
              />
            </form>

            {/* Action Buttons */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <Link
                to="/automation"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 transition"
              >
                <Bot className="w-3.5 h-3.5 text-cyan-400" />
                Automation
              </Link>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                Admin
              </Link>
              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-400 text-[#050914] hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/15"
              >
                {currentUser ? (
                  <>
                    <UserCircle2 className="w-4 h-4" />
                    @{currentUser.username}
                  </>
                ) : (
                  <>
                    <Video className="w-4 h-4" />
                    Creator Studio
                  </>
                )}
              </Link>
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Desktop 11-link Main Navigation Rail */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-1 pb-2.5 overflow-x-auto no-scrollbar border-t border-white/5 pt-2"
          >
            {MAIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                  }`
                }
              >
                {item.label === 'Live' && <Radio className="w-3 h-3 text-rose-400" />}
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/blog"
              className={({ isActive }) =>
                `px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition ml-auto ${
                  isActive
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              Blog & SEO Guides
            </NavLink>
          </nav>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#091022] px-4 py-4 space-y-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search streams, movies, creators..."
                className="w-full bg-[#050914] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
              />
            </form>
            <div className="grid grid-cols-3 gap-2">
              {MAIN_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-xs font-medium text-center border transition ${
                      isActive
                        ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400/30'
                        : 'bg-[#050914]/60 text-slate-300 border-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/blog"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-xs font-medium text-center border bg-[#050914]/60 text-slate-300 border-white/5"
              >
                Blog
              </NavLink>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
              <Link
                to="/studio"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-xs font-semibold text-center bg-cyan-400 text-[#050914]"
              >
                {currentUser ? 'My Studio' : 'Creator Studio'}
              </Link>
              <Link
                to="/automation"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-xs font-medium text-center bg-white/5 text-slate-200 border border-white/10"
              >
                Automation
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-xs font-medium text-center bg-white/5 text-amber-300 border border-white/10"
              >
                Admin
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#040711] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2.5">
              <img src={ASSET.logo} alt="STREAMNEXA" className="w-8 h-8 rounded-lg" />
              <span className="font-display font-bold text-white text-base">
                STREAM<span className="text-cyan-400">NEXA</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              One Platform. Every Stream. Worldwide. Free-tier global streaming discovery & creator publishing built for organic growth.
            </p>
            <p className="text-[11px] text-slate-500">
              Backend Mode:{' '}
              <span className={supabaseConnected ? 'text-emerald-400' : 'text-cyan-300'}>
                {supabaseConnected ? 'Supabase Live Connected' : 'Zero-Config Local Mode (Supabase Ready)'}
              </span>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
              Explore Streams
            </h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/free-live-streaming" className="hover:text-cyan-300">Free Live Streaming</Link></li>
              <li><Link to="/multi-streaming-platform" className="hover:text-cyan-300">Multi-Streaming Platform</Link></li>
              <li><Link to="/movie-streaming" className="hover:text-cyan-300">Open Movie Streaming</Link></li>
              <li><Link to="/live-tv" className="hover:text-cyan-300">Authorized Live TV</Link></li>
              <li><Link to="/gaming-streaming" className="hover:text-cyan-300">Gaming Streaming</Link></li>
              <li><Link to="/music-videos" className="hover:text-cyan-300">Music Videos</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
              Creators & Growth
            </h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/free-creator-channel" className="hover:text-cyan-300">Free Creator Channel</Link></li>
              <li><Link to="/video-creators" className="hover:text-cyan-300">Video Creators Directory</Link></li>
              <li><Link to="/creators/india" className="hover:text-cyan-300">Creators in India</Link></li>
              <li><Link to="/creators/worldwide" className="hover:text-cyan-300">Creators Worldwide</Link></li>
              <li><Link to="/blog" className="hover:text-cyan-300">Streaming & SEO Blog</Link></li>
              <li><Link to="/automation" className="hover:text-cyan-300">AI Discovery & Automation</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
              Trust, Copyright & Legal
            </h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/legal/copyright" className="hover:text-cyan-300">Copyright & DMCA Takedown</Link></li>
              <li><Link to="/legal/privacy" className="hover:text-cyan-300">Privacy Policy & Data Controls</Link></li>
              <li><Link to="/legal/terms" className="hover:text-cyan-300">Terms of Service</Link></li>
              <li><Link to="/legal/cookies" className="hover:text-cyan-300">Cookie Policy</Link></li>
              <li><Link to="/about" className="hover:text-cyan-300">About STREAMNEXA</Link></li>
              <li className="text-slate-500 pt-1">Support: puneettakkar293@gmail.com</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 py-4 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>© {new Date().getFullYear()} STREAMNEXA • Zero-Budget Global Creator Platform</span>
          <span>
            {SEO_LANDING_PAGES.length} SEO hubs indexed • Strictly verified open-licensed & authorized embeds
          </span>
        </div>
      </footer>
    </div>
  );
}
