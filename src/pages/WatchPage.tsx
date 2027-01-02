import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Cloud,
  Flag,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { isDirectPlayableMediaUrl } from '../lib/cloudStorage';
import { buildBreadcrumbSchema, useSeo } from '../lib/seo';
import { SITE_URL } from '../lib/supabase';
import { useStore } from '../lib/store';
import { VideoCard } from '../components/VideoCard';

export function WatchPage() {
  const { id } = useParams<{ id: string }>();
  const {
    state,
    recordVideoView,
    toggleWatchlist,
    updateWatchProgress,
    submitContentReport,
  } = useStore();

  const video = state.videos.find((v) => v.id === id);
  const creator = state.creators.find((c) => c.username === video?.creatorUsername);
  const saved = video ? state.watchlist.includes(video.id) : false;

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Broken embed or playback error');
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [usingBackupCloud, setUsingBackupCloud] = useState(false);

  useEffect(() => {
    setUsingBackupCloud(false);
    if (video?.id) {
      recordVideoView(video.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id]);

  const videoJsonLd = useMemo(() => {
    if (!video) return undefined;
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: video.title,
        description: video.description,
        thumbnailUrl: video.thumbnailUrl.startsWith('http')
          ? video.thumbnailUrl
          : `${SITE_URL}/assets/hero-cinema.jpg`,
        uploadDate: video.createdAt,
        embedUrl: video.embedUrl,
        author: {
          '@type': 'Person',
          name: video.creatorName,
        },
      },
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: video.category, path: '/categories' },
        { name: video.title, path: `/watch/${video.id}` },
      ]),
    ];
  }, [video]);

  useSeo({
    title: video ? `${video.title} | STREAMNEXA` : 'Stream Not Found | STREAMNEXA',
    description: video?.description || 'Watch verified streams on STREAMNEXA.',
    path: `/watch/${id || ''}`,
    type: 'video.other',
    jsonLd: videoJsonLd,
  });

  if (!video) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Stream not found</h1>
        <p className="text-sm text-slate-400">
          This video may have been removed or set to draft by its creator.
        </p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-sm font-semibold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const related = state.videos
    .filter((v) => v.status === 'published' && v.id !== video.id)
    .sort((a, b) => (a.category === video.category ? -1 : 1) - (b.category === video.category ? -1 : 1))
    .slice(0, 4);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitContentReport({
      videoId: video.id,
      reporterEmail: reportEmail.trim() || 'anonymous@viewer',
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setReportSubmitted(true);
    setReportDetails('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Player + Details */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl aspect-video">
            {isDirectPlayableMediaUrl(
              usingBackupCloud && video.backupEmbedUrl ? video.backupEmbedUrl : video.embedUrl,
              video.sourceType
            ) ? (
              <video
                key={usingBackupCloud ? 'backup' : 'primary'}
                src={
                  usingBackupCloud && video.backupEmbedUrl ? video.backupEmbedUrl : video.embedUrl
                }
                poster={video.thumbnailUrl}
                controls
                playsInline
                preload="metadata"
                onError={() => {
                  if (!usingBackupCloud && video.backupEmbedUrl) {
                    setUsingBackupCloud(true);
                  }
                }}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <iframe
                src={
                  usingBackupCloud && video.backupEmbedUrl ? video.backupEmbedUrl : video.embedUrl
                }
                title={video.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                {video.category}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                {video.licenseType}
              </span>
              {video.storageProviderName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                  <Cloud className="w-3.5 h-3.5" />
                  {usingBackupCloud ? `Failover Mirror Active` : video.storageProviderName}
                </span>
              )}
              {video.backupEmbedUrl && (
                <button
                  type="button"
                  onClick={() => setUsingBackupCloud((v) => !v)}
                  className="px-2.5 py-1 rounded-full text-[11px] bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
                >
                  {usingBackupCloud ? 'Switch to Primary Cloud' : 'Switch to Failover Cloud'}
                </button>
              )}
              <span className="text-xs text-slate-400 ml-auto">
                {video.views} recorded views • {video.language} • {video.country}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {video.title}
            </h1>

            {/* Action bar */}
            <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-white/10">
              <button
                type="button"
                onClick={() => toggleWatchlist(video.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  saved
                    ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400/35'
                    : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                }`}
              >
                {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {saved ? 'Saved in Watchlist' : 'Add to Watchlist'}
              </button>

              <button
                type="button"
                onClick={() => updateWatchProgress(video.id, 100)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Mark Watched
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
              >
                <Share2 className="w-4 h-4 text-cyan-400" />
                {copied ? 'Link Copied!' : 'Share'}
              </button>

              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 border border-white/10 ml-auto"
              >
                <Flag className="w-3.5 h-3.5" />
                Report
              </button>

              <Link
                to={`/legal/copyright?url=${encodeURIComponent(window.location.href)}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 border border-amber-400/25"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Copyright / DMCA
              </Link>
            </div>

            {reportOpen && (
              <form
                onSubmit={handleReportSubmit}
                className="rounded-2xl bg-[#091022] border border-rose-500/30 p-4 space-y-3"
              >
                <h3 className="font-display text-sm font-semibold text-white">
                  Report Content to Moderation Queue
                </h3>
                {reportSubmitted ? (
                  <p className="text-xs text-emerald-300">
                    Thank you. Your report has been logged for administrator review.
                  </p>
                ) : (
                  <>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <select
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        className="bg-[#050914] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                      >
                        <option>Broken embed or playback error</option>
                        <option>Suspected copyright infringement</option>
                        <option>Misleading metadata or category</option>
                        <option>Abusive or unsafe content</option>
                      </select>
                      <input
                        type="email"
                        value={reportEmail}
                        onChange={(e) => setReportEmail(e.target.value)}
                        placeholder="Your email (optional)"
                        className="bg-[#050914] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Describe the issue clearly..."
                      className="w-full bg-[#050914] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold"
                    >
                      Submit Report
                    </button>
                  </>
                )}
              </form>
            )}

            {/* Creator Card */}
            <div className="rounded-2xl bg-[#091022] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={creator?.avatarUrl || video.thumbnailUrl}
                  alt={video.creatorName}
                  className="w-12 h-12 rounded-xl object-cover border border-white/10"
                />
                <div>
                  <Link
                    to={`/creator/${video.creatorUsername}`}
                    className="font-display font-semibold text-sm text-white hover:text-cyan-300 flex items-center gap-1.5"
                  >
                    {video.creatorName}
                    {creator?.verified && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                  </Link>
                  <p className="text-xs text-slate-400">
                    @{video.creatorUsername} • {creator?.country || video.country}
                  </p>
                </div>
              </div>
              <Link
                to={`/creator/${video.creatorUsername}`}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white text-center"
              >
                Visit Creator Channel
              </Link>
            </div>

            {/* Description & Tags */}
            <div className="rounded-2xl bg-[#091022] border border-white/10 p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold text-white">About this stream</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{video.description}</p>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {video.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/categories?q=${encodeURIComponent(tag)}`}
                    className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-cyan-400/15 text-[11px] text-slate-300 hover:text-cyan-300 transition"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Related Streams Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Related Streams</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {related.map((item) => (
              <VideoCard key={item.id} video={item} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
