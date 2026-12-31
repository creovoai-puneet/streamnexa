import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Globe2,
  HardDrive,
  Lock,
  Radio,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { SEO_LANDING_PAGES } from '../data/catalog';
import { useSeo } from '../lib/seo';
import { useStore } from '../lib/store';

export function AdminPage() {
  const {
    state,
    currentUser,
    supabaseConnected,
    adminUpdateCreator,
    updateVideoStatus,
    toggleVideoFeatured,
    deleteVideo,
    updateComplaintStatus,
    updateReportStatus,
    updateSettings,
  } = useStore();

  // In local zero-config preview mode (when VITE_SUPABASE_URL is not connected yet),
  // allow the operator to inspect RBAC controls with an explicit session preview toggle.
  // When Supabase IS connected, strictly enforce profiles.role === 'admin' from server DB.
  const [localPreviewUnlocked, setLocalPreviewUnlocked] = useState(false);

  const isAuthorizedAdmin = supabaseConnected
    ? currentUser?.role === 'admin'
    : currentUser?.role === 'admin' || localPreviewUnlocked;

  useSeo({
    title: 'Admin Dashboard — RBAC Moderation & Platform Controls | STREAMNEXA',
    description: 'Role-based administrator panel for STREAMNEXA moderation, copyright compliance, and settings.',
    path: '/admin',
  });

  const stats = useMemo(() => {
    const totalCreators = state.creators.length;
    const activeCreators = state.creators.filter((c) => c.creatorStatus === 'approved').length;
    const totalVideos = state.videos.length;
    const totalViews = state.videos.reduce((sum, v) => sum + v.views, 0);
    const totalStorageMb = (
      state.creators.reduce((sum, c) => sum + c.storageUsedBytes, 0) /
      (1024 * 1024)
    ).toFixed(2);
    const countryBreakdown = state.creators.reduce<Record<string, number>>((acc, c) => {
      acc[c.country] = (acc[c.country] || 0) + 1;
      return acc;
    }, {});

    return {
      totalUsers: totalCreators,
      totalCreators,
      activeCreators,
      totalVideos,
      liveChannels: state.liveChannels.length,
      totalViews,
      invitations: state.invitations.length,
      referrals: state.referrals.length,
      openComplaints: state.complaints.filter((c) => c.status === 'open').length,
      totalStorageMb,
      countryBreakdown: Object.entries(countryBreakdown).sort((a, b) => b[1] - a[1]),
    };
  }, [state]);

  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl bg-[#091022] border border-white/10 p-8 space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Administrator Access Required (RBAC Protected)
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Administrator credentials are <strong>never hardcoded</strong> in frontend source code. In production, sign in with a Supabase user whose{' '}
            <code className="text-cyan-300">public.profiles.role</code> is set to{' '}
            <code className="text-amber-300">&apos;admin&apos;</code> via the Supabase SQL Editor.
          </p>

          <pre className="rounded-xl bg-[#050914] border border-white/10 p-3.5 text-xs text-cyan-300 font-mono overflow-x-auto">
            {`UPDATE public.profiles\nSET role = 'admin', verified = true\nWHERE email = 'puneettakkar293@gmail.com';`}
          </pre>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/studio"
              className="px-4 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold"
            >
              Sign In via Creator Studio
            </Link>

            {!supabaseConnected && (
              <button
                type="button"
                onClick={() => setLocalPreviewUnlocked(true)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-amber-300"
              >
                Inspect Admin UI (Local Unconnected Preview Only)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-400">
            <ShieldCheck className="w-4 h-4" />
            Role-Based Admin Control Panel
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-1">
            STREAMNEXA Administration
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {supabaseConnected
              ? `Verified Supabase Admin Session (${currentUser?.email})`
              : 'Local Preview Mode — connect Supabase & assign profiles.role = admin for production enforcement.'}
          </p>
        </div>
      </div>

      {/* Dashboard Statistics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Users', value: stats.totalUsers, icon: Users },
          { label: 'Active Creators', value: stats.activeCreators, icon: CheckCircle2 },
          { label: 'Total Videos', value: stats.totalVideos, icon: Video },
          { label: 'Live Channels', value: stats.liveChannels, icon: Radio },
          { label: 'Content Views', value: stats.totalViews, icon: Globe2 },
          { label: 'Storage Used', value: `${stats.totalStorageMb} MB`, icon: HardDrive },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl bg-[#091022] border border-white/10 p-4 space-y-2"
          >
            <card.icon className="w-4 h-4 text-cyan-400" />
            <div className="font-display text-xl font-bold text-white">{card.value}</div>
            <div className="text-[11px] text-slate-400">{card.label}</div>
          </div>
        ))}
      </section>

      {/* Country Breakdown + Acquisition & Referral Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#091022] border border-white/10 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Country-Wise Creators</h2>
          <div className="space-y-2">
            {stats.countryBreakdown.map(([country, count]) => (
              <div key={country} className="flex items-center justify-between text-xs">
                <span className="text-slate-300">{country}</span>
                <span className="font-semibold text-cyan-300">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#091022] border border-white/10 p-5 space-y-2 text-xs">
          <h2 className="font-display text-base font-bold text-white mb-2">
            Growth, API & Compliance Metrics
          </h2>
          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">Creator Invitations Logged</span>
            <span className="text-white font-semibold">{stats.invitations}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">Referral Registrations</span>
            <span className="text-white font-semibold">{stats.referrals}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">SEO Landing Hubs Active</span>
            <span className="text-cyan-300 font-semibold">{SEO_LANDING_PAGES.length}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Open DMCA / Copyright Claims</span>
            <span className="text-amber-300 font-semibold">{stats.openComplaints}</span>
          </div>
        </div>

        {/* Platform Settings */}
        <div className="rounded-2xl bg-[#091022] border border-white/10 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Settings className="w-4 h-4 text-cyan-400" />
            Platform Settings
          </h2>
          <label className="flex items-center justify-between text-xs text-slate-300">
            <span>Payment Collection (Zero-Budget Default: OFF)</span>
            <input
              type="checkbox"
              checked={state.settings.paymentsEnabled}
              onChange={(e) => updateSettings({ paymentsEnabled: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between text-xs text-slate-300">
            <span>Mandatory Copyright Declaration</span>
            <input
              type="checkbox"
              checked={state.settings.requireCopyrightDeclaration}
              onChange={(e) => updateSettings({ requireCopyrightDeclaration: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Free Storage Cap per Creator (MB)
            </label>
            <input
              type="number"
              min={10}
              max={1000}
              value={state.settings.freeTierStorageMb}
              onChange={(e) => updateSettings({ freeTierStorageMb: Number(e.target.value) || 100 })}
              className="w-full bg-[#050914] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>
        </div>
      </section>

      {/* Creator Approval & Verification Controls */}
      <section className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">Manage Creators & Verification</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 pr-4">Channel</th>
                <th className="py-2 pr-4">Country / Category</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Verified</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {state.creators.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 pr-4">
                    <Link to={`/creator/${c.username}`} className="font-semibold text-white hover:text-cyan-300">
                      {c.channelName}
                    </Link>
                    <div className="text-[11px] text-slate-400">@{c.username}</div>
                  </td>
                  <td className="py-3 pr-4 text-slate-300">
                    {c.country} • {c.category}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] uppercase bg-white/5 text-cyan-300">
                      {c.creatorStatus}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => adminUpdateCreator(c.id, { verified: !c.verified })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        c.verified
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {c.verified ? 'Verified' : 'Verify'}
                    </button>
                  </td>
                  <td className="py-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        adminUpdateCreator(c.id, {
                          creatorStatus: c.creatorStatus === 'approved' ? 'suspended' : 'approved',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200"
                    >
                      {c.creatorStatus === 'approved' ? 'Suspend' : 'Approve'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Video Moderation & Featured Content */}
      <section className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          Video Approval, Featured Content & Unauthorized Content Removal
        </h2>
        <div className="space-y-2.5">
          {state.videos.map((v) => (
            <div
              key={v.id}
              className="rounded-xl bg-[#050914] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <Link to={`/watch/${v.id}`} className="font-semibold text-white hover:text-cyan-300">
                  {v.title}
                </Link>
                <p className="text-[11px] text-slate-400">
                  {v.category} • {v.licenseType} • Status:{' '}
                  <span className="text-cyan-300 uppercase">{v.status}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleVideoFeatured(v.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] border ${
                    v.featured
                      ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                      : 'bg-white/5 text-slate-400 border-white/10'
                  }`}
                >
                  <Star className="w-3 h-3" />
                  {v.featured ? 'Featured' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateVideoStatus(v.id, v.status === 'published' ? 'removed' : 'published')
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200"
                >
                  {v.status === 'published' ? 'Take Down' : 'Approve & Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteVideo(v.id)}
                  aria-label="Delete video permanently"
                  className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Copyright Complaints & Content Reports */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Copyright / DMCA Takedown Queue ({state.complaints.length})
          </h2>
          {state.complaints.length === 0 ? (
            <p className="text-xs text-slate-400">No copyright complaints submitted yet.</p>
          ) : (
            state.complaints.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-[#050914] border border-white/10 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-white">{c.claimantName}</span>
                  <span className="text-amber-300 uppercase text-[10px]">{c.status}</span>
                </div>
                <p className="text-slate-400 break-all">{c.contentUrl}</p>
                <p className="text-slate-300">{c.ownershipProof}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => updateComplaintStatus(c.id, 'removed')}
                    className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 text-[11px]"
                  >
                    Mark Content Removed
                  </button>
                  <button
                    type="button"
                    onClick={() => updateComplaintStatus(c.id, 'dismissed')}
                    className="px-2.5 py-1 rounded bg-white/5 text-slate-300 text-[11px]"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-white">
            Viewer Content Reports ({state.reports.length})
          </h2>
          {state.reports.length === 0 ? (
            <p className="text-xs text-slate-400">No viewer reports logged yet.</p>
          ) : (
            state.reports.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-[#050914] border border-white/10 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-white">{r.reason}</span>
                  <span className="text-cyan-300 uppercase text-[10px]">{r.status}</span>
                </div>
                <p className="text-slate-400">Video ID: {r.videoId} • {r.details}</p>
                <button
                  type="button"
                  onClick={() => updateReportStatus(r.id, 'resolved')}
                  className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 text-[11px]"
                >
                  Mark Resolved
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
