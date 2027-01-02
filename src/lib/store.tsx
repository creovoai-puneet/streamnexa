import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ASSET,
  INITIAL_CREATORS,
  INITIAL_LIVE_CHANNELS,
  INITIAL_VIDEOS,
} from '../data/catalog';
import type {
  CategoryName,
  ContentReport,
  CopyrightComplaint,
  CreatorInvitation,
  CreatorProfile,
  LiveChannel,
  PlatformSettings,
  ReferralRecord,
  SourceType,
  VideoItem,
  WatchProgress,
} from '../types';
import { isSupabaseConfigured, SITE_URL, supabase } from './supabase';

const STORAGE_KEY = 'streamnexa_state_v1';

interface PersistedState {
  creators: CreatorProfile[];
  videos: VideoItem[];
  liveChannels: LiveChannel[];
  invitations: CreatorInvitation[];
  referrals: ReferralRecord[];
  complaints: CopyrightComplaint[];
  reports: ContentReport[];
  watchlist: string[];
  watchHistory: WatchProgress[];
  settings: PlatformSettings;
  currentUserId: string | null;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  paymentsEnabled: false,
  adsEnabled: false,
  freeTierStorageMb: 100,
  requireCopyrightDeclaration: true,
  siteUrl: SITE_URL,
  gscVerificationTag: '',
};

const INITIAL_STATE: PersistedState = {
  creators: INITIAL_CREATORS,
  videos: INITIAL_VIDEOS,
  liveChannels: INITIAL_LIVE_CHANNELS,
  invitations: [],
  referrals: [
    {
      id: 'ref-seed-1',
      referrerCode: 'SNX-OPEN',
      referredUsername: 'commons-soundstage',
      status: 'active_creator',
      rewardNote: 'Verified Creator Spotlight eligibility (non-cash)',
      createdAt: '2026-12-10T10:00:00Z',
    },
  ],
  complaints: [],
  reports: [],
  watchlist: ['nasa-iss-live', 'sintel-blender-ccby'],
  watchHistory: [],
  settings: DEFAULT_SETTINGS,
  currentUserId: null,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      creators: parsed.creators?.length ? parsed.creators : INITIAL_CREATORS,
      videos: parsed.videos?.length ? parsed.videos : INITIAL_VIDEOS,
      liveChannels: parsed.liveChannels?.length ? parsed.liveChannels : INITIAL_LIVE_CHANNELS,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function normalizeEmbedUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
      if (parsed.pathname.startsWith('/live/')) {
        const id = parsed.pathname.split('/')[2];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    return url;
  } catch {
    return url;
  }
}

interface RegisterInput {
  email: string;
  password: string;
  username: string;
  displayName: string;
  channelName: string;
  country: string;
  language: string;
  category: CategoryName;
  youtubeChannelId?: string;
  referredBy?: string;
}

interface PublishVideoInput {
  title: string;
  description: string;
  category: CategoryName;
  language: string;
  country: string;
  tags: string[];
  thumbnailUrl: string;
  sourceType: SourceType;
  embedUrl: string;
  backupEmbedUrl?: string;
  storageProviderName?: string;
  licenseType: string;
  copyrightDeclared: boolean;
  duration: string;
  fileSizeBytes: number;
  status: 'draft' | 'pending_review' | 'published';
}

