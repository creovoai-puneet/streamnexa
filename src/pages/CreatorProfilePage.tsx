import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Globe2, Radio, Share2, Youtube } from 'lucide-react';
import { buildBreadcrumbSchema, useSeo } from '../lib/seo';
import { SITE_URL } from '../lib/supabase';
import { useStore } from '../lib/store';
import { VideoCard } from '../components/VideoCard';

export function CreatorProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { state } = useStore();
  const [copied, setCopied] = useState(false);

  const creator = state.creators.find(
    (c) => c.username.toLowerCase() === (username || '').toLowerCase()
  );

  useSeo({
    title: creator
      ? `${creator.channelName} (@${creator.username}) | STREAMNEXA Creator`
      : 'Creator Not Found | STREAMNEXA',
    description:
      creator?.bio || 'Explore creator channels and authorized video collections on STREAMNEXA.',
    path: `/creator/${username || ''}`,
    type: 'profile',
    jsonLd: creator
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            mainEntity: {
              '@type': 'Person',
              name: creator.channelName,
              alternateName: `@${creator.username}`,
              description: creator.bio,
              url: `${SITE_URL}/creator/${creator.username}`,
            },
          },
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Creators', path: '/creators' },
            { name: creator.channelName, path: `/creator/${creator.username}` },
          ]),
        ]
      : undefined,
  });

  if (!creator) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Creator channel not found</h1>
        <p className="text-sm text-slate-400">
          Want to claim <code className="text-cyan-300">/creator/{username}</code> for free?
        </p>
        <Link
          to="/studio"
          className="inline-block px-5 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-sm font-semibold"
        >
          Claim This Username in Studio
        </Link>
      </div>
    );
  }

  const creatorVideos = state.videos.filter(
    (v) => v.creatorUsername === creator.username && v.status === 'published'
  );
  const creatorLive = state.liveChannels.filter((c) => c.creatorUsername === creator.username);
  const publicUrl = `${SITE_URL}/creator/${creator.username}`;

  const copyProfileUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="pb-12">
      {/* Banner */}
      <div className="relative h-48 sm:h-64 bg-slate-950 border-b border-white/10 overflow-hidden">
        <img
          src={creator.bannerUrl}
          alt={`${creator.channelName} banner`}
          className="w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050914] via-[#050914]/40 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-14 relative space-y-10">
        {/* Profile Header Card */}
        <div className="rounded-3xl bg-[#091022]/95 border border-white/15 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <img
              src={creator.avatarUrl}
              alt={creator.channelName}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-cyan-400/40 shrink-0"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {creator.channelName}
                </h1>
                {creator.verified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified Creator
                  </span>
                )}
                {creator.isShowcase && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-slate-300 border border-white/10">
                    Open-Licensed Showcase
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                <span>@{creator.username}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                  {creator.country}
                </span>
                <span>•</span>
                <span>{creator.language}</span>
                <span>•</span>
                <span>{creator.category}</span>
              </p>
              <p className="text-sm text-slate-300 max-w-2xl pt-1">{creator.bio}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={copyProfileUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold hover:bg-cyan-300"
            >
              <Share2 className="w-3.5 h-3.5" />
              {copied ? 'Profile URL Copied!' : 'Share Channel'}
            </button>
            {creator.socialLinks.youtube && (
              <a
                href={creator.socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
              >
                <Youtube className="w-4 h-4 text-rose-400" />
                YouTube
              </a>
            )}
            {creator.socialLinks.website && (
              <a
                href={creator.socialLinks.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
              >
                <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                Website
              </a>
            )}
          </div>
        </div>

        {/* Connected Live Channels */}
        {creatorLive.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Radio className="w-5 h-5 text-rose-400" />
              Connected Live Channels
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {creatorLive.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-2xl bg-[#091022] border border-white/10 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] uppercase font-semibold text-cyan-300">
                      {ch.platform.replace('_', ' ')} • {ch.status}
                    </span>
                    <h3 className="font-display font-semibold text-sm text-white mt-0.5">
                      {ch.streamTitle}
                    </h3>
                    <p className="text-xs text-slate-400">{ch.channelHandle}</p>
                  </div>
                  <Link
                    to="/live"
                    className="px-3.5 py-2 rounded-lg bg-cyan-400/15 text-cyan-300 text-xs font-semibold shrink-0"
                  >
                    Watch Live
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Creator Videos */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Published Videos ({creatorVideos.length})
          </h2>
          {creatorVideos.length === 0 ? (
            <div className="rounded-2xl bg-[#091022] border border-white/10 p-10 text-center text-sm text-slate-400">
              No published videos yet on this channel.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {creatorVideos.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
