import { Link } from 'react-router-dom';
import { CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { SEO_LANDING_PAGES } from '../data/catalog';
import { buildBreadcrumbSchema, useSeo } from '../lib/seo';
import { useStore } from '../lib/store';
import { VideoCard } from '../components/VideoCard';
import type { SeoLandingDefinition } from '../types';

export function SeoLandingPage({ page }: { page: SeoLandingDefinition }) {
  const { state } = useStore();

  useSeo({
    title: page.title,
    description: page.metaDescription,
    path: page.path,
    jsonLd: [
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: page.badge, path: page.path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: page.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  });

  const videos = state.videos.filter((v) => {
    if (v.status !== 'published') return false;
    if (page.filterCategory && v.category !== page.filterCategory) return false;
    if (page.filterCountry && page.filterCountry !== 'Worldwide' && v.country !== page.filterCountry)
      return false;
    return true;
  });

  const matchingCreators = state.creators.filter((c) => {
    if (c.creatorStatus !== 'approved') return false;
    if (page.filterCountry && page.filterCountry !== 'Worldwide' && c.country !== page.filterCountry)
      return false;
    return true;
  });

  const displayVideos = videos.length > 0 ? videos : state.videos.filter((v) => v.status === 'published').slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#091022] via-[#0c1733] to-[#070d1d] border border-white/10 p-8 sm:p-10 space-y-5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
          <Compass className="w-3.5 h-3.5" />
          {page.badge}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white max-w-3xl leading-tight">
          {page.headline}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
          {page.subheadline}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold hover:bg-cyan-300"
          >
            <Sparkles className="w-4 h-4" />
            Create Free Creator Channel
          </Link>
          <Link
            to="/creators"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold"
          >
            Browse Global Creators
          </Link>
        </div>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {page.highlights.map((h) => (
          <div key={h.title} className="rounded-2xl bg-[#091022] border border-white/10 p-5 space-y-2">
            <h2 className="font-display text-base font-bold text-white">{h.title}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{h.body}</p>
          </div>
        ))}
      </section>

      {/* Curated Streams */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-white">Featured Streams in This Hub</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayVideos.slice(0, 8).map((v) => (
            <VideoCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* Creators in region/hub */}
      {matchingCreators.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Verified Channels ({matchingCreators.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {matchingCreators.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/creator/${c.username}`}
                className="rounded-2xl bg-[#091022] border border-white/10 hover:border-cyan-400/40 p-4 flex items-center gap-3 transition"
              >
                <img src={c.avatarUrl} alt={c.channelName} className="w-12 h-12 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white flex items-center gap-1 truncate">
                    {c.channelName}
                    {c.verified && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    @{c.username} • {c.country} • {c.category}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQs */}
      <section className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {page.faqs.map((faq) => (
            <div key={faq.q} className="rounded-xl bg-[#050914] border border-white/5 p-4 space-y-1">
              <h3 className="text-sm font-semibold text-white">{faq.q}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Internal Linking */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          More STREAMNEXA Discovery Hubs
        </h2>
        <div className="flex flex-wrap gap-2">
          {SEO_LANDING_PAGES.filter((p) => p.path !== page.path).map((p) => (
            <Link
              key={p.path}
              to={p.path}
              className="px-3 py-1.5 rounded-lg bg-[#091022] hover:bg-cyan-400/10 border border-white/10 text-xs text-slate-300 hover:text-cyan-300 transition"
            >
              {p.badge}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
