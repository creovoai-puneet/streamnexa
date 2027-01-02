import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  Globe2,
  HardDrive,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Radio,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { CATEGORIES, SEO_LANDING_PAGES } from '../data/catalog';
import {
  addCloudProviderApi,
  adminLoginApi,
  adminLogoutApi,
  changeAdminCredentialsApi,
  deleteCloudObjectApi,
  deleteCloudProviderApi,
  fetchStorageSummaryApi,
  fileToBase64,
  formatBytes,
  getAdminSessionApi,
  patchCloudProviderApi,
  testCloudProviderApi,
  updateStorageRoutingApi,
  uploadToMultiCloudApi,
  type StorageSummaryResponse,
} from '../lib/cloudStorage';
import { useSeo } from '../lib/seo';
import { useStore } from '../lib/store';
import type { CategoryName, CloudProviderType, RoutingStrategy } from '../types';

const PROVIDER_LABELS: Record<CloudProviderType, string> = {
  cloudflare_r2: 'Cloudflare R2 (S3 Zero-Egress)',
  supabase_storage: 'Supabase Storage Vault',
  google_cloud_storage: 'Google Cloud Storage (GCS)',
  backblaze_b2: 'Backblaze B2 Archive Cloud',
  aws_s3: 'AWS S3 / S3-Compatible CDN',
  cloud_run_vault: 'StreamNexa Cloud Run Edge Vault',
};

