import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Bot,
  CheckCircle2,
  Compass,
  Globe2,
  Play,
  Radio,
  Sparkles,
  Tv,
  Users,
} from 'lucide-react';
import { ASSET, BLOG_ARTICLES, CATEGORIES, SEO_LANDING_PAGES } from '../data/catalog';
import { useSeo } from '../lib/seo';
import { useStore } from '../lib/store';
import { VideoCard } from '../components/VideoCard';
import type { CategoryName } from '../types';

export function HomePage() {
  const { state } = useStore();
  const [activeCategory, setActiveCategory] = useState<CategoryName | 'All'>('All');

  useSeo({
    title: 'STREAMNEXA — One Platform. Every Stream. Worldwide.',
    description:
      'Discover authorized live channels, open-licensed movies, gaming, music, and create your free global creator channel on STREAMNEXA.',
    path: '/',
  });

  const publishedVideos = useMemo(
    () => state.videos.filter((v) => v.status === 'published'),
    [state.videos]
  );

  const filteredVideos = useMemo(
    () =>
      activeCategory === 'All'
        ? publishedVideos
        : publishedVideos.filter((v) => v.category === activeCategory),
    [publishedVideos, activeCategory]
  );

  const continueWatching = useMemo(() => {
    return state.watchHistory
      .map((entry) => {
        const video = publishedVideos.find((v) => v.id === entry.videoId);
        return video ? { video, progressPct: entry.progressPct } : null;
      })
      .filter((x): x is { video: (typeof publishedVideos)[number]; progressPct: number } => Boolean(x));
  }, [state.watchHistory, publishedVideos]);

  const watchlistVideos = useMemo(
    () => publishedVideos.filter((v) => state.watchlist.includes(v.id)),
    [publishedVideos, state.watchlist]
  );

  const liveChannels = state.liveChannels;
  const approvedCreators = state.creators.filter((c) => c.creatorStatus === 'approved');

  return (
    <div className="space-y-14 pb-8">
      {/* Cinematic Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img
            src={ASSET.heroCinema}
            alt="STREAMNEXA global cinema and live streaming stage"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050914] via-[#050914]/90 to-[#050914]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050914] via-transparent to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-400/10 border border-cyan-400/30 text-cyan-300 text-[11px] sm:text-xs font-medium max-w-full">
              <Globe2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Global Streaming & Creator Platform • ₹0 Launch</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] break-words">
              One Platform. <span className="text-cyan-400">Every Stream.</span> Worldwide.
            </h1>

            <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
              Watch authorized live broadcasts, verified Public Domain & CC-BY cinema, gaming, and music — or launch your free global creator channel with organic Google SEO built in.
            </p>

            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              <Link
                to="/watch/nasa-iss-live"
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-cyan-400 text-[#050914] font-semibold text-xs sm:text-sm hover:bg-cyan-300 transition shadow-lg shadow-cyan-500/20"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch Live Now
              </Link>
              <Link
                to="/studio"
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm border border-white/15 transition"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                Launch Free Channel
              </Link>
              <Link
                to="/automation"
                className="inline-flex items-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl bg-[#091022]/80 hover:bg-[#091022] text-slate-200 font-medium text-xs sm:text-sm border border-white/10 transition"
              >
                <Bot className="w-4 h-4 text-cyan-400" />
                AI Discovery Hub
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2 max-w-lg">
              <div className="rounded-xl bg-[#091022]/85 border border-white/10 p-3 min-w-0">
                <div className="font-display text-base sm:text-lg font-bold text-white">{publishedVideos.length}</div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 leading-tight">Verified Streams</div>
              </div>
              <div className="rounded-xl bg-[#091022]/85 border border-white/10 p-3 min-w-0">
                <div className="font-display text-base sm:text-lg font-bold text-cyan-400">{approvedCreators.length}</div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 leading-tight">Creator Channels</div>
              </div>
              <div className="rounded-xl bg-[#091022]/85 border border-white/10 p-3 min-w-0">
                <div className="font-display text-base sm:text-lg font-bold text-amber-400">₹0</div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 leading-tight">Creator Cost</div>
              </div>
            </div>
          </div>

          {/* Spotlight Live Card */}
          <div className="lg:col-span-5 min-w-0">
            <div className="rounded-2xl bg-[#091022]/90 border border-white/15 p-4 sm:p-5 space-y-4 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  Authorized Live Channels
                </span>
                <Link to="/live" className="text-xs text-cyan-300 hover:underline">
                  All Live →
                </Link>
              </div>
              <div className="space-y-3">
                {liveChannels.slice(0, 3).map((ch) => (
                  <Link
                    key={ch.id}
                    to="/live"
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[#050914]/80 hover:bg-white/5 border border-white/5 transition"
                  >
                    <img
                      src={ch.thumbnailUrl}
                      alt={ch.streamTitle}
                      className="w-20 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">{ch.streamTitle}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {ch.channelHandle} • {ch.platform.replace('_', ' ')}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        ch.status === 'live'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {ch.status}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        {/* Continue Watching (shown when user has started watching) */}
        {continueWatching.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Tv className="w-5 h-5 text-cyan-400" />
                Continue Watching
              </h2>
              <Link to="/trending" className="text-xs text-cyan-300 hover:underline">
                Browse All →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {continueWatching.slice(0, 4).map(({ video, progressPct }) => (
                <VideoCard key={video.id} video={video} progressPct={progressPct} />
              ))}
            </div>
          </section>
        )}

        {/* Entertainment Library with Category Filter */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Verified Entertainment Library
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Public Domain classics, Creative Commons CC-BY cinema, NASA broadcasts, and authorized creator embeds.
              </p>
            </div>
            <Link
              to="/categories"
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
            >
              Advanced Filters <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition ${
                  activeCategory === cat
                    ? 'bg-cyan-400 text-[#050914] border-cyan-400 font-semibold'
                    : 'bg-[#091022] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </section>

        {/* Personal Watchlist */}
        {watchlistVideos.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-amber-400" />
                Your Watchlist ({watchlistVideos.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {watchlistVideos.slice(0, 4).map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          </section>
        )}

        {/* Featured Creators Directory */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-400" />
                Featured Global Creators
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Every creator receives a public indexable URL: streamnexa.cloud.run/creator/username
              </p>
            </div>
            <Link to="/creators" className="text-xs font-medium text-cyan-300 hover:underline">
              All Creators →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {approvedCreators.slice(0, 6).map((creator) => (
              <Link
                key={creator.id}
                to={`/creator/${creator.username}`}
                className="rounded-2xl bg-[#091022] border border-white/10 hover:border-cyan-400/40 p-5 flex items-start gap-4 transition group"
              >
                <img
                  src={creator.avatarUrl}
                  alt={creator.channelName}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display font-semibold text-sm text-white group-hover:text-cyan-300 truncate">
                      {creator.channelName}
                    </h3>
                    {creator.verified && (
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    @{creator.username} • {creator.country} • {creator.category}
                  </p>
                  <p className="text-xs text-slate-400 line-clamp-2 pt-1">{creator.bio}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Organic Google SEO Discovery Hubs */}
        <section className="rounded-3xl bg-gradient-to-br from-[#091022] to-[#0b1530] border border-white/10 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <Compass className="w-5 h-5 text-cyan-400" />
                Explore Streaming & Creator Hubs
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Dedicated SEO-indexed pages for viewers and creators searching across India and worldwide.
              </p>
            </div>
            <Link
              to="/free-creator-channel"
              className="text-xs font-semibold px-4 py-2 rounded-lg bg-cyan-400 text-[#050914] self-start sm:self-auto"
            >
              Claim Free Channel
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {SEO_LANDING_PAGES.map((hub) => (
              <Link
                key={hub.path}
                to={hub.path}
                className="px-3.5 py-2.5 rounded-xl bg-[#050914]/70 hover:bg-cyan-400/10 border border-white/10 hover:border-cyan-400/35 text-xs font-medium text-slate-200 hover:text-cyan-200 transition truncate"
              >
                {hub.badge}
              </Link>
            ))}
          </div>
        </section>

        {/* Original Creator & Streaming Blog Preview */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">
              Creator Playbook & Streaming Guides
            </h2>
            <Link to="/blog" className="text-xs text-cyan-300 hover:underline">
              Read All Articles →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {BLOG_ARTICLES.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className="rounded-2xl bg-[#091022] border border-white/10 hover:border-cyan-400/40 overflow-hidden transition flex flex-col"
              >
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full aspect-video object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-cyan-400">
                      {post.category} • {post.readTime}
                    </span>
                    <h3 className="font-display font-semibold text-sm text-white line-clamp-2">
                      {post.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{post.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
