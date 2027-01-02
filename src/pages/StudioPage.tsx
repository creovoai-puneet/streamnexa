import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Copy,
  CreditCard,
  HardDrive,
  LogOut,
  Radio,
  Share2,
  Trash2,
  Upload,
  UserPlus,
  Video,
} from 'lucide-react';
import { ASSET, CATEGORIES, COUNTRIES, LANGUAGES } from '../data/catalog';
import {
  fetchStorageSummaryApi,
  fileToBase64,
  uploadToMultiCloudApi,
} from '../lib/cloudStorage';
import { useSeo } from '../lib/seo';
import { SITE_URL } from '../lib/supabase';
import { useStore } from '../lib/store';
import type { CategoryName, CloudStorageProvider, SourceType } from '../types';

type StudioTab = 'videos' | 'multistream' | 'profile' | 'referrals' | 'monetization';

export function StudioPage() {
  const {
    state,
    currentUser,
    supabaseConnected,
    registerCreator,
    loginWithEmail,
    loginWithGoogle,
    logout,
    updateCurrentProfile,
    deleteCurrentAccount,
    publishVideo,
    updateVideoStatus,
    deleteVideo,
    addLiveChannel,
    removeLiveChannel,
  } = useStore();

  const [params] = useSearchParams();
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [tab, setTab] = useState<StudioTab>('videos');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Auth fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [channelName, setChannelName] = useState('');
  const [country, setCountry] = useState('India');
  const [language, setLanguage] = useState('English');
  const [category, setCategory] = useState<CategoryName>('Gaming');
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [referredBy, setReferredBy] = useState(params.get('ref') || '');

  // Video publish form
  const [vidTitle, setVidTitle] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [vidCategory, setVidCategory] = useState<CategoryName>('Education');
  const [vidLang, setVidLang] = useState('English');
  const [vidTags, setVidTags] = useState('creator, streaming, india');
  const [vidThumb, setVidThumb] = useState(ASSET.creatorStudio);
  const [vidSource, setVidSource] = useState<SourceType>('youtube_embed');
  const [vidUrl, setVidUrl] = useState('');
  const [vidBackupUrl, setVidBackupUrl] = useState('');
  const [vidProviderName, setVidProviderName] = useState('');
  const [targetCloudId, setTargetCloudId] = useState('auto');
  const [cloudProviders, setCloudProviders] = useState<CloudStorageProvider[]>([]);
  const [cloudUploading, setCloudUploading] = useState(false);
  const [vidLicense, setVidLicense] = useState('Creator Original / Authorized YouTube Embed');
  const [vidDuration, setVidDuration] = useState('12:00');
  const [vidSizeMb, setVidSizeMb] = useState(0);
  const [vidStatus, setVidStatus] = useState<'published' | 'draft'>('published');
  const [copyrightOk, setCopyrightOk] = useState(false);

  // Multi-stream form
  const [msPlatform, setMsPlatform] = useState<'youtube_live' | 'twitch' | 'facebook_live'>('youtube_live');
  const [msHandle, setMsHandle] = useState('');
  const [msTitle, setMsTitle] = useState('');
  const [msEmbed, setMsEmbed] = useState('');
  const [msStatus, setMsStatus] = useState<'live' | 'scheduled'>('scheduled');
  const [msScheduledAt, setMsScheduledAt] = useState('');

  // Profile edit form
  const [bioEdit, setBioEdit] = useState(currentUser?.bio || '');
  const [ytEdit, setYtEdit] = useState(currentUser?.socialLinks.youtube || '');
  const [webEdit, setWebEdit] = useState(currentUser?.socialLinks.website || '');
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    fetchStorageSummaryApi(false).then((res) => {
      if (res?.providers) {
        setCloudProviders(res.providers.filter((p) => p.enabled));
      }
    });
  }, []);

  useSeo({
    title: 'Creator Studio — Register, Multi-Stream & Publish Videos | STREAMNEXA',
    description:
      'Register your free STREAMNEXA creator channel, connect YouTube Live/Twitch/Facebook Live, upload videos to Multi-Cloud Storage, and track creator referrals.',
    path: '/studio',
  });

  const myVideos = useMemo(
    () => (currentUser ? state.videos.filter((v) => v.creatorId === currentUser.id) : []),
    [state.videos, currentUser]
  );

  const myChannels = useMemo(
    () => (currentUser ? state.liveChannels.filter((c) => c.creatorId === currentUser.id) : []),
    [state.liveChannels, currentUser]
  );

  const myReferrals = useMemo(
    () =>
      currentUser
        ? state.referrals.filter((r) => r.referrerCode === currentUser.referralCode)
        : [],
    [state.referrals, currentUser]
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (authMode === 'register') {
      const res = await registerCreator({
        email,
        password,
        username,
        displayName,
        channelName: channelName || displayName,
        country,
        language,
        category,
        youtubeChannelId,
        referredBy,
      });
      if (!res.ok) setFeedback({ type: 'err', msg: res.error || 'Registration failed.' });
      else setFeedback({ type: 'ok', msg: 'Creator channel created! Your public URL is live.' });
    } else {
      const res = await loginWithEmail(email, password);
      if (!res.ok) setFeedback({ type: 'err', msg: res.error || 'Sign-in failed.' });
      else setFeedback({ type: 'ok', msg: 'Signed in to Creator Studio.' });
    }
  };

  const handleGoogleAuth = async () => {
    setFeedback(null);
    const res = await loginWithGoogle();
    if (!res.ok) setFeedback({ type: 'err', msg: res.error || 'Google Auth unavailable.' });
  };

  const handleMultiCloudFilePick = async (file: File | null) => {
    if (!file) return;
    setFeedback(null);
    if (file.size > 25 * 1024 * 1024) {
      setFeedback({
        type: 'err',
        msg: 'Direct browser upload cap is 25 MB per file. For larger videos, paste your Cloudflare R2 / GCS / B2 HTTPS object URL.',
      });
      return;
    }
    setCloudUploading(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await uploadToMultiCloudApi({
        title: vidTitle.trim() || file.name,
        fileName: file.name,
        mimeType: file.type || 'video/mp4',
        sizeBytes: file.size,
        dataBase64,
        targetProviderId: targetCloudId,
        creatorUsername: currentUser?.username || 'creator',
      });
      if (!res.ok || !res.object) {
        setFeedback({ type: 'err', msg: res.error || 'Multi-Cloud upload failed.' });
        return;
      }
      setVidSource('multi_cloud_storage');
      setVidUrl(res.object.url);
      setVidBackupUrl(res.object.backupUrl || '');
      setVidProviderName(res.object.providerName);
      setVidSizeMb(Number((file.size / (1024 * 1024)).toFixed(2)));
      setVidLicense(`Multi-Cloud Hosted (${res.object.providerName})`);
      setFeedback({
        type: 'ok',
        msg: `Uploaded "${file.name}" to ${res.object.providerName}${
          res.object.failoverProviderName ? ` (Failover: ${res.object.failoverProviderName})` : ''
        }. Review details below and click Publish!`,
      });
    } catch {
      setFeedback({ type: 'err', msg: 'Could not read selected file for cloud upload.' });
    } finally {
      setCloudUploading(false);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const selectedProvider =
      vidProviderName ||
      (vidSource === 'multi_cloud_storage'
        ? cloudProviders.find((p) => p.id === targetCloudId)?.name || 'Cloudflare R2 Edge Bucket'
        : undefined);
    const res = publishVideo({
      title: vidTitle,
      description: vidDesc,
      category: vidCategory,
      language: vidLang,
      country: currentUser?.country || 'India',
      tags: vidTags.split(',').map((t) => t.trim()).filter(Boolean),
      thumbnailUrl: vidThumb,
      sourceType: vidSource,
      embedUrl: vidUrl,
      backupEmbedUrl: vidBackupUrl,
      storageProviderName: selectedProvider,
      licenseType: vidLicense,
      copyrightDeclared: copyrightOk,
      duration: vidDuration,
      fileSizeBytes: Math.round(vidSizeMb * 1024 * 1024),
      status: vidStatus,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error || 'Publish failed.' });
      return;
    }
    setFeedback({
      type: 'ok',
      msg:
        vidStatus === 'published'
          ? `Published "${res.video?.title}"! Live in the catalog and your creator profile.`
          : `Saved "${res.video?.title}" as a private draft.`,
    });
    setVidTitle('');
    setVidDesc('');
    setVidUrl('');
    setVidBackupUrl('');
    setVidProviderName('');
    setVidSizeMb(0);
    setCopyrightOk(false);
  };

  const handleConnectLive = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = addLiveChannel({
      platform: msPlatform,
      channelHandle: msHandle.trim(),
      streamTitle: msTitle.trim(),
      embedUrl: msEmbed.trim(),
      category: currentUser?.category || 'Live Channels',
      status: msStatus,
      scheduledAt: msScheduledAt || undefined,
      thumbnailUrl: ASSET.gamingArena,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error || 'Could not connect channel.' });
      return;
    }
    setFeedback({ type: 'ok', msg: 'Live streaming channel added to your Multi-Stream Hub!' });
    setMsHandle('');
    setMsTitle('');
    setMsEmbed('');
  };

  if (!currentUser) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400/10 border border-cyan-400/30 text-cyan-300 text-xs font-semibold">
            <UserPlus className="w-3.5 h-3.5" />
            Free Creator Registration • ₹0 Platform Cost
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            STREAMNEXA Creator Studio
          </h1>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Create your global creator profile, connect YouTube Live / Twitch / Facebook Live, publish videos, and get your shareable{' '}
            <code className="text-cyan-300">/creator/username</code> page.
          </p>
        </div>

        <div className="rounded-3xl bg-[#091022] border border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  authMode === 'register'
                    ? 'bg-cyan-400 text-[#050914]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Register New Creator
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  authMode === 'login'
                    ? 'bg-cyan-400 text-[#050914]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Sign In
              </button>
            </div>
            <span className="text-[11px] text-slate-400">
              {supabaseConnected ? 'Supabase Auth Active' : 'Local Preview Mode (Supabase Ready)'}
            </span>
          </div>

          {feedback && (
            <div
              role="alert"
              className={`rounded-xl p-3.5 text-xs flex items-start gap-2 border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.msg}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleAuth}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
          >
            Continue with Google (Supabase OAuth)
          </button>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="creator@example.com"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Password (min 6 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>

            {authMode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Public Username *</label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="yourhandle"
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Creator Name *</label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Channel Name *</label>
                    <input
                      type="text"
                      required
                      value={channelName}
                      onChange={(e) => setChannelName(e.target.value)}
                      placeholder="Aarav Plays Live"
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Country</label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Primary Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Content Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CategoryName)}
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      YouTube Channel URL or ID (optional)
                    </label>
                    <input
                      type="text"
                      value={youtubeChannelId}
                      onChange={(e) => setYoutubeChannelId(e.target.value)}
                      placeholder="UC... or https://youtube.com/@channel"
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      Referral Code (optional)
                    </label>
                    <input
                      type="text"
                      value={referredBy}
                      onChange={(e) => setReferredBy(e.target.value)}
                      placeholder="SNX-OPEN"
                      className="w-full bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#050914] font-semibold text-sm transition"
            >
              {authMode === 'register' ? 'Create Free Creator Channel' : 'Sign In to Studio'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const usedMb = (currentUser.storageUsedBytes / (1024 * 1024)).toFixed(1);
  const limitMb = Math.round(currentUser.storageLimitBytes / (1024 * 1024));
  const usedPct = Math.min(100, (currentUser.storageUsedBytes / currentUser.storageLimitBytes) * 100);
  const referralUrl = `${SITE_URL}/studio?ref=${encodeURIComponent(currentUser.referralCode)}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Studio Header */}
      <div className="rounded-3xl bg-[#091022] border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Creator Dashboard
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {currentUser.channelName}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Public URL:{' '}
            <Link to={`/creator/${currentUser.username}`} className="text-cyan-300 hover:underline">
              {SITE_URL}/creator/{currentUser.username}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/creator/${currentUser.username}`}
            className="px-4 py-2 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold"
          >
            View Public Channel
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['videos', 'Upload & Videos', Video],
            ['multistream', 'Multi-Streaming Hub', Radio],
            ['profile', 'Channel Profile', UserPlus],
            ['referrals', 'Creator Referrals', Share2],
            ['monetization', 'Monetization (Future)', CreditCard],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition ${
              tab === id
                ? 'bg-cyan-400 text-[#050914] border-cyan-400'
                : 'bg-[#091022] text-slate-300 border-white/10 hover:border-white/25'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          role="alert"
          className={`rounded-xl p-3.5 text-xs flex items-start gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* TAB 1: VIDEO UPLOAD & LIBRARY */}
      {tab === 'videos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handlePublish}
            className="lg:col-span-7 rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-400" />
                Publish Video or Authorized Embed
              </h2>
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                {usedMb} / {limitMb} MB Free Cap
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-cyan-400" style={{ width: `${usedPct}%` }} />
            </div>
            <p className="text-[11px] text-slate-400">
              Honest free-tier storage policy: Direct storage is capped at {limitMb} MB per creator. For unlimited video length at ₹0 cost, publish authorized YouTube, Internet Archive, or Wikimedia Commons embeds (0 MB quota used).
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Video Title *</label>
                <input
                  type="text"
                  required
                  value={vidTitle}
                  onChange={(e) => setVidTitle(e.target.value)}
                  placeholder="My Official Creator Video"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Source &amp; Cloud Storage</label>
                <select
                  value={vidSource}
                  onChange={(e) => setVidSource(e.target.value as SourceType)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="multi_cloud_storage">
                    Multi-Cloud Storage (R2 / GCS / Supabase / B2 / Direct File)
                  </option>
                  <option value="youtube_embed">Official YouTube Embed (0 MB)</option>
                  <option value="internet_archive">Internet Archive Licensed (0 MB)</option>
                  <option value="wikimedia_commons">Wikimedia Commons (0 MB)</option>
                  <option value="nasa_media">NASA Public Domain (0 MB)</option>
                  <option value="creator_upload">Direct Upload Quota Entry</option>
                </select>
              </div>
            </div>

            {vidSource === 'multi_cloud_storage' && (
              <div className="rounded-xl bg-[#050914] border border-cyan-400/25 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-cyan-300 inline-flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5" />
                    Multi-Cloud Smart Upload &amp; Failover
                  </span>
                  {cloudUploading && (
                    <span className="text-[11px] text-amber-300 animate-pulse">
                      Uploading to Cloud Pool...
                    </span>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Target Cloud Provider
                    </label>
                    <select
                      value={targetCloudId}
                      onChange={(e) => setTargetCloudId(e.target.value)}
                      className="w-full bg-[#091022] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="auto">Auto Smart Route (Primary + Failover)</option>
                      {cloudProviders.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.region})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Upload Video File (MP4 / WebM up to 25 MB)
                    </label>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/ogg"
                      disabled={cloudUploading}
                      onChange={(e) => handleMultiCloudFilePick(e.target.files?.[0] || null)}
                      className="w-full bg-[#091022] border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 file:mr-2 file:py-0.5 file:px-2 file:rounded file:border-0 file:bg-cyan-400/20 file:text-cyan-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Optional Secondary Cloud Failover URL (Mirror Bucket)
                  </label>
                  <input
                    type="url"
                    value={vidBackupUrl}
                    onChange={(e) => setVidBackupUrl(e.target.value)}
                    placeholder="https://f004.backblazeb2.com/file/streamnexa-backup/video.mp4"
                    className="w-full bg-[#091022] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Video / Cloud Object / Embed URL *
              </label>
              <input
                type="text"
                required
                value={vidUrl}
                onChange={(e) => setVidUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://media-r2.../video.mp4"
                className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={vidDesc}
                onChange={(e) => setVidDesc(e.target.value)}
                placeholder="Describe your video, credits, and license details..."
                className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Category</label>
                <select
                  value={vidCategory}
                  onChange={(e) => setVidCategory(e.target.value as CategoryName)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Language</label>
                <select
                  value={vidLang}
                  onChange={(e) => setVidLang(e.target.value)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Duration</label>
                <input
                  type="text"
                  value={vidDuration}
                  onChange={(e) => setVidDuration(e.target.value)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Status</label>
                <select
                  value={vidStatus}
                  onChange={(e) => setVidStatus(e.target.value as 'published' | 'draft')}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                >
                  <option value="published">Publish Now</option>
                  <option value="draft">Save as Draft</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={vidTags}
                  onChange={(e) => setVidTags(e.target.value)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">License Label</label>
                <input
                  type="text"
                  value={vidLicense}
                  onChange={(e) => setVidLicense(e.target.value)}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {vidSource === 'creator_upload' && (
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Estimated File Size (MB, max {limitMb} MB total)
                </label>
                <input
                  type="number"
                  min={0}
                  max={limitMb}
                  value={vidSizeMb}
                  onChange={(e) => setVidSizeMb(Number(e.target.value))}
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">Thumbnail Preset or HTTPS URL</label>
              <input
                type="text"
                value={vidThumb}
                onChange={(e) => setVidThumb(e.target.value)}
                className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-400/5 border border-amber-400/20 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={copyrightOk}
                onChange={(e) => setCopyrightOk(e.target.checked)}
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                <strong>Mandatory Copyright Ownership Declaration:</strong> I confirm that I own the rights to this video or hold valid authorization/open license (Creative Commons, Public Domain, or Official Embed permission) and accept STREAMNEXA&apos;s DMCA takedown policy.
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#050914] font-semibold text-sm transition"
            >
              {vidStatus === 'published' ? 'Publish Video' : 'Save Draft'}
            </button>
          </form>

          {/* My Uploaded Videos & Analytics */}
          <div className="lg:col-span-5 rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              Your Channel Videos ({myVideos.length})
            </h2>
            {myVideos.length === 0 ? (
              <p className="text-xs text-slate-400">
                Publish your first authorized video or draft on the left to see analytics and controls here.
              </p>
            ) : (
              <div className="space-y-3">
                {myVideos.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl bg-[#050914]/80 border border-white/10 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/watch/${v.id}`}
                          className="text-xs font-semibold text-white hover:text-cyan-300"
                        >
                          {v.title}
                        </Link>
                        <p className="text-[11px] text-slate-400">
                          {v.category} • {v.views} views • Status:{' '}
                          <span className="text-cyan-300 uppercase">{v.status}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteVideo(v.id)}
                        aria-label="Delete video"
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateVideoStatus(v.id, v.status === 'published' ? 'draft' : 'published')
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200"
                      >
                        {v.status === 'published' ? 'Move to Draft' : 'Publish Live'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-STREAMING HUB */}
      {tab === 'multistream' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-400" />
              Connect YouTube Live, Twitch & Facebook Live
            </h2>
            <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-3.5 text-xs text-amber-200 leading-relaxed">
              <strong>Transparent Infrastructure Notice:</strong> STREAMNEXA manages authorized live embeds, stream status, and unified scheduling at ₹0 cost. Simultaneous RTMP restream broadcasting requires an external RTMP relay server (such as Nginx-RTMP, Livepeer, or Restream) and is not simulated without real RTMP ingest hardware.
            </div>
            <form onSubmit={handleConnectLive} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Streaming Platform</label>
                  <select
                    value={msPlatform}
                    onChange={(e) =>
                      setMsPlatform(e.target.value as 'youtube_live' | 'twitch' | 'facebook_live')
                    }
                    className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="youtube_live">YouTube Live</option>
                    <option value="twitch">Twitch</option>
                    <option value="facebook_live">Facebook Live (Authorized)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Channel Handle *</label>
                  <input
                    type="text"
                    required
                    value={msHandle}
                    onChange={(e) => setMsHandle(e.target.value)}
                    placeholder="@YourLiveChannel"
                    className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Stream Title *</label>
                <input
                  type="text"
                  required
                  value={msTitle}
                  onChange={(e) => setMsTitle(e.target.value)}
                  placeholder="Live Gaming & Q&A Session"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Authorized Live Embed URL *</label>
                <input
                  type="url"
                  required
                  value={msEmbed}
                  onChange={(e) => setMsEmbed(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or Twitch embed URL"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Stream Status</label>
                  <select
                    value={msStatus}
                    onChange={(e) => setMsStatus(e.target.value as 'live' | 'scheduled')}
                    className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="scheduled">Scheduled Upcoming</option>
                    <option value="live">Currently Live</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Scheduled Date/Time</label>
                  <input
                    type="datetime-local"
                    value={msScheduledAt}
                    onChange={(e) => setMsScheduledAt(e.target.value)}
                    className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-cyan-400 text-[#050914] font-semibold text-xs"
              >
                Save Live Channel & Schedule
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white">
              Your Connected Channels ({myChannels.length})
            </h3>
            {myChannels.length === 0 ? (
              <p className="text-xs text-slate-400">No live channels linked yet.</p>
            ) : (
              <div className="space-y-3">
                {myChannels.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-3 rounded-xl bg-[#050914]/80 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{ch.streamTitle}</p>
                      <p className="text-[11px] text-slate-400">
                        {ch.platform.replace('_', ' ')} • {ch.channelHandle} • {ch.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLiveChannel(ch.id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">OBS Studio Setup Guide (Free):</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Stream from OBS Studio directly to YouTube Live or Twitch using your official stream key.</li>
                <li>Paste your public live embed URL here so viewers discover it on STREAMNEXA Live & your profile.</li>
                <li>For simultaneous RTMP multistreaming later, connect an external RTMP relay plugin in OBS or Livepeer.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PROFILE & ACCOUNT DELETION */}
      {tab === 'profile' && (
        <div className="rounded-2xl bg-[#091022] border border-white/10 p-6 max-w-2xl space-y-5">
          <h2 className="font-display text-lg font-bold text-white">Edit Creator Profile</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Channel Bio</label>
              <textarea
                rows={3}
                value={bioEdit}
                onChange={(e) => setBioEdit(e.target.value)}
                className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">YouTube Channel URL</label>
                <input
                  type="url"
                  value={ytEdit}
                  onChange={(e) => setYtEdit(e.target.value)}
                  placeholder="https://youtube.com/@yourchannel"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Website URL</label>
                <input
                  type="url"
                  value={webEdit}
                  onChange={(e) => setWebEdit(e.target.value)}
                  placeholder="https://yourwebsite.com"
                  className="w-full bg-[#050914] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                updateCurrentProfile({
                  bio: bioEdit.trim(),
                  socialLinks: {
                    ...currentUser.socialLinks,
                    youtube: ytEdit.trim() || undefined,
                    website: webEdit.trim() || undefined,
                  },
                });
                setFeedback({ type: 'ok', msg: 'Creator profile updated.' });
              }}
              className="px-5 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold"
            >
              Save Profile Changes
            </button>
          </div>

          <div className="pt-6 border-t border-white/10 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
              Account Deletion & Privacy
            </h3>
            <p className="text-xs text-slate-400">
              Permanently remove your creator profile, linked live channels, and uploaded video listings.
            </p>
            <button
              type="button"
              onClick={() => deleteCurrentAccount()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete My Account
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: CREATOR REFERRALS */}
      {tab === 'referrals' && (
        <div className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-white">Creator Referral Program</h2>
          <p className="text-xs text-slate-300 max-w-2xl">
            Share your unique referral link with fellow YouTubers, Twitch streamers, and indie filmmakers. Verified creator signups count toward homepage featured promotion & verified partner badges. Cash rewards are intentionally not offered during the ₹0 launch phase.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              readOnly
              value={referralUrl}
              className="flex-1 bg-[#050914] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-cyan-300 font-mono"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(referralUrl);
                  setCopiedRef(true);
                  setTimeout(() => setCopiedRef(false), 2000);
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedRef ? 'Copied!' : 'Copy Referral Link'}
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Your Referred Creators ({myReferrals.length})
            </h3>
            {myReferrals.length === 0 ? (
              <p className="text-xs text-slate-500">No creator signups from your referral link yet.</p>
            ) : (
              myReferrals.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-[#050914] border border-white/10 flex items-center justify-between text-xs"
                >
                  <span className="text-white">@{r.referredUsername}</span>
                  <span className="text-cyan-300 uppercase text-[11px]">{r.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: FUTURE MONETIZATION (PAYMENTS DISABLED INITIALLY) */}
      {tab === 'monetization' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-amber-400/10 border border-amber-400/30 p-5 text-xs text-amber-200 leading-relaxed">
            <strong>Monetization Status: Payment Collection Disabled (₹0 Free Launch).</strong>{' '}
            All creator and viewer features are currently 100% free. No payments are collected, no fake earnings are displayed, and no guaranteed income is promised. Administrators can activate monetization modules once payment gateways and funding are approved.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                tier: 'Free Membership',
                price: '₹0 / active',
                items: [
                  'Public /creator/username profile',
                  'Authorized live & video embeds',
                  '100 MB configured direct upload cap',
                  'Organic SEO & sitemap indexing',
                ],
                active: true,
              },
              {
                tier: 'Premium & Creator Subscriptions',
                price: 'Disabled at Launch',
                items: [
                  'Optional ad-free viewing module',
                  'Direct fan subscriptions (planned)',
                  'Expanded external object storage',
                  'Requires approved payment gateway',
                ],
                active: false,
              },
              {
                tier: 'Ads, Sponsorships & Revenue Share',
                price: 'Admin Controlled',
                items: [
                  'AdSense ads.txt readiness configured',
                  'Featured creator spotlight slots',
                  'Transparent creator revenue-share ledger',
                  'Zero fake earnings shown before live revenue',
                ],
                active: false,
              },
            ].map((plan) => (
              <div
                key={plan.tier}
                className="rounded-2xl bg-[#091022] border border-white/10 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      plan.active
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {plan.price}
                  </span>
                  <h3 className="font-display text-base font-bold text-white">{plan.tier}</h3>
                  <ul className="space-y-1.5 text-xs text-slate-400">
                    {plan.items.map((it) => (
                      <li key={it}>• {it}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  disabled
                  className="w-full py-2 rounded-xl bg-white/5 text-slate-500 text-xs font-medium cursor-not-allowed"
                >
                  {plan.active ? 'Active Free Tier' : 'Payments Disabled by Admin'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
