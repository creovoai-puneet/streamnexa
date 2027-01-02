import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Globe2, Search, Sparkles, Users } from 'lucide-react';
import { CATEGORIES, COUNTRIES } from '../data/catalog';
import { buildBreadcrumbSchema, useSeo } from '../lib/seo';
import { useStore } from '../lib/store';

export function CreatorsDirectoryPage() {
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('All');
  const [category, setCategory] = useState('All');

  useSeo({
    title: 'Global Video Creators Directory & Referral Leaderboard | STREAMNEXA',
    description:
      'Discover verified video creators and live streamers across India and worldwide, explore referral leaders, or launch your own free creator channel.',
    path: '/creators',
    jsonLd: buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Creators', path: '/creators' },
    ]),
  });

  const approvedCreators = useMemo(
    () => state.creators.filter((c) => c.creatorStatus === 'approved'),
    [state.creators]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return approvedCreators.filter((c) => {
      if (country !== 'All' && c.country !== country) return false;
      if (category !== 'All' && c.category !== category) return false;
      if (q) {
        const hay = `${c.channelName} ${c.displayName} ${c.username} ${c.bio} ${c.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [approvedCreators, query, country, category]);

  const leaderboard = useMemo(() => {
    const counts = new Map<string, number>();
    state.referrals.forEach((r) => {
      counts.set(r.referrerCode, (counts.get(r.referrerCode) || 0) + 1);
    });
    return approvedCreators
      .map((c) => ({ creator: c, referrals: counts.get(c.referralCode) || 0 }))
      .sort((a, b) => b.referrals - a.referrals)
      .slice(0, 5);
  }, [approvedCreators, state.referrals]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Global Creator Ecosystem
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Public Creator Directory
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            Browse verified open-licensed showcase channels and independent creators. Claim your own free public profile URL at{' '}
            <code className="text-cyan-300">streamnexa.cloud.run/creator/username</code>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/creators/india"
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
          >
            Creators in India
          </Link>
          <Link
            to="/creators/worldwide"
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
          >
            Creators Worldwide
          </Link>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Register Free Channel
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-[#091022] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creator name, @handle, topic..."
            className="w-full bg-[#050914] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none"
          />
        </div>
        <select
          aria-label="Filter creators by country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
        >
          <option value="All">All Countries</option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter creators by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Creator Cards */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {filtered.map((creator) => {
            const videoCount = state.videos.filter(
              (v) => v.creatorUsername === creator.username && v.status === 'published'
            ).length;
            return (
              <Link
                key={creator.id}
                to={`/creator/${creator.username}`}
                className="rounded-2xl bg-[#091022] border border-white/10 hover:border-cyan-400/40 overflow-hidden transition group flex flex-col"
              >
                <div className="h-24 relative overflow-hidden bg-slate-950">
                  <img
                    src={creator.bannerUrl}
                    alt={`${creator.channelName} banner`}
                    className="w-full h-full object-cover opacity-55 group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#091022] to-transparent" />
                </div>
                <div className="px-5 pb-5 -mt-7 relative flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-end gap-3">
                      <img
                        src={creator.avatarUrl}
                        alt={creator.channelName}
                        className="w-14 h-14 rounded-xl object-cover border-2 border-[#091022] shadow-lg"
                      />
                      <div className="pb-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="font-display font-semibold text-sm text-white group-hover:text-cyan-300 truncate">
                            {creator.channelName}
                          </h2>
                          {creator.verified && (
                            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">@{creator.username}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2 mt-3">{creator.bio}</p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2.5 border-t border-white/5">
                    <span className="inline-flex items-center gap-1">
                      <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                      {creator.country} • {creator.language}
                    </span>
                    <span className="text-slate-300 font-medium">{videoCount} videos</span>
                  </div>
                </div>
              </Link>
            );
          })}
          {filtered.length === 0 && (
            <div className="sm:col-span-2 rounded-2xl bg-[#091022] border border-white/10 p-10 text-center space-y-2">
              <Users className="w-7 h-7 text-slate-500 mx-auto" />
              <p className="text-sm text-white font-semibold">No creators match that filter yet.</p>
              <p className="text-xs text-slate-400">Be the first creator in this category or country!</p>
            </div>
          )}
        </div>

        {/* Referral Leaderboard Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-[#091022] border border-white/10 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-base font-bold text-white">
                Creator Referral Leaderboard
              </h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every creator gets a unique referral link in Studio. Verified creator referrals earn community spotlight placement and badge eligibility (no cash payout promises during zero-budget launch).
            </p>
            <div className="space-y-2.5">
              {leaderboard.map(({ creator, referrals }, idx) => (
                <Link
                  key={creator.id}
                  to={`/creator/${creator.username}`}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#050914]/70 hover:bg-white/5 border border-white/5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-cyan-400/15 text-cyan-300 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{creator.channelName}</p>
                      <p className="text-[11px] text-slate-400 truncate">Code: {creator.referralCode}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-amber-300 shrink-0">
                    {referrals} ref{referrals === 1 ? '' : 's'}
                  </span>
                </Link>
              ))}
            </div>
            <Link
              to="/studio"
              className="block w-full text-center py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
            >
              Get My Referral Link
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
