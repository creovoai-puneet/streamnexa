import React, { useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Copy,
  Download,
  Mail,
  Search,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { CATEGORIES, COUNTRIES, SEO_LANDING_PAGES } from '../data/catalog';
import { useSeo } from '../lib/seo';
import { SITE_URL } from '../lib/supabase';
import { useStore } from '../lib/store';
import type { CategoryName } from '../types';

interface DiscoveredChannel {
  channelId: string;
  title: string;
  description: string;
  thumbnail: string;
  publishedAt: string;
  country: string;
  category: CategoryName;
  channelUrl: string;
  emerging: boolean;
}

export function AutomationPage() {
  const { state, createInvitation, updateInvitationStatus, checkDuplicateVideo } = useStore();

  useSeo({
    title: 'AI Creator Acquisition, YouTube Discovery & SEO Automation | STREAMNEXA',
    description:
      'Discover public YouTube creators via official API, generate compliant opt-in invitations, build SEO metadata, check duplicates, and update sitemaps.',
    path: '/automation',
  });

  // Creator discovery via /api/youtube-discover
  const [discQuery, setDiscQuery] = useState('');
  const [discCountry, setDiscCountry] = useState('India');
  const [discCategory, setDiscCategory] = useState<CategoryName>('Gaming');
  const [discLoading, setDiscLoading] = useState(false);
  const [discNotice, setDiscNotice] = useState<string | null>(null);
  const [discovered, setDiscovered] = useState<DiscoveredChannel[]>([]);

  // Opt-in invitation builder
  const [invChannel, setInvChannel] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invCountry, setInvCountry] = useState('India');
  const [invCategory, setInvCategory] = useState<CategoryName>('Gaming');
  const [invOptIn, setInvOptIn] = useState(false);
  const [invFeedback, setInvFeedback] = useState<string | null>(null);

  // AI SEO metadata & duplicate helper
  const [metaInputTitle, setMetaInputTitle] = useState('');
  const [metaInputUrl, setMetaInputUrl] = useState('');
  const [metaCategory, setMetaCategory] = useState<CategoryName>('Education');
  const [copiedMeta, setCopiedMeta] = useState(false);

  const generatedMeta = useMemo(() => {
    const clean = metaInputTitle.trim() || 'Independent Creator Video Stream';
    const suggestedTitle = `${clean} — Watch Free on STREAMNEXA (${metaCategory})`;
    const suggestedDescription = `Stream "${clean}" in ${metaCategory} on STREAMNEXA. Verified authorized playback, mobile-first player, and direct creator attribution worldwide.`;
    const keywords = [
      metaCategory.toLowerCase(),
      'streamnexa',
      'free streaming',
      ...clean
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .slice(0, 5),
    ];
    const duplicate = checkDuplicateVideo(metaInputTitle, metaInputUrl);
    return { suggestedTitle, suggestedDescription, keywords, duplicate };
  }, [metaInputTitle, metaInputUrl, metaCategory, checkDuplicateVideo]);

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscLoading(true);
    setDiscNotice(null);
    try {
      const apiBase = import.meta.env.BASE_URL || '/';
      const url = `${apiBase}api/youtube-discover?q=${encodeURIComponent(discQuery)}&country=${encodeURIComponent(discCountry)}&category=${encodeURIComponent(discCategory)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Static preview host detected — deploy to Cloudflare Pages with YOUTUBE_API_KEY to activate live YouTube Data API v3 calls.');
      }
      const data = (await res.json()) as {
        configured: boolean;
        message?: string;
        error?: string;
        channels?: DiscoveredChannel[];
      };
      if (!data.configured) {
        setDiscNotice(
          data.message ||
            'Set YOUTUBE_API_KEY in Cloudflare Pages environment variables to query the official YouTube Data API v3.'
        );
        setDiscovered([]);
      } else if (data.error) {
        setDiscNotice(data.error);
        setDiscovered([]);
      } else {
        setDiscovered(data.channels || []);
        setDiscNotice(`Fetched ${(data.channels || []).length} public channels via official YouTube Data API v3.`);
      }
    } catch (err) {
      setDiscNotice(
        err instanceof Error
          ? err.message
          : 'YouTube Discovery endpoint requires Cloudflare Pages Functions + YOUTUBE_API_KEY.'
      );
      setDiscovered([]);
    } finally {
      setDiscLoading(false);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvFeedback(null);
    if (!invChannel.trim()) return;

    const draft = `Hi ${invChannel.trim()},\n\nWe noticed your ${invCategory} content for audiences in ${invCountry} and would love to invite you to claim a free creator profile on STREAMNEXA (${SITE_URL}/free-creator-channel).\n\nWhat you get at ₹0 cost:\n- Public creator URL (${SITE_URL}/creator/${invChannel.toLowerCase().replace(/[^a-z0-9]+/g, '')})\n- Authorized YouTube / Twitch live embed hub\n- Google SEO VideoObject indexing & referral leaderboard\n\nReply or opt out anytime via the unsubscribe link.\n— STREAMNEXA Creator Desk`;

    const record = createInvitation({
      channelName: invChannel,
      country: invCountry,
      category: invCategory,
      contactEmail: invEmail,
      optInConfirmed: invOptIn,
      emailDraft: draft,
    });

    if (invOptIn && invEmail.trim()) {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL || '/'}api/invite`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channelName: record.channelName,
            recipientEmail: record.contactEmail,
            optInConfirmed: true,
            invitationSlug: record.invitationSlug,
            unsubscribeToken: record.unsubscribeToken,
            customMessage: draft,
          }),
        });
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as { sent?: boolean; message?: string };
          if (data.sent) {
            updateInvitationStatus(record.id, 'sent');
            setInvFeedback(`Compliant opt-in invitation sent to ${record.contactEmail}.`);
          } else {
            setInvFeedback(data.message || 'Draft created! Configure RESEND_API_KEY on Cloudflare Pages to send emails.');
          }
        } else {
          setInvFeedback('Compliant invitation draft saved! Copy the text below or deploy to Cloudflare Pages with RESEND_API_KEY.');
        }
      } catch {
        setInvFeedback('Compliant invitation draft saved locally! Copy the draft to send via your authorized business inbox.');
      }
    } else {
      setInvFeedback('Saved as draft only. Sending requires checking recipient opt-in / permitted contact confirmation.');
    }

    setInvChannel('');
    setInvEmail('');
    setInvOptIn(false);
  };

  const sitemapXml = useMemo(() => {
    const urls = [
      '/',
      '/live',
      '/movies',
      '/series',
      '/music',
      '/gaming',
      '/creators',
      '/channels',
      '/categories',
      '/trending',
      '/blog',
      ...SEO_LANDING_PAGES.map((p) => p.path),
      ...state.creators.filter((c) => c.creatorStatus === 'approved').map((c) => `/creator/${c.username}`),
      ...state.videos.filter((v) => v.status === 'published').map((v) => `/watch/${v.id}`),
    ];
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
  }, [state.creators, state.videos]);

  const downloadSitemap = () => {
    const blob = new Blob([sitemapXml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-400">
          <Bot className="w-4 h-4" />
          AI Discovery & Organic Growth Engine
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          Automation & Creator Acquisition Dashboard
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 max-w-3xl">
          Official YouTube Data API v3 channel discovery (zero scraping), compliant opt-in creator invitations with unsubscribe links, SEO metadata drafting, duplicate checks, and live sitemap export.
        </p>
      </div>

      {/* 1. OFFICIAL YOUTUBE DATA API v3 DISCOVERY */}
      <section className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Youtube className="w-5 h-5 text-rose-400" />
            Official YouTube Creator Discovery (API v3)
          </h2>
          <span className="text-[11px] text-slate-400">
            Endpoint: <code className="text-cyan-300">/api/youtube-discover</code> (server secret <code className="text-amber-300">YOUTUBE_API_KEY</code>)
          </span>
        </div>

        <form onSubmit={handleDiscover} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={discQuery}
            onChange={(e) => setDiscQuery(e.target.value)}
            placeholder="Topic (e.g. indie film, coding, bgmi)"
            className="bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
          />
          <select
            value={discCountry}
            onChange={(e) => setDiscCountry(e.target.value)}
            className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={discCategory}
            onChange={(e) => setDiscCategory(e.target.value as CategoryName)}
            className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={discLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#050914] text-xs font-semibold"
          >
            <Search className="w-3.5 h-3.5" />
            {discLoading ? 'Searching...' : 'Discover Creators'}
          </button>
        </form>

        {discNotice && (
          <div className="rounded-xl bg-[#050914] border border-cyan-400/25 p-3.5 text-xs text-cyan-200">
            {discNotice}
          </div>
        )}

        {discovered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {discovered.map((ch) => (
              <div
                key={ch.channelId}
                className="rounded-xl bg-[#050914] border border-white/10 p-4 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  {ch.thumbnail && (
                    <img src={ch.thumbnail} alt={ch.title} className="w-11 h-11 rounded-full object-cover" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{ch.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {ch.country} • {ch.emerging ? 'Emerging Creator' : 'Established'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2">{ch.description}</p>
                <button
                  type="button"
                  onClick={() => {
                    setInvChannel(ch.title);
                    setInvCountry(ch.country);
                    setInvCategory(ch.category);
                  }}
                  className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-cyan-300"
                >
                  Prepare Opt-In Invitation
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. COMPLIANT OPT-IN INVITATIONS + AI METADATA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-cyan-400" />
            Compliant Creator Invitation Workflow
          </h2>
          <p className="text-xs text-slate-400">
            Generate personalized invitation drafts and invitation landing links. Emails are never sent in bulk or without recipient opt-in/business contact consent. Every invite includes a one-click unsubscribe link.
          </p>

          <form onSubmit={handleCreateInvite} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={invChannel}
                onChange={(e) => setInvChannel(e.target.value)}
                placeholder="Creator / Channel Name *"
                className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                placeholder="Permitted business contact email"
                className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={invCountry}
                onChange={(e) => setInvCountry(e.target.value)}
                className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={invCategory}
                onChange={(e) => setInvCategory(e.target.value as CategoryName)}
                className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={invOptIn}
                onChange={(e) => setInvOptIn(e.target.checked)}
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                I confirm this creator opted in or publicly listed this contact email for creator partnership invitations (required before email dispatch).
              </span>
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold"
            >
              Generate Personalized Invitation Draft
            </button>
          </form>

          {invFeedback && (
            <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3">
              {invFeedback}
            </p>
          )}

          {state.invitations.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <h3 className="text-xs font-semibold text-slate-300">
                Tracked Invitations ({state.invitations.length})
              </h3>
              {state.invitations.slice(0, 4).map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-xl bg-[#050914] border border-white/10 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{inv.channelName}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-cyan-400/15 text-cyan-300">
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{inv.emailDraft}</p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => updateInvitationStatus(inv.id, 'accepted')}
                      className="text-[11px] text-emerald-300 hover:underline"
                    >
                      Mark Accepted
                    </button>
                    <button
                      type="button"
                      onClick={() => updateInvitationStatus(inv.id, 'unsubscribed')}
                      className="text-[11px] text-rose-300 hover:underline"
                    >
                      Unsubscribe
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI SEO Metadata + Duplicate Detector + Sitemap */}
        <section className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              AI SEO Metadata & Duplicate Submission Detector
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={metaInputTitle}
                onChange={(e) => setMetaInputTitle(e.target.value)}
                placeholder="Enter draft video title..."
                className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
              <select
                value={metaCategory}
                onChange={(e) => setMetaCategory(e.target.value as CategoryName)}
                className="bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="url"
              value={metaInputUrl}
              onChange={(e) => setMetaInputUrl(e.target.value)}
              placeholder="Optional embed URL to check for duplicates..."
              className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />

            {generatedMeta.duplicate && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                Duplicate alert: Matches existing listing &ldquo;{generatedMeta.duplicate.title}&rdquo;.
              </div>
            )}

            <div className="rounded-xl bg-[#050914] border border-white/10 p-4 space-y-2 text-xs">
              <p className="text-slate-400">
                <strong className="text-slate-200">SEO Title:</strong> {generatedMeta.suggestedTitle}
              </p>
              <p className="text-slate-400">
                <strong className="text-slate-200">Meta Description:</strong>{' '}
                {generatedMeta.suggestedDescription}
              </p>
              <p className="text-slate-400">
                <strong className="text-slate-200">Suggested Tags:</strong>{' '}
                {generatedMeta.keywords.join(', ')}
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${generatedMeta.suggestedTitle}\n${generatedMeta.suggestedDescription}\nTags: ${generatedMeta.keywords.join(', ')}`
                    );
                    setCopiedMeta(true);
                    setTimeout(() => setCopiedMeta(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-cyan-300 text-[11px] font-semibold mt-1"
              >
                {copiedMeta ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMeta ? 'Copied Metadata!' : 'Copy SEO Metadata'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white">
                Dynamic XML Sitemap Generator
              </h2>
              <button
                type="button"
                onClick={downloadSitemap}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-400 text-[#050914] text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Download sitemap.xml
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Automatically includes all 10 SEO hubs, approved creator profiles, and published videos. Live Cloudflare endpoint:{' '}
              <code className="text-cyan-300">/api/sitemap.xml</code>.
            </p>
            <pre className="max-h-36 overflow-auto rounded-xl bg-[#050914] border border-white/10 p-3 text-[10px] text-slate-300 font-mono">
              {sitemapXml}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
