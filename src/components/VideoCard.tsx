import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Play, Radio, ShieldCheck } from 'lucide-react';
import { useStore } from '../lib/store';
import type { VideoItem } from '../types';

export function VideoCard({ video, progressPct }: { video: VideoItem; progressPct?: number }) {
  const { state, toggleWatchlist } = useStore();
  const saved = state.watchlist.includes(video.id);

  return (
    <article className="group rounded-2xl bg-[#091022] border border-white/10 hover:border-cyan-400/40 overflow-hidden transition flex flex-col">
      <Link to={`/watch/${video.id}`} className="relative block aspect-video overflow-hidden bg-slate-950">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/90 via-transparent to-transparent" />

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          {video.isLive ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-rose-500 text-white">
              <Radio className="w-3 h-3 animate-pulse" />
              Live
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#050914]/80 text-slate-200 border border-white/10">
              {video.category}
            </span>
          )}
        </div>

        {/* Duration */}
        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded text-[11px] font-mono bg-[#050914]/85 text-slate-100 border border-white/10">
          {video.duration}
        </span>

        {/* Hover play pill */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
          <span className="w-12 h-12 rounded-full bg-cyan-400/95 text-[#050914] flex items-center justify-center shadow-xl">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </div>

        {/* Continue watching progress bar */}
        {typeof progressPct === 'number' && progressPct > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15">
            <div className="h-full bg-cyan-400" style={{ width: `${Math.min(100, progressPct)}%` }} />
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <Link
            to={`/watch/${video.id}`}
            className="font-display font-semibold text-sm text-white group-hover:text-cyan-300 transition line-clamp-2 leading-snug"
          >
            {video.title}
          </Link>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <Link
              to={`/creator/${video.creatorUsername}`}
              className="hover:text-cyan-300 truncate transition"
            >
              {video.creatorName}
            </Link>
            <span className="shrink-0 text-[11px] text-slate-500">{video.language}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300/90 truncate">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{video.licenseType}</span>
          </span>
          <button
            type="button"
            onClick={() => toggleWatchlist(video.id)}
            aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
            className={`p-1.5 rounded-lg border transition shrink-0 ${
              saved
                ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400/30'
                : 'bg-white/5 text-slate-400 hover:text-white border-white/10'
            }`}
          >
            {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </article>
  );
}