export function AdminPage() {
  const {
    state,
    currentUser,
    supabaseConnected,
    adminUpdateCreator,
    adminPublishCloudVideo,
    updateVideoStatus,
    toggleVideoFeatured,
    deleteVideo,
    updateComplaintStatus,
    updateReportStatus,
    updateSettings,
  } = useStore();

  useSeo({
    title: 'Admin Panel — Secure Control Center & Multi-Cloud Storage | STREAMNEXA',
    description:
      'Secure administrator dashboard for STREAMNEXA with username/password authentication and multi-cloud object storage management.',
    path: '/admin',
  });

  // Backend Admin Session state
  const [sessionLoading, setSessionLoading] = useState(true);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');

  // Login form state
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin panel tabs & feedback
  const [activeSection, setActiveSection] = useState<
    'overview' | 'multicloud' | 'moderation' | 'security'
  >('overview');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Multi-Cloud Storage state
  const [storageData, setStorageData] = useState<StorageSummaryResponse | null>(null);
  const [storageBusy, setStorageBusy] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [copiedUrlId, setCopiedUrlId] = useState<string | null>(null);

  // Add New Cloud Bucket form
  const [showAddCloud, setShowAddCloud] = useState(false);
  const [provName, setProvName] = useState('');
  const [provType, setProvType] = useState<CloudProviderType>('cloudflare_r2');
  const [provRegion, setProvRegion] = useState('auto-global');
  const [provBucket, setProvBucket] = useState('');
  const [provUrl, setProvUrl] = useState('');
  const [provQuotaGb, setProvQuotaGb] = useState(10);
  const [provZeroEgress, setProvZeroEgress] = useState(true);
  const [provPrimary, setProvPrimary] = useState(false);
  const [provAccessKey, setProvAccessKey] = useState('');
  const [provSecretKey, setProvSecretKey] = useState('');

  // Admin Direct Multi-Cloud Upload & Publish form
  const [upTitle, setUpTitle] = useState('');
  const [upCategory, setUpCategory] = useState<CategoryName>('Movies');
  const [upProviderId, setUpProviderId] = useState('auto');
  const [upExternalUrl, setUpExternalUrl] = useState('');
  const [upBackupUrl, setUpBackupUrl] = useState('');
  const [upFile, setUpFile] = useState<File | null>(null);
  const [upPublishCatalog, setUpPublishCatalog] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Change Admin Username / Password form
  const [currPass, setCurrPass] = useState('');
  const [nextUser, setNextUser] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [credBusy, setCredBusy] = useState(false);

  const isAuthorizedAdmin =
    adminAuthenticated || (supabaseConnected && currentUser?.role === 'admin');

  const refreshStorage = useCallback(async () => {
    setStorageBusy(true);
    const res = await fetchStorageSummaryApi(true);
    if (res) {
      setStorageData(res);
    } else {
      const pub = await fetchStorageSummaryApi(false);
      if (pub) setStorageData(pub);
    }
    setStorageBusy(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    getAdminSessionApi().then((sess) => {
      if (!mounted) return;
      if (sess.authenticated) {
        setAdminAuthenticated(true);
        setAdminUsername(sess.username || 'puneet_admin');
        setNextUser(sess.username || 'puneet_admin');
      }
      setSessionLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (isAuthorizedAdmin) {
      refreshStorage();
    }
  }, [isAuthorizedAdmin, refreshStorage]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    const res = await adminLoginApi(loginUser.trim(), loginPass);
    setLoginBusy(false);
    if (!res.ok) {
      setLoginError(res.error || 'Invalid admin username or password.');
      return;
    }
    setAdminAuthenticated(true);
    setAdminUsername(res.username || loginUser.trim());
    setNextUser(res.username || loginUser.trim());
    setLoginPass('');
    setBanner({
      type: 'ok',
      text: `Signed in as Administrator (${res.username || loginUser.trim()}). Multi-Cloud Storage Pool unlocked.`,
    });
  };

  const handleAdminLogout = async () => {
    await adminLogoutApi();
    setAdminAuthenticated(false);
    setAdminUsername('');
    setBanner(null);
  };

  const handleRoutingChange = async (strategy: RoutingStrategy, autoMirror: boolean) => {
    const res = await updateStorageRoutingApi(strategy, autoMirror);
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Could not update routing strategy.' });
      return;
    }
    setBanner({
      type: 'ok',
      text: `Multi-Cloud routing updated to "${strategy.replace('_', ' ')}".`,
    });
    refreshStorage();
  };

  const handleAddProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addCloudProviderApi({
      name: provName,
      type: provType,
      region: provRegion,
      bucketName: provBucket,
      publicBaseUrl: provUrl,
      quotaGb: provQuotaGb,
      zeroEgress: provZeroEgress,
      isPrimary: provPrimary,
      accessKeyId: provAccessKey,
      secretAccessKey: provSecretKey,
    });
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Failed to add cloud storage bucket.' });
      return;
    }
    setBanner({
      type: 'ok',
      text: `Added "${res.provider?.name}" to the STREAMNEXA Multi-Cloud Storage Pool.`,
    });
    setProvName('');
    setProvBucket('');
    setProvUrl('');
    setProvAccessKey('');
    setProvSecretKey('');
    setShowAddCloud(false);
    refreshStorage();
  };

  const handleTestProvider = async (id: string) => {
    setTestingId(id);
    const res = await testCloudProviderApi(id);
    setTestingId(null);
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Cloud health check failed.' });
      return;
    }
    setBanner({
      type: 'ok',
      text: `${res.provider?.name}: ${res.provider?.healthStatus?.toUpperCase()} (${res.provider?.lastLatencyMs} ms).`,
    });
    refreshStorage();
  };

  const handleToggleProvider = async (id: string, enabled: boolean) => {
    const res = await patchCloudProviderApi(id, { enabled });
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Update failed.' });
      return;
    }
    refreshStorage();
  };

  const handleSetPrimaryProvider = async (id: string) => {
    const res = await patchCloudProviderApi(id, { isPrimary: true });
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Could not change primary cloud.' });
      return;
    }
    setBanner({ type: 'ok', text: `${res.provider?.name} is now the Primary Cloud Storage target.` });
    refreshStorage();
  };

  const handleDeleteProvider = async (id: string, name: string) => {
    const res = await deleteCloudProviderApi(id);
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Could not remove provider.' });
      return;
    }
    setBanner({ type: 'ok', text: `Removed "${name}" from storage pool.` });
    refreshStorage();
  };

  const handleAdminUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    if (!upFile && !upExternalUrl.trim()) {
      setBanner({
        type: 'err',
        text: 'Select a media file to upload or paste an HTTPS Cloud Bucket Object URL.',
      });
      return;
    }
    setUploading(true);
    try {
      let dataBase64: string | undefined;
      let fileName = 'cloud-stream.mp4';
      let mimeType = 'video/mp4';
      let sizeBytes = 0;

      if (upFile) {
        if (upFile.size > 25 * 1024 * 1024) {
          setUploading(false);
          setBanner({
            type: 'err',
            text: 'Direct browser upload max is 25 MB per file. For larger movies, paste your Cloudflare R2 / GCS / Backblaze B2 HTTPS object URL.',
          });
          return;
        }
        dataBase64 = await fileToBase64(upFile);
        fileName = upFile.name;
        mimeType = upFile.type || 'video/mp4';
        sizeBytes = upFile.size;
      } else {
        const cleanUrl = upExternalUrl.trim();
        fileName = cleanUrl.split('/').pop()?.split('?')[0] || 'cloud-video.mp4';
      }

      const res = await uploadToMultiCloudApi({
        title: upTitle.trim() || fileName,
        fileName,
        mimeType,
        sizeBytes,
        dataBase64,
        externalUrl: upFile ? undefined : upExternalUrl.trim(),
        backupUrl: upBackupUrl.trim() || undefined,
        targetProviderId: upProviderId,
        creatorUsername: adminUsername || 'admin',
      });

      if (!res.ok || !res.object) {
        setUploading(false);
        setBanner({ type: 'err', text: res.error || 'Multi-Cloud upload failed.' });
        return;
      }

      if (upPublishCatalog && res.object.mimeType.startsWith('video/')) {
        adminPublishCloudVideo({
          title: upTitle.trim() || res.object.title,
          description: `Hosted on STREAMNEXA Multi-Cloud (${res.object.providerName})${
            res.object.failoverProviderName ? ` with ${res.object.failoverProviderName} failover` : ''
          }.`,
          category: upCategory,
          embedUrl: res.object.url,
          backupEmbedUrl: res.object.backupUrl,
          storageProviderName: res.object.providerName,
          fileSizeBytes: res.object.sizeBytes,
        });
      }

      setBanner({
        type: 'ok',
        text: `Stored "${res.object.title}" on ${res.object.providerName}${
          upPublishCatalog && res.object.mimeType.startsWith('video/')
            ? ' and published to STREAMNEXA catalog!'
            : '!'
        }`,
      });
      setUpTitle('');
      setUpExternalUrl('');
      setUpBackupUrl('');
      setUpFile(null);
      refreshStorage();
    } catch {
      setBanner({ type: 'err', text: 'Could not read or upload selected file.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteObject = async (id: string) => {
    const res = await deleteCloudObjectApi(id);
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Could not delete object.' });
      return;
    }
    setBanner({ type: 'ok', text: 'Deleted object and released multi-cloud quota.' });
    refreshStorage();
  };

  const handleCredentialChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredBusy(true);
    setBanner(null);
    const res = await changeAdminCredentialsApi({
      currentPassword: currPass,
      newUsername: nextUser.trim(),
      newPassword: nextPass,
    });
    setCredBusy(false);
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Failed to update admin credentials.' });
      return;
    }
    setAdminUsername(res.username || nextUser.trim());
    setCurrPass('');
    setNextPass('');
    setBanner({
      type: 'ok',
      text: `Admin credentials updated cleanly! Active username: ${res.username}.`,
    });
  };

  const stats = useMemo(() => {
    const totalCreators = state.creators.length;
    const activeCreators = state.creators.filter((c) => c.creatorStatus === 'approved').length;
    const totalVideos = state.videos.length;
    const totalViews = state.videos.reduce((sum, v) => sum + v.views, 0);
    const creatorLocalBytes = state.creators.reduce((sum, c) => sum + c.storageUsedBytes, 0);
    const poolUsedBytes = (storageData?.totalUsedBytes || 0) + creatorLocalBytes;
    const poolQuotaBytes = storageData?.totalQuotaBytes || 26.5 * 1024 * 1024 * 1024;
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
      poolUsedFormatted: formatBytes(poolUsedBytes),
      poolQuotaFormatted: formatBytes(poolQuotaBytes),
      activeClouds: storageData?.providers.filter((p) => p.enabled).length || 5,
      countryBreakdown: Object.entries(countryBreakdown).sort((a, b) => b[1] - a[1]),
    };
  }, [state, storageData]);

  if (sessionLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center text-sm text-slate-400">
        Verifying secure administrator session...
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl bg-[#091022] border border-white/10 p-7 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
                STREAMNEXA Security Gate
              </span>
              <h1 className="font-display text-2xl font-bold text-white">
                Admin Panel Login
              </h1>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Sign in with your Administrator Username &amp; Password to manage Multi-Cloud Storage buckets, approve creators, moderate streams, and control platform settings.
          </p>

          {loginError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Admin Username or Email
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="Enter admin username"
                className="w-full bg-[#050914] border border-white/15 focus:border-cyan-400 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full bg-[#050914] border border-white/15 focus:border-cyan-400 focus:outline-none rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-[#050914] font-semibold text-sm transition"
            >
              {loginBusy ? 'Authenticating...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>Salted Scrypt + HTTP-Only Session</span>
            <Link to="/studio" className="text-cyan-300 hover:underline">
              Creator Studio →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-400">
            <ShieldCheck className="w-4 h-4" />
            Authenticated Administrator Control Center
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-1">
            STREAMNEXA Admin &amp; Multi-Cloud Hub
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Signed in as <strong className="text-cyan-300">{adminUsername || currentUser?.email}</strong> •{' '}
            {stats.activeClouds} Active Cloud Storage Providers ({stats.poolUsedFormatted} / {stats.poolQuotaFormatted})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'overview', label: 'Overview & Settings' },
              { id: 'multicloud', label: 'Multi-Cloud Storage' },
              { id: 'moderation', label: 'Creators & Videos' },
              { id: 'security', label: 'Admin Password' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeSection === item.id
                  ? 'bg-cyan-400 text-[#050914]'
                  : 'bg-[#091022] text-slate-300 border border-white/10 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {banner && (
        <div
          role="alert"
          className={`rounded-2xl p-4 text-xs flex items-center justify-between gap-3 border ${
            banner.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Creators', value: stats.totalUsers, icon: Users },
          { label: 'Approved Creators', value: stats.activeCreators, icon: CheckCircle2 },
          { label: 'Catalog Videos', value: stats.totalVideos, icon: Video },
          { label: 'Live Channels', value: stats.liveChannels, icon: Radio },
          { label: 'Recorded Views', value: stats.totalViews, icon: Globe2 },
          {
            label: `Multi-Cloud (${stats.activeClouds} Clouds)`,
            value: `${stats.poolUsedFormatted} / ${stats.poolQuotaFormatted}`,
            icon: Cloud,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl bg-[#091022] border border-white/10 p-4 space-y-2"
          >
            <card.icon className="w-4 h-4 text-cyan-400" />
            <div className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {card.value}
            </div>
            <div className="text-[11px] text-slate-400">{card.label}</div>
          </div>
        ))}
      </section>

      {/* SECTION: MULTI-CLOUD STORAGE (Visible in 'multicloud' and 'overview') */}
      {(activeSection === 'multicloud' || activeSection === 'overview') && (
        <section className="rounded-3xl bg-[#091022] border border-cyan-400/25 p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                <Cloud className="w-3.5 h-3.5" />
                Distributed Object Storage &amp; Automatic Failover
              </span>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">
                Multi-Cloud Storage Pool ({storageData?.providers.length || 5} Providers Connected)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Combine Cloudflare R2, Supabase Storage, Google Cloud Storage, Backblaze B2, AWS S3, and Cloud Run Direct Edge Vault into a unified storage cluster.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Multi-cloud routing strategy"
                value={storageData?.routingStrategy || 'primary_failover'}
                onChange={(e) =>
                  handleRoutingChange(
                    e.target.value as RoutingStrategy,
                    storageData?.autoMirrorMetadata ?? true
                  )
                }
                className="bg-[#050914] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="primary_failover">Routing: Primary + Auto-Failover</option>
                <option value="zero_egress">Routing: Zero-Egress Priority (R2 / B2)</option>
                <option value="least_used">Routing: Least-Used Cloud Capacity</option>
              </select>

              <button
                type="button"
                onClick={refreshStorage}
                disabled={storageBusy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${storageBusy ? 'animate-spin' : ''}`} />
                Sync Pool
              </button>

              <button
                type="button"
                onClick={() => setShowAddCloud((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#050914] text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                {showAddCloud ? 'Close Form' : 'Add Cloud Bucket'}
              </button>
            </div>
          </div>

          {/* Add New Cloud Bucket Form */}
          {showAddCloud && (
            <form
              onSubmit={handleAddProvider}
              className="rounded-2xl bg-[#050914] border border-cyan-400/30 p-5 space-y-4"
            >
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-400" />
                Connect New Cloud Object Storage Bucket
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Display Name *</label>
                  <input
                    type="text"
                    required
                    value={provName}
                    onChange={(e) => setProvName(e.target.value)}
                    placeholder="e.g. AWS S3 Mumbai Prod"
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Cloud Provider *</label>
                  <select
                    value={provType}
                    onChange={(e) => setProvType(e.target.value as CloudProviderType)}
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="cloudflare_r2">Cloudflare R2</option>
                    <option value="google_cloud_storage">Google Cloud Storage (GCS)</option>
                    <option value="supabase_storage">Supabase Storage</option>
                    <option value="aws_s3">AWS S3 / S3-Compatible</option>
                    <option value="backblaze_b2">Backblaze B2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Region *</label>
                  <input
                    type="text"
                    required
                    value={provRegion}
                    onChange={(e) => setProvRegion(e.target.value)}
                    placeholder="ap-south-1 / auto-global"
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Bucket Name *</label>
                  <input
                    type="text"
                    required
                    value={provBucket}
                    onChange={(e) => setProvBucket(e.target.value)}
                    placeholder="streamnexa-prod-media"
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Public CDN / Bucket Base URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={provUrl}
                    onChange={(e) => setProvUrl(e.target.value)}
                    placeholder="https://cdn.example.com/bucket"
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Allocated Quota (GB)</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={provQuotaGb}
                    onChange={(e) => setProvQuotaGb(Number(e.target.value) || 10)}
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Access Key ID (Optional — stored server-side only)
                  </label>
                  <input
                    type="text"
                    value={provAccessKey}
                    onChange={(e) => setProvAccessKey(e.target.value)}
                    placeholder="S3 / R2 Access Key ID"
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Secret Access Key (Optional — masked &amp; never sent to client)
                  </label>
                  <input
                    type="password"
                    value={provSecretKey}
                    onChange={(e) => setProvSecretKey(e.target.value)}
                    placeholder="••••••••••••••••"
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={provZeroEgress}
                      onChange={(e) => setProvZeroEgress(e.target.checked)}
                      className="accent-cyan-400"
                    />
                    Zero-Egress Bandwidth
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={provPrimary}
                      onChange={(e) => setProvPrimary(e.target.checked)}
                      className="accent-cyan-400"
                    />
                    Set as Primary Upload Cloud
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#050914] text-xs font-semibold"
                >
                  Save &amp; Connect Cloud Bucket
                </button>
              </div>
            </form>
          )}

          {/* Cloud Storage Providers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(storageData?.providers || []).map((p) => {
              const pct = Math.min(100, Math.round((p.usedBytes / Math.max(1, p.quotaBytes)) * 100));
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl bg-[#050914] border p-4 space-y-3 ${
                    p.isPrimary
                      ? 'border-cyan-400/50 shadow-lg shadow-cyan-500/5'
                      : p.enabled
                      ? 'border-white/10'
                      : 'border-white/5 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-sm font-bold text-white">{p.name}</span>
                        {p.isPrimary && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-400/20 text-cyan-300">
                            PRIMARY
                          </span>
                        )}
                        {p.zeroEgress && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300">
                            ₹0 Egress
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {PROVIDER_LABELS[p.type] || p.type} • {p.region}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-semibold ${
                        p.healthStatus === 'healthy'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-400/15 text-amber-300'
                      }`}
                    >
                      {p.healthStatus === 'healthy' ? `Online • ${p.lastLatencyMs}ms` : 'Standby'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Bucket: {p.bucketName}</span>
                      <span className="text-slate-200 font-medium">
                        {formatBytes(p.usedBytes)} / {formatBytes(p.quotaBytes)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full ${p.isPrimary ? 'bg-cyan-400' : 'bg-emerald-400'}`}
                        style={{ width: `${Math.max(2, pct)}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 line-clamp-2">{p.notes}</p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {!p.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryProvider(p.id)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 text-[11px] font-medium"
                      >
                        Set Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleProvider(p.id, !p.enabled)}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-[11px]"
                    >
                      {p.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestProvider(p.id)}
                      disabled={testingId === p.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px]"
                    >
                      <Activity className="w-3 h-3 text-cyan-400" />
                      {testingId === p.id ? 'Testing...' : 'Test Health'}
                    </button>
                    {p.type !== 'cloud_run_vault' && !p.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProvider(p.id, p.name)}
                        aria-label={`Remove ${p.name}`}
                        className="ml-auto p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Direct Multi-Cloud Upload & Stored Objects Browser */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
            <form
              onSubmit={handleAdminUpload}
              className="lg:col-span-5 rounded-2xl bg-[#050914] border border-white/10 p-5 space-y-3.5"
            >
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-400" />
                Upload Media to Multi-Cloud Pool
              </h3>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Media / Stream Title *</label>
                <input
                  type="text"
                  required
                  value={upTitle}
                  onChange={(e) => setUpTitle(e.target.value)}
                  placeholder="e.g. Official Promo Trailer (HD)"
                  className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Target Cloud</label>
                  <select
                    value={upProviderId}
                    onChange={(e) => setUpProviderId(e.target.value)}
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                  >
                    <option value="auto">Auto Smart Route</option>
                    {(storageData?.providers || [])
                      .filter((p) => p.enabled)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Catalog Category</label>
                  <select
                    value={upCategory}
                    onChange={(e) => setUpCategory(e.target.value as CategoryName)}
                    className="w-full bg-[#091022] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Option A: Direct File Upload (MP4 / WebM / Image up to 25 MB)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,image/*"
                  onChange={(e) => setUpFile(e.target.files?.[0] || null)}
                  className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-cyan-400/20 file:text-cyan-300 file:text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Option B: Or Cloud Bucket HTTPS Object URL (R2 / GCS / S3 / B2)
                </label>
                <input
                  type="url"
                  value={upExternalUrl}
                  onChange={(e) => setUpExternalUrl(e.target.value)}
                  placeholder="https://media-r2.example.com/movie.mp4"
                  className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Optional Secondary Cloud Failover URL
                </label>
                <input
                  type="url"
                  value={upBackupUrl}
                  onChange={(e) => setUpBackupUrl(e.target.value)}
                  placeholder="https://f004.backblazeb2.com/file/backup/movie.mp4"
                  className="w-full bg-[#091022] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={upPublishCatalog}
                  onChange={(e) => setUpPublishCatalog(e.target.checked)}
                  className="accent-cyan-400"
                />
                Also publish directly to public STREAMNEXA video catalog
              </label>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-[#050914] font-semibold text-xs transition"
              >
                {uploading ? 'Uploading to Multi-Cloud...' : 'Upload & Register in Multi-Cloud'}
              </button>
            </form>

            {/* Stored Multi-Cloud Objects Table */}
            <div className="lg:col-span-7 rounded-2xl bg-[#050914] border border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-cyan-400" />
                  Multi-Cloud Replicated Media Objects ({storageData?.objects.length || 0})
                </h3>
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {(storageData?.objects || []).map((obj) => (
                  <div
                    key={obj.id}
                    className="rounded-xl bg-[#091022] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold text-white truncate">{obj.title}</div>
                      <div className="text-[11px] text-slate-400">
                        Primary: <span className="text-cyan-300">{obj.providerName}</span>
                        {obj.failoverProviderName && (
                          <>
                            {' '}
                            • Failover: <span className="text-emerald-300">{obj.failoverProviderName}</span>
                          </>
                        )}{' '}
                        • {formatBytes(obj.sizeBytes)}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">{obj.url}</div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const full = obj.url.startsWith('/')
                            ? `${window.location.origin}${obj.url}`
                            : obj.url;
                          try {
                            await navigator.clipboard.writeText(full);
                            setCopiedUrlId(obj.id);
                            setTimeout(() => setCopiedUrlId(null), 1800);
                          } catch {
                            // Ignore clipboard error
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedUrlId === obj.id ? 'Copied' : 'Copy URL'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteObject(obj.id)}
                        aria-label={`Delete ${obj.title}`}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION: SECURITY & ADMIN CREDENTIALS */}
      {activeSection === 'security' && (
        <section className="max-w-xl rounded-3xl bg-[#091022] border border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-white">
              Change Admin Username &amp; Password
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Credentials are hashed server-side using salted <code className="text-cyan-300">crypto.scrypt</code> and synced across restarts. Changing credentials immediately invalidates older admin sessions.
          </p>

          <form onSubmit={handleCredentialChange} className="space-y-3.5">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Current Admin Password *</label>
              <input
                type="password"
                required
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                className="w-full bg-[#050914] border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">New Admin Username *</label>
              <input
                type="text"
                required
                minLength={3}
                value={nextUser}
                onChange={(e) => setNextUser(e.target.value)}
                className="w-full bg-[#050914] border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                New Admin Password (min 8 characters) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={nextPass}
                onChange={(e) => setNextPass(e.target.value)}
                className="w-full bg-[#050914] border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              disabled={credBusy}
              className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-[#050914] text-xs font-semibold"
            >
              {credBusy ? 'Updating...' : 'Update Admin Credentials'}
            </button>
          </form>
        </section>
      )}

      {/* SECTION: OVERVIEW & PLATFORM SETTINGS */}
      {activeSection === 'overview' && (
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
              Growth, API &amp; Compliance Metrics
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
                max={5000}
                value={state.settings.freeTierStorageMb}
                onChange={(e) =>
                  updateSettings({ freeTierStorageMb: Number(e.target.value) || 100 })
                }
                className="w-full bg-[#050914] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        </section>
      )}

      {/* SECTION: CREATORS, VIDEOS & DMCA MODERATION */}
      {(activeSection === 'moderation' || activeSection === 'overview') && (
        <>
          <section className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              Manage Creators &amp; Verification
            </h2>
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
                        <Link
                          to={`/creator/${c.username}`}
                          className="font-semibold text-white hover:text-cyan-300"
                        >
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
                              creatorStatus:
                                c.creatorStatus === 'approved' ? 'suspended' : 'approved',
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

          <section className="rounded-2xl bg-[#091022] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              Video Approval, Featured Content &amp; Unauthorized Content Removal
            </h2>
            <div className="space-y-2.5">
              {state.videos.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl bg-[#050914] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/watch/${v.id}`}
                      className="font-semibold text-white hover:text-cyan-300"
                    >
                      {v.title}
                    </Link>
                    <p className="text-[11px] text-slate-400">
                      {v.category} • {v.storageProviderName || v.licenseType} • Status:{' '}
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
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-[#050914] border border-white/10 text-xs space-y-1.5"
                  >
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
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#050914] border border-white/10 text-xs space-y-1.5"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold text-white">{r.reason}</span>
                      <span className="text-cyan-300 uppercase text-[10px]">{r.status}</span>
                    </div>
                    <p className="text-slate-400">
                      Video ID: {r.videoId} • {r.details}
                    </p>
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
        </>
      )}
    </div>
  );
}
