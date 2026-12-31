import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Radio, Search, Tv } from 'lucide-react';
import { CATEGORIES, COUNTRIES, LANGUAGES } from '../data/catalog';
import { buildBreadcrumbSchema, useSeo } from '../lib/seo';
import { useStore } from '../lib/store';
import { VideoCard } from '../components/VideoCard';
import type { CategoryName } from '../types';

interface CatalogPageProps {
  mode:
    | 'live'
    | 'movies'
    | 'series'
    | 'music'
    | 'gaming'
    | 'channels'
    | 'categories'
    | 'trending';
}

const MODE_META: Record<
  CatalogPageProps['mode'],
  { title: string; heading: string; subtitle: string; defaultCategory?: CategoryName; path: string }
> = {
  live: {
    title: 'Live Streams & Authorized Broadcast Channels | STREAMNEXA',
    heading: 'Live Streams & Broadcast Channels',
    subtitle: 'Authorized YouTube Live, Twitch, and public-domain orbital & creator broadcasts.',
    defaultCategory: 'Live Channels',
    path: '/live',
  },
  movies: {
    title: 'Open-Licensed & Public Domain Movies | STREAMNEXA',
    heading: 'Movies — Open Cinema & Public Domain Classics',
    subtitle: 'Verified Public Domain feature films and Creative Commons CC-BY cinema.',
    defaultCategory: 'Movies',
    path: '/movies',
  },
  series: {
    title: 'Web Series & Open Animated Anthologies | STREAMNEXA',
    heading: 'Web Series & Open Anthologies',
    subtitle: 'Episodic sci-fi, animated shorts, and creator web series released legally.',
    defaultCategory: 'Web Series',
    path: '/series',
  },
  music: {
    title: 'Music Videos & 24/7 Creator Radio | STREAMNEXA',
    heading: 'Music Videos & Soundstage',
    subtitle: 'Authorized music channels, focus streams, and open orchestral sessions.',
    defaultCategory: 'Music Videos',
    path: '/music',
  },
  gaming: {
    title: 'Gaming Streams & Indie Game Creators | STREAMNEXA',
    heading: 'Gaming Arena & Indie Game Streams',
    subtitle: 'Live gameplay streams, esports creators, and open game-development broadcasts.',
    defaultCategory: 'Gaming',
    path: '/gaming',
  },
  channels: {
    title: 'Multi-Platform Live Channels Directory | STREAMNEXA',
    heading: 'Connected Multi-Platform Channels',
    subtitle: 'YouTube Live, Twitch, and Facebook Live channels managed by STREAMNEXA creators.',
    path: '/channels',
  },
  categories: {
    title: 'Browse All Streaming Categories & Search | STREAMNEXA',
    heading: 'Explore All Categories',
    subtitle: 'Filter verified streams by category, country, language, or keyword.',
    path: '/categories',
  },
  trending: {
    title: 'Trending & Recently Added Streams | STREAMNEXA',
    heading: 'Trending & Recently Added',
    subtitle: 'Freshly published creator videos and most-watched open streams on STREAMNEXA.',
    path: '/trending',
  },
};

export function CatalogPage({ mode }: CatalogPageProps) {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const meta = MODE_META[mode];

  const [query, setQuery] = useState(params.get('q') || '');
  const [category, setCategory] = useState<CategoryName | 'All'>(meta.defaultCategory || 'All');
  const [country, setCountry] = useState<string>('All');
  const [language, setLanguage] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'recent' | 'views'>(mode === 'trending' ? 'views' : 'recent');

  useSeo({
    title: meta.title,
    description: meta.subtitle,
    path: meta.path,
    jsonLd: buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: meta.heading, path: meta.path },
    ]),
  });

  const publishedVideos = useMemo(
    () => state.videos.filter((v) => v.status === 'published'),
    [state.videos]
  );

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedVideos
      .filter((v) => {
        if (mode === 'live' && !v.isLive && v.category !== 'Live Channels') return false;
        if (category !== 'All' && v.category !== category) return false;
        if (country !== 'All' && v.country !== country) return false;
        if (language !== 'All' && v.language !== language) return false;
        if (q) {
          const hay = `${v.title} ${v.description} ${v.creatorName} ${v.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'views'
          ? b.views - a.views || b.createdAt.localeCompare(a.createdAt)
          : b.createdAt.localeCompare(a.createdAt)
      );
  }, [publishedVideos, mode, category, country, language, query, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            STREAMNEXA Discovery
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            {meta.heading}
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">{meta.subtitle}</p>
        </div>
        <Link
          to="/studio"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400 text-[#050914] font-semibold text-xs self-start md:self-auto"
        >
          Submit Your Channel / Video
        </Link>
      </div>

      {/* Live & Channels Multi-Platform Embed Board */}
      {(mode === 'live' || mode === 'channels') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-400" />
              Authorized Multi-Platform Channels ({state.liveChannels.length})
            </h2>
            <Link to="/studio" className="text-xs text-cyan-300 hover:underline">
              Connect YouTube / Twitch / Facebook Live →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {state.liveChannels.map((ch) => (
              <div
                key={ch.id}
                className="rounded-2xl bg-[#091022] border border-white/10 overflow-hidden flex flex-col"
              >
                <div className="aspect-video bg-black relative">
                  {ch.status === 'live' ? (
                    <iframe
                      src={ch.embedUrl}
                      title={ch.streamTitle}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <img
                      src={ch.thumbnailUrl}
                      alt={ch.streamTitle}
                      className="w-full h-full object-cover opacity-80"
                    />
                  )}
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] uppercase font-semibold text-cyan-300">
                        {ch.platform.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                          ch.status === 'live'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-400/15 text-amber-300'
                        }`}
                      >
                        {ch.status}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-sm text-white mt-1">
                      {ch.streamTitle}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {ch.channelHandle} •{' '}
                      <Link
                        to={`/creator/${ch.creatorUsername}`}
                        className="text-cyan-300 hover:underline"
                      >
                        @{ch.creatorUsername}
                      </Link>
                    </p>
                  </div>
                  {ch.scheduledAt && ch.status === 'scheduled' && (
                    <p className="text-[11px] text-amber-300 pt-2 border-t border-white/5">
                      Scheduled: {new Date(ch.scheduledAt).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <section className="rounded-2xl bg-[#091022] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value) setParams({ q: e.target.value });
              else setParams({});
            }}
            placeholder="Filter by title, tag, or creator..."
            className="w-full bg-[#050914] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-cyan-400/60"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value as CategoryName | 'All')}
          className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by country"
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

        <div className="flex gap-2">
          <select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="flex-1 bg-[#050914] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-slate-200 outline-none"
          >
            <option value="All">All Languages</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'recent' ? 'views' : 'recent'))}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 inline-flex items-center gap-1 shrink-0"
          >
            <Filter className="w-3.5 h-3.5 text-cyan-400" />
            {sortBy === 'recent' ? 'Newest' : 'Most Viewed'}
          </button>
        </div>
      </section>

      {/* Video Results */}
      {filteredVideos.length === 0 ? (
        <div className="rounded-2xl bg-[#091022] border border-white/10 p-12 text-center space-y-3">
          <Tv className="w-8 h-8 text-slate-500 mx-auto" />
          <h3 className="font-display text-lg font-semibold text-white">No matching streams found</h3>
          <p className="text-xs text-slate-400">
            Try clearing your filters or publish a verified creator stream in Studio.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setCountry('All');
              setLanguage('All');
              setParams({});
            }}
            className="px-4 py-2 rounded-lg bg-cyan-400 text-[#050914] text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredVideos.map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
