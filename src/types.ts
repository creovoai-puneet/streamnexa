export type CategoryName =
  | 'Movies'
  | 'Web Series'
  | 'Documentaries'
  | 'Music Videos'
  | 'Comedy'
  | 'Education'
  | 'Gaming'
  | 'Kids Content'
  | 'Live Channels';

export type SourceType =
  | 'youtube_embed'
  | 'internet_archive'
  | 'wikimedia_commons'
  | 'nasa_media'
  | 'authorized_stream'
  | 'creator_upload';

export type UserRole = 'viewer' | 'creator' | 'admin';

export interface SocialLinks {
  youtube?: string;
  twitch?: string;
  instagram?: string;
  x?: string;
  website?: string;
}

export interface CreatorProfile {
  id: string;
  email: string;
  username: string;
  displayName: string;
  channelName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  country: string;
  language: string;
  category: CategoryName;
  youtubeChannelId: string;
  socialLinks: SocialLinks;
  role: UserRole;
  creatorStatus: 'pending' | 'approved' | 'suspended';
  verified: boolean;
  isShowcase?: boolean;
  referralCode: string;
  referredBy?: string;
  storageUsedBytes: number;
  storageLimitBytes: number;
  createdAt: string;
}

export interface VideoItem {
  id: string;
  creatorId: string;
  creatorUsername: string;
  creatorName: string;
  title: string;
  slug: string;
  description: string;
  category: CategoryName;
  language: string;
  country: string;
  tags: string[];
  thumbnailUrl: string;
  sourceType: SourceType;
  embedUrl: string;
  licenseType: string;
  copyrightDeclared: boolean;
  duration: string;
  fileSizeBytes: number;
  status: 'draft' | 'pending_review' | 'published' | 'removed';
  featured: boolean;
  views: number;
  isLive?: boolean;
  createdAt: string;
}

export interface LiveChannel {
  id: string;
  creatorId: string;
  creatorUsername: string;
  platform: 'youtube_live' | 'twitch' | 'facebook_live';
  channelHandle: string;
  streamTitle: string;
  embedUrl: string;
  category: CategoryName;
  status: 'live' | 'scheduled' | 'offline';
  scheduledAt?: string;
  thumbnailUrl: string;
}

export interface CreatorInvitation {
  id: string;
  youtubeChannelId?: string;
  channelName: string;
  country: string;
  category: CategoryName;
  contactEmail: string;
  optInConfirmed: boolean;
  invitationSlug: string;
  emailDraft: string;
  status: 'draft' | 'sent' | 'accepted' | 'unsubscribed';
  unsubscribeToken: string;
  createdAt: string;
}

export interface ReferralRecord {
  id: string;
  referrerCode: string;
  referredUsername: string;
  status: 'registered' | 'active_creator' | 'reward_eligible';
  rewardNote: string;
  createdAt: string;
}

export interface CopyrightComplaint {
  id: string;
  videoId?: string;
  contentUrl: string;
  claimantName: string;
  claimantEmail: string;
  ownershipProof: string;
  goodFaithDeclaration: boolean;
  status: 'open' | 'under_review' | 'removed' | 'dismissed';
  createdAt: string;
}

export interface ContentReport {
  id: string;
  videoId: string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface WatchProgress {
  videoId: string;
  progressPct: number;
  lastWatchedAt: string;
}

export interface PlatformSettings {
  paymentsEnabled: boolean;
  adsEnabled: boolean;
  freeTierStorageMb: number;
  requireCopyrightDeclaration: boolean;
  siteUrl: string;
  gscVerificationTag: string;
}

export interface SeoLandingDefinition {
  path: string;
  title: string;
  metaDescription: string;
  headline: string;
  subheadline: string;
  badge: string;
  filterCategory?: CategoryName;
  filterCountry?: string;
  highlights: Array<{ title: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
}

export interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  publishedAt: string;
  author: string;
  coverImage: string;
  sections: Array<{ heading: string; body: string }>;
}