interface StoreContextValue {
  state: PersistedState;
  currentUser: CreatorProfile | null;
  supabaseConnected: boolean;
  registerCreator: (input: RegisterInput) => Promise<{ ok: boolean; error?: string }>;
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateCurrentProfile: (patch: Partial<CreatorProfile>) => void;
  deleteCurrentAccount: () => Promise<void>;
  publishVideo: (input: PublishVideoInput) => { ok: boolean; error?: string; video?: VideoItem };
  adminPublishCloudVideo: (input: {
    title: string;
    description: string;
    category: CategoryName;
    embedUrl: string;
    backupEmbedUrl?: string;
    storageProviderName?: string;
    fileSizeBytes?: number;
  }) => VideoItem;
  updateVideoStatus: (id: string, status: VideoItem['status']) => void;
  toggleVideoFeatured: (id: string) => void;
  deleteVideo: (id: string) => void;
  recordVideoView: (videoId: string) => void;
  toggleWatchlist: (videoId: string) => void;
  updateWatchProgress: (videoId: string, progressPct: number) => void;
  addLiveChannel: (input: Omit<LiveChannel, 'id' | 'creatorId' | 'creatorUsername'>) => { ok: boolean; error?: string };
  removeLiveChannel: (id: string) => void;
  createInvitation: (input: {
    channelName: string;
    country: string;
    category: CategoryName;
    contactEmail: string;
    youtubeChannelId?: string;
    optInConfirmed: boolean;
    emailDraft: string;
  }) => CreatorInvitation;
  updateInvitationStatus: (id: string, status: CreatorInvitation['status']) => void;
  submitCopyrightComplaint: (input: Omit<CopyrightComplaint, 'id' | 'status' | 'createdAt'>) => void;
  updateComplaintStatus: (id: string, status: CopyrightComplaint['status']) => void;
  submitContentReport: (input: Omit<ContentReport, 'id' | 'status' | 'createdAt'>) => void;
  updateReportStatus: (id: string, status: ContentReport['status']) => void;
  adminUpdateCreator: (id: string, patch: Partial<Pick<CreatorProfile, 'creatorStatus' | 'verified' | 'role'>>) => void;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  checkDuplicateVideo: (title: string, embedUrl: string) => VideoItem | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [state]);

  // Sync Supabase Auth session if configured
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    client.auth.getSession().then(async ({ data }) => {
      if (!active || !data.session?.user) return;
      const user = data.session.user;
      const { data: profile } = await client
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profile && active) {
        const mapped: CreatorProfile = {
          id: profile.id,
          email: profile.email,
          username: profile.username,
          displayName: profile.display_name,
          channelName: profile.channel_name || profile.display_name,
          bio: profile.bio || '',
          avatarUrl: profile.avatar_url || ASSET.creatorStudio,
          bannerUrl: profile.banner_url || ASSET.heroCinema,
          country: profile.country || 'India',
          language: profile.language || 'English',
          category: profile.category || 'Education',
          youtubeChannelId: profile.youtube_channel_id || '',
          socialLinks: profile.social_links || {},
          role: profile.role || 'creator',
          creatorStatus: profile.creator_status || 'approved',
          verified: Boolean(profile.verified),
          referralCode: profile.referral_code,
          referredBy: profile.referred_by || undefined,
          storageUsedBytes: Number(profile.storage_used_bytes || 0),
          storageLimitBytes: Number(profile.storage_limit_bytes || 104857600),
          createdAt: profile.created_at,
        };
        setState((prev) => ({
          ...prev,
          currentUserId: mapped.id,
          creators: [mapped, ...prev.creators.filter((c) => c.id !== mapped.id)],
        }));
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const currentUser = useMemo(
    () => state.creators.find((c) => c.id === state.currentUserId) || null,
    [state.creators, state.currentUserId]
  );

  const registerCreator = async (input: RegisterInput): Promise<{ ok: boolean; error?: string }> => {
    const cleanUsername = input.username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    if (cleanUsername.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters (letters, numbers, - or _).' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (input.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (state.creators.some((c) => c.username === cleanUsername)) {
      return { ok: false, error: 'That creator username is already taken.' };
    }

    let userId = `user-${Date.now()}`;
    const referralCode = `SNX-${cleanUsername.slice(0, 4).toUpperCase()}${Math.floor(100 + Math.random() * 899)}`;

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
      });
      if (error) return { ok: false, error: error.message };
      if (data.user) {
        userId = data.user.id;
        await supabase.from('profiles').upsert({
          id: userId,
          email: input.email.trim(),
          username: cleanUsername,
          display_name: input.displayName.trim(),
          channel_name: input.channelName.trim(),
          country: input.country,
          language: input.language,
          category: input.category,
          youtube_channel_id: input.youtubeChannelId?.trim() || '',
          role: 'creator',
          creator_status: 'pending',
          referral_code: referralCode,
          referred_by: input.referredBy?.trim() || null,
        });
      }
    }

    const newProfile: CreatorProfile = {
      id: userId,
      email: input.email.trim().toLowerCase(),
      username: cleanUsername,
      displayName: input.displayName.trim(),
      channelName: input.channelName.trim() || input.displayName.trim(),
      bio: `Independent ${input.category} creator from ${input.country} publishing on STREAMNEXA.`,
      avatarUrl: ASSET.creatorStudio,
      bannerUrl: ASSET.heroCinema,
      country: input.country,
      language: input.language,
      category: input.category,
      youtubeChannelId: input.youtubeChannelId?.trim() || '',
      socialLinks: {},
      role: 'creator',
      creatorStatus: 'approved',
      verified: false,
      referralCode,
      referredBy: input.referredBy?.trim() || undefined,
      storageUsedBytes: 0,
      storageLimitBytes: state.settings.freeTierStorageMb * 1024 * 1024,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const nextReferrals = [...prev.referrals];
      if (input.referredBy?.trim()) {
        nextReferrals.unshift({
          id: `ref-${Date.now()}`,
          referrerCode: input.referredBy.trim().toUpperCase(),
          referredUsername: cleanUsername,
          status: 'registered',
          rewardNote: 'Pending creator verification (non-cash spotlight reward)',
          createdAt: new Date().toISOString(),
        });
      }
      return {
        ...prev,
        creators: [newProfile, ...prev.creators],
        referrals: nextReferrals,
        currentUserId: newProfile.id,
      };
    });

    return { ok: true };
  };

  const loginWithEmail = async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return { ok: false, error: 'Email and password are required.' };

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) return { ok: false, error: error.message };
      if (data.user) {
        setState((prev) => ({ ...prev, currentUserId: data.user!.id }));
        return { ok: true };
      }
    }

    const existing = state.creators.find((c) => c.email.toLowerCase() === cleanEmail && !c.isShowcase);
    if (!existing) {
      return {
        ok: false,
        error: isSupabaseConfigured
          ? 'Account not found.'
          : 'No local preview account found for this email. Use the Register tab to create your free creator channel.',
      };
    }
    setState((prev) => ({ ...prev, currentUserId: existing.id }));
    return { ok: true };
  };

  const loginWithGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Google OAuth requires connecting your free Supabase project (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY). Use Email Registration below for immediate testing.',
      };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}studio` },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setState((prev) => ({ ...prev, currentUserId: null }));
  };

  const updateCurrentProfile = (patch: Partial<CreatorProfile>) => {
    if (!currentUser) return;
    // Prevent client-side privilege escalation to admin
    const safePatch = { ...patch };
    delete safePatch.role;
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) => (c.id === currentUser.id ? { ...c, ...safePatch } : c)),
    }));
  };

  const deleteCurrentAccount = async () => {
    if (!currentUser) return;
    const uid = currentUser.id;
    if (supabase) {
      await supabase.from('profiles').delete().eq('id', uid);
      await supabase.auth.signOut();
    }
    setState((prev) => ({
      ...prev,
      currentUserId: null,
      creators: prev.creators.filter((c) => c.id !== uid),
      videos: prev.videos.filter((v) => v.creatorId !== uid),
      liveChannels: prev.liveChannels.filter((ch) => ch.creatorId !== uid),
    }));
  };

  const checkDuplicateVideo = (title: string, embedUrl: string) => {
    const normTitle = title.trim().toLowerCase();
    const normEmbed = normalizeEmbedUrl(embedUrl).toLowerCase();
    return state.videos.find(
      (v) =>
        v.status !== 'removed' &&
        (v.title.trim().toLowerCase() === normTitle || (normEmbed && v.embedUrl.toLowerCase() === normEmbed))
    );
  };

  const publishVideo = (input: PublishVideoInput) => {
    if (!currentUser) return { ok: false, error: 'Please sign in as a creator first.' };
    if (!input.copyrightDeclared) {
      return { ok: false, error: 'You must confirm copyright ownership or valid license rights before publishing.' };
    }
    if (input.title.trim().length < 3) return { ok: false, error: 'Video title must be at least 3 characters.' };

    const normalizedUrl = normalizeEmbedUrl(input.embedUrl);
    const isValidUrl =
      normalizedUrl.startsWith('https://') ||
      normalizedUrl.startsWith('/api/storage/files/') ||
      normalizedUrl.startsWith('http://localhost:');
    if (!isValidUrl) {
      return {
        ok: false,
        error: 'Please provide a valid HTTPS media/embed URL or upload via Multi-Cloud Storage.',
      };
    }

    const dup = checkDuplicateVideo(input.title, normalizedUrl);
    if (dup) {
      return { ok: false, error: `Duplicate detected: "${dup.title}" is already listed on STREAMNEXA.` };
    }

    const nextBytes = currentUser.storageUsedBytes + Math.max(0, input.fileSizeBytes);
    if (nextBytes > currentUser.storageLimitBytes) {
      return {
        ok: false,
        error: `Free storage limit (${state.settings.freeTierStorageMb} MB) exceeded. Use an authorized YouTube or Internet Archive embed URL instead.`,
      };
    }

    const slug = `${input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const video: VideoItem = {
      id: `vid-${Date.now()}`,
      creatorId: currentUser.id,
      creatorUsername: currentUser.username,
      creatorName: currentUser.channelName || currentUser.displayName,
      title: input.title.trim(),
      slug,
      description: input.description.trim(),
      category: input.category,
      language: input.language,
      country: input.country,
      tags: input.tags.filter(Boolean),
      thumbnailUrl: input.thumbnailUrl.trim() || ASSET.creatorStudio,
      sourceType: input.sourceType,
      embedUrl: normalizedUrl,
      backupEmbedUrl: input.backupEmbedUrl?.trim() || undefined,
      storageProviderName: input.storageProviderName?.trim() || undefined,
      licenseType: input.licenseType.trim() || 'Creator Original / Multi-Cloud Hosted',
      copyrightDeclared: true,
      duration: input.duration.trim() || '10:00',
      fileSizeBytes: Math.max(0, input.fileSizeBytes),
      status: input.status,
      featured: false,
      views: 0,
      isLive: input.category === 'Live Channels',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      videos: [video, ...prev.videos],
      creators: prev.creators.map((c) =>
        c.id === currentUser.id ? { ...c, storageUsedBytes: nextBytes } : c
      ),
    }));

    return { ok: true, video };
  };

  const adminPublishCloudVideo = (input: {
    title: string;
    description: string;
    category: CategoryName;
    embedUrl: string;
    backupEmbedUrl?: string;
    storageProviderName?: string;
    fileSizeBytes?: number;
  }): VideoItem => {
    const firstCreator = state.creators[0];
    const slug = `${input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const video: VideoItem = {
      id: `vid-${Date.now()}`,
      creatorId: firstCreator?.id || 'admin-channel',
      creatorUsername: firstCreator?.username || 'open-cinema-india',
      creatorName: firstCreator?.channelName || 'STREAMNEXA Official Cloud',
      title: input.title.trim(),
      slug,
      description: input.description.trim() || 'Multi-cloud hosted verified stream.',
      category: input.category,
      language: 'English',
      country: 'India',
      tags: ['multi-cloud', input.category.toLowerCase(), 'streamnexa'],
      thumbnailUrl: ASSET.heroCinema,
      sourceType: 'multi_cloud_storage',
      embedUrl: normalizeEmbedUrl(input.embedUrl),
      backupEmbedUrl: input.backupEmbedUrl?.trim() || undefined,
      storageProviderName: input.storageProviderName || 'Cloudflare R2 Edge Bucket',
      licenseType: 'Verified Multi-Cloud Object',
      copyrightDeclared: true,
      duration: '08:30',
      fileSizeBytes: Math.max(0, input.fileSizeBytes || 0),
      status: 'published',
      featured: true,
      views: 1,
      isLive: input.category === 'Live Channels',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      videos: [video, ...prev.videos],
    }));

    return video;
  };

  const updateVideoStatus = (id: string, status: VideoItem['status']) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((v) => (v.id === id ? { ...v, status } : v)),
    }));
  };

  const toggleVideoFeatured = (id: string) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.map((v) => (v.id === id ? { ...v, featured: !v.featured } : v)),
    }));
  };

  const deleteVideo = (id: string) => {
    setState((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== id),
    }));
  };

  const recordVideoView = (videoId: string) => {
    setState((prev) => {
      const existingHistory = prev.watchHistory.find((w) => w.videoId === videoId);
      const nextHistory = [
        {
          videoId,
          progressPct: existingHistory ? Math.min(95, existingHistory.progressPct + 15) : 20,
          lastWatchedAt: new Date().toISOString(),
        },
        ...prev.watchHistory.filter((w) => w.videoId !== videoId),
      ].slice(0, 12);

      return {
        ...prev,
        videos: prev.videos.map((v) => (v.id === videoId ? { ...v, views: v.views + 1 } : v)),
        watchHistory: nextHistory,
      };
    });
  };

  const toggleWatchlist = (videoId: string) => {
    setState((prev) => ({
      ...prev,
      watchlist: prev.watchlist.includes(videoId)
        ? prev.watchlist.filter((id) => id !== videoId)
        : [videoId, ...prev.watchlist],
    }));
  };

  const updateWatchProgress = (videoId: string, progressPct: number) => {
    setState((prev) => ({
      ...prev,
      watchHistory: [
        { videoId, progressPct, lastWatchedAt: new Date().toISOString() },
        ...prev.watchHistory.filter((w) => w.videoId !== videoId),
      ].slice(0, 12),
    }));
  };

  const addLiveChannel = (input: Omit<LiveChannel, 'id' | 'creatorId' | 'creatorUsername'>) => {
    if (!currentUser) return { ok: false, error: 'Sign in as a creator to connect live channels.' };
    const embedUrl = normalizeEmbedUrl(input.embedUrl);
    if (!embedUrl.startsWith('https://')) {
      return { ok: false, error: 'Please provide an authorized HTTPS live embed URL.' };
    }
    const channel: LiveChannel = {
      ...input,
      id: `live-${Date.now()}`,
      creatorId: currentUser.id,
      creatorUsername: currentUser.username,
      embedUrl,
      thumbnailUrl: input.thumbnailUrl || ASSET.gamingArena,
    };
    setState((prev) => ({ ...prev, liveChannels: [channel, ...prev.liveChannels] }));
    return { ok: true };
  };

  const removeLiveChannel = (id: string) => {
    setState((prev) => ({ ...prev, liveChannels: prev.liveChannels.filter((c) => c.id !== id) }));
  };

  const createInvitation: StoreContextValue['createInvitation'] = (input) => {
    const slug = `${input.channelName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
    const inv: CreatorInvitation = {
      id: `inv-${Date.now()}`,
      youtubeChannelId: input.youtubeChannelId,
      channelName: input.channelName.trim(),
      country: input.country,
      category: input.category,
      contactEmail: input.contactEmail.trim(),
      optInConfirmed: input.optInConfirmed,
      invitationSlug: slug,
      emailDraft: input.emailDraft,
      status: 'draft',
      unsubscribeToken: `unsub-${Math.random().toString(36).slice(2, 10)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, invitations: [inv, ...prev.invitations] }));
    return inv;
  };

  const updateInvitationStatus = (id: string, status: CreatorInvitation['status']) => {
    setState((prev) => ({
      ...prev,
      invitations: prev.invitations.map((i) => (i.id === id ? { ...i, status } : i)),
    }));
  };

  const submitCopyrightComplaint: StoreContextValue['submitCopyrightComplaint'] = (input) => {
    const item: CopyrightComplaint = {
      ...input,
      id: `dmca-${Date.now()}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, complaints: [item, ...prev.complaints] }));
  };

  const updateComplaintStatus = (id: string, status: CopyrightComplaint['status']) => {
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => (c.id === id ? { ...c, status } : c)),
    }));
  };

  const submitContentReport: StoreContextValue['submitContentReport'] = (input) => {
    const item: ContentReport = {
      ...input,
      id: `rep-${Date.now()}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, reports: [item, ...prev.reports] }));
  };

  const updateReportStatus = (id: string, status: ContentReport['status']) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
  };

  const adminUpdateCreator: StoreContextValue['adminUpdateCreator'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const updateSettings = (patch: Partial<PlatformSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        currentUser,
        supabaseConnected: isSupabaseConfigured,
        registerCreator,
        loginWithEmail,
        loginWithGoogle,
        logout,
        updateCurrentProfile,
        deleteCurrentAccount,
        publishVideo,
        adminPublishCloudVideo,
        updateVideoStatus,
        toggleVideoFeatured,
        deleteVideo,
        recordVideoView,
        toggleWatchlist,
        updateWatchProgress,
        addLiveChannel,
        removeLiveChannel,
        createInvitation,
        updateInvitationStatus,
        submitCopyrightComplaint,
        updateComplaintStatus,
        submitContentReport,
        updateReportStatus,
        adminUpdateCreator,
        updateSettings,
        checkDuplicateVideo,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
