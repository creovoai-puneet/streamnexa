import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { useSeo } from '../lib/seo';
import { useStore } from '../lib/store';

interface LegalPageProps {
  section: 'about' | 'privacy' | 'terms' | 'cookies' | 'copyright';
}

export function LegalPage({ section }: LegalPageProps) {
  const { submitCopyrightComplaint } = useStore();
  const [params] = useSearchParams();

  const [contentUrl, setContentUrl] = useState(params.get('url') || '');
  const [claimantName, setClaimantName] = useState('');
  const [claimantEmail, setClaimantEmail] = useState('');
  const [ownershipProof, setOwnershipProof] = useState('');
  const [goodFaith, setGoodFaith] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const metaMap = {
    about: {
      title: 'About STREAMNEXA — Global Streaming & Creator Platform',
      path: '/about',
      desc: 'Learn about STREAMNEXA — One Platform. Every Stream. Worldwide. Built on zero-budget free-tier cloud architecture.',
    },
    privacy: {
      title: 'Privacy Policy & Data Controls | STREAMNEXA',
      path: '/legal/privacy',
      desc: 'STREAMNEXA privacy policy, creator data rights, opt-in email unsubscribe controls, and account deletion.',
    },
    terms: {
      title: 'Terms of Service | STREAMNEXA',
      path: '/legal/terms',
      desc: 'Terms governing creator channels, authorized embeds, storage limits, and community standards on STREAMNEXA.',
    },
    cookies: {
      title: 'Cookie Policy | STREAMNEXA',
      path: '/legal/cookies',
      desc: 'How STREAMNEXA uses essential browser storage for watchlists, continue watching, and authentication.',
    },
    copyright: {
      title: 'Copyright & DMCA Takedown Request | STREAMNEXA',
      path: '/legal/copyright',
      desc: 'Submit a copyright ownership notice or DMCA takedown request on STREAMNEXA.',
    },
  }[section];

  useSeo({ title: metaMap.title, description: metaMap.desc, path: metaMap.path });

  const handleDmca = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goodFaith) return;
    submitCopyrightComplaint({
      contentUrl: contentUrl.trim(),
      claimantName: claimantName.trim(),
      claimantEmail: claimantEmail.trim(),
      ownershipProof: ownershipProof.trim(),
      goodFaithDeclaration: true,
    });
    setSubmitted(true);
    setContentUrl('');
    setOwnershipProof('');
    setGoodFaith(false);
  };

  const unsubToken = params.get('unsubscribe');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {unsubToken && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Unsubscribe request recorded for token <code className="font-mono">{unsubToken}</code>. You will not receive further creator invitations.
        </div>
      )}

      {section === 'about' && (
        <div className="space-y-6">
          <div className="rounded-3xl bg-[#091022] border border-white/10 p-8 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-400">
              <Globe2 className="w-4 h-4" />
              About STREAMNEXA
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              One Platform. Every Stream. Worldwide.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              STREAMNEXA is an international streaming discovery and creator platform designed around a strict <strong>₹0 launch architecture</strong>: Cloudflare Pages Free for global edge delivery, Supabase Free for PostgreSQL & authentication, verified open-licensed media (Public Domain, Creative Commons CC-BY, NASA), and authorized creator embeds from YouTube Live, Twitch, and Facebook Live.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-3">
              {[
                { t: 'Zero False Claims', b: 'No fake viewers, no fake earnings, no pretended RTMP relays without real ingest servers.' },
                { t: 'Copyright First', b: 'Every listing requires ownership/license confirmation and supports rapid DMCA takedowns.' },
                { t: 'Organic Google SEO', b: '10 dedicated SEO hubs, dynamic VideoObject schema, XML sitemap, and indexable creator profiles.' },
              ].map((card) => (
                <div key={card.t} className="rounded-xl bg-[#050914] border border-white/10 p-4 space-y-1">
                  <h2 className="font-display text-sm font-bold text-white">{card.t}</h2>
                  <p className="text-xs text-slate-400">{card.b}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 pt-2">
              Official Contact & Support: <strong className="text-cyan-300">puneettakkar293@gmail.com</strong>
            </p>
          </div>
        </div>
      )}

      {section === 'copyright' && (
        <div className="space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              Intellectual Property Protection
            </span>
            <h1 className="font-display text-3xl font-bold text-white mt-1">
              Copyright & DMCA Takedown Request
            </h1>
            <p className="text-sm text-slate-400 mt-1.5">
              STREAMNEXA respects intellectual property rights worldwide. Submit a takedown notice below or email{' '}
              <span className="text-cyan-300">puneettakkar293@gmail.com</span>. Valid notices are reviewed promptly in the Admin Takedown Queue.
            </p>
          </div>

          <form
            onSubmit={handleDmca}
            className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4"
          >
            {submitted && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Your copyright takedown request has been logged for immediate administrator review.
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">URL of Allegedly Infringing Content *</label>
              <input
                type="url"
                required
                value={contentUrl}
                onChange={(e) => setContentUrl(e.target.value)}
                placeholder="https://streamnexa.pages.dev/watch/..."
                className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Rights Holder / Claimant Name *</label>
                <input
                  type="text"
                  required
                  value={claimantName}
                  onChange={(e) => setClaimantName(e.target.value)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Claimant Email *</label>
                <input
                  type="email"
                  required
                  value={claimantEmail}
                  onChange={(e) => setClaimantEmail(e.target.value)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Proof of Ownership & Description of Original Work *
              </label>
              <textarea
                rows={4}
                required
                value={ownershipProof}
                onChange={(e) => setOwnershipProof(e.target.value)}
                placeholder="Provide official link to the copyrighted work and statement of authority..."
                className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={goodFaith}
                onChange={(e) => setGoodFaith(e.target.checked)}
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                I declare in good faith that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law, and that the information in this notice is accurate.
              </span>
            </label>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-400 text-[#050914] font-semibold text-xs"
            >
              Submit Copyright Takedown Notice
            </button>
          </form>
        </div>
      )}

      {(section === 'privacy' || section === 'terms' || section === 'cookies') && (
        <div className="rounded-3xl bg-[#091022] border border-white/10 p-8 space-y-5">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            STREAMNEXA Legal Documentation
          </div>
          <h1 className="font-display text-3xl font-bold text-white">
            {section === 'privacy' && 'Privacy Policy & User Data Rights'}
            {section === 'terms' && 'Terms of Service'}
            {section === 'cookies' && 'Cookie & Local Storage Policy'}
          </h1>

          {section === 'privacy' && (
            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                STREAMNEXA collects only the minimum data needed to run creator profiles, authentication (Supabase Auth), watchlists, and opt-in creator invitations. We never sell personal data.
              </p>
              <p>
                <strong>Account Deletion:</strong> Registered creators may permanently delete their profile, channels, and listings anytime from <Link to="/studio" className="text-cyan-300 underline">Creator Studio → Channel Profile</Link> or by emailing <strong>puneettakkar293@gmail.com</strong>.
              </p>
              <p>
                <strong>Email Consent & Unsubscribe:</strong> Creator outreach is strictly opt-in or via publicly listed business contact addresses, and every message includes an immediate unsubscribe link.
              </p>
            </div>
          )}

          {section === 'terms' && (
            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                By creating a channel or publishing content on STREAMNEXA, you confirm that you own all rights to your submissions or hold valid Creative Commons, Public Domain, or official platform embed permission.
              </p>
              <p>
                <strong>Storage & Infrastructure Limits:</strong> Free creator accounts include a configured 100 MB direct-upload storage cap and unlimited authorized third-party embeds. STREAMNEXA makes no false claim of unlimited free video hosting or built-in RTMP restream servers.
              </p>
              <p>
                <strong>Monetization:</strong> Payment collection is disabled at launch. No income or payout is guaranteed.
              </p>
            </div>
          )}

          {section === 'cookies' && (
            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                STREAMNEXA uses strictly essential browser localStorage and authentication cookies to remember your Watchlist, Continue Watching progress, and signed-in Creator Studio session.
              </p>
              <p>
                Embedded third-party players (such as official YouTube or Internet Archive embeds) may set their own cookies according to their respective privacy policies when played.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
