-- =============================================================================
-- STREAMNEXA — Production PostgreSQL Schema & Row-Level Security (Supabase Free)
-- =============================================================================
-- Run this SQL once in your Supabase SQL Editor (https://supabase.com/dashboard)
-- To promote your first admin account safely on the server side:
--   UPDATE public.profiles SET role = 'admin', verified = true WHERE email = 'you@example.com';
-- Never hardcode admin credentials in frontend source code.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (Viewers, Creators, Admins with strict RBAC)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  username text unique not null check (char_length(username) between 3 and 32 and username ~ '^[a-z0-9_-]+$'),
  display_name text not null check (char_length(display_name) between 2 and 80),
  channel_name text,
  bio text default '',
  avatar_url text default '',
  banner_url text default '',
  country text default 'India',
  language text default 'English',
  category text default 'Education',
  youtube_channel_id text default '',
  social_links jsonb default '{}'::jsonb,
  role text not null default 'viewer' check (role in ('viewer', 'creator', 'admin')),
  creator_status text not null default 'approved' check (creator_status in ('pending', 'approved', 'suspended')),
  verified boolean not null default false,
  referral_code text unique not null,
  referred_by text,
  storage_used_bytes bigint not null default 0 check (storage_used_bytes >= 0),
  storage_limit_bytes bigint not null default 104857600, -- 100 MB honest free tier cap
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. VIDEOS & ENTERTAINMENT LIBRARY
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles(id) on delete set null,
  creator_username text not null,
  creator_name text not null,
  title text not null check (char_length(title) between 3 and 160),
  slug text unique not null,
  description text not null default '',
  category text not null check (category in (
    'Movies', 'Web Series', 'Documentaries', 'Music Videos',
    'Comedy', 'Education', 'Gaming', 'Kids Content', 'Live Channels'
  )),
  language text not null default 'English',
  country text not null default 'Worldwide',
  tags text[] not null default '{}',
  thumbnail_url text not null,
  source_type text not null check (source_type in (
    'youtube_embed', 'internet_archive', 'wikimedia_commons', 'nasa_media', 'authorized_stream', 'creator_upload'
  )),
  embed_url text not null,
  license_type text not null default 'Authorized Embed',
  copyright_declared boolean not null default false check (copyright_declared = true),
  duration text not null default '10:00',
  file_size_bytes bigint not null default 0,
  status text not null default 'pending_review' check (status in ('draft', 'pending_review', 'published', 'removed')),
  featured boolean not null default false,
  views bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. MULTI-STREAMING CHANNELS & SCHEDULES
create table if not exists public.live_channels (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('youtube_live', 'twitch', 'facebook_live')),
  channel_handle text not null,
  stream_title text not null,
  embed_url text not null,
  category text not null default 'Live Channels',
  status text not null default 'scheduled' check (status in ('live', 'scheduled', 'offline')),
  scheduled_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. CREATOR ACQUISITION & OPT-IN INVITATIONS
create table if not exists public.creator_invitations (
  id uuid primary key default gen_random_uuid(),
  youtube_channel_id text,
  channel_name text not null,
  country text not null default 'India',
  category text not null default 'Education',
  contact_email text,
  opt_in_confirmed boolean not null default false,
  invitation_slug text unique not null,
  email_draft text not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'unsubscribed')),
  unsubscribe_token uuid not null default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 5. REFERRAL TRACKING
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_code text not null,
  referred_user_id uuid references public.profiles(id) on delete cascade,
  referred_username text not null,
  status text not null default 'registered' check (status in ('registered', 'active_creator', 'reward_eligible')),
  reward_note text default 'Non-cash community badge & featured spotlight eligibility',
  created_at timestamptz not null default now()
);

-- 6. WATCHLIST & CONTINUE WATCHING
create table if not exists public.watchlists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create table if not exists public.watch_history (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  progress_pct int not null default 0 check (progress_pct between 0 and 100),
  last_watched_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

-- 7. COPYRIGHT / DMCA COMPLAINTS & CONTENT REPORTS
create table if not exists public.copyright_complaints (
  id uuid primary key default gen_random_uuid(),
  video_id text,
  content_url text not null,
  claimant_name text not null,
  claimant_email text not null,
  ownership_proof text not null,
  good_faith_declaration boolean not null default false check (good_faith_declaration = true),
  status text not null default 'open' check (status in ('open', 'under_review', 'removed', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  video_id text not null,
  reporter_email text,
  reason text not null,
  details text default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

-- 8. PLATFORM SETTINGS (Monetization disabled by default on zero-budget launch)
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value)
values
  ('monetization', '{"payments_enabled": false, "ads_enabled": false, "note": "Zero-budget free launch; payments disabled until admin activation"}'::jsonb),
  ('storage', '{"free_tier_mb_per_creator": 100, "enforce_copyright_declaration": true}'::jsonb),
  ('seo', '{"site_url": "https://streamnexa.pages.dev", "gsc_verified": false}'::jsonb)
on conflict (key) do nothing;

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.live_channels enable row level security;
alter table public.creator_invitations enable row level security;
alter table public.referrals enable row level security;
alter table public.watchlists enable row level security;
alter table public.watch_history enable row level security;
alter table public.copyright_complaints enable row level security;
alter table public.content_reports enable row level security;
alter table public.platform_settings enable row level security;

-- Helper function checking admin role safely via auth.uid()
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles: public read (non-sensitive fields enforced at query level), self update (cannot self-escalate role)
create policy "Public can read profiles"
  on public.profiles for select using (true);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role in ('viewer', 'creator'));

create policy "Users can update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()))
  );

create policy "Users can delete own account"
  on public.profiles for delete
  using (auth.uid() = id or public.is_admin());

-- Videos: published visible to everyone; creators manage own; admins manage all
create policy "Anyone can view published videos"
  on public.videos for select
  using (status = 'published' or creator_id = auth.uid() or public.is_admin());

create policy "Creators can insert videos"
  on public.videos for insert
  with check (auth.uid() = creator_id and copyright_declared = true);

create policy "Creators update own videos or admin"
  on public.videos for update
  using (creator_id = auth.uid() or public.is_admin());

create policy "Creators delete own videos or admin"
  on public.videos for delete
  using (creator_id = auth.uid() or public.is_admin());

-- Live channels
create policy "Anyone can read live channels"
  on public.live_channels for select using (true);

create policy "Creators manage own live channels"
  on public.live_channels for all
  using (creator_id = auth.uid() or public.is_admin());

-- Watchlists & History: strictly owner-only
create policy "Owner manages watchlist"
  on public.watchlists for all
  using (auth.uid() = user_id);

create policy "Owner manages watch history"
  on public.watch_history for all
  using (auth.uid() = user_id);

-- Invitations & Referrals
create policy "Admins and creators read own invitations"
  on public.creator_invitations for select
  using (public.is_admin() or created_by = auth.uid());

create policy "Authenticated users create opt-in invitations"
  on public.creator_invitations for insert
  with check (auth.uid() = created_by);

create policy "Admins update invitations"
  on public.creator_invitations for update
  using (public.is_admin());

create policy "Public read referral leaderboard counts"
  on public.referrals for select using (true);

create policy "Authenticated insert referral"
  on public.referrals for insert with check (auth.uid() is not null);

-- Copyright complaints & reports: anyone can submit; only admins review
create policy "Anyone can submit DMCA complaint"
  on public.copyright_complaints for insert
  with check (good_faith_declaration = true);

create policy "Admins manage DMCA complaints"
  on public.copyright_complaints for select using (public.is_admin());

create policy "Admins update DMCA complaints"
  on public.copyright_complaints for update using (public.is_admin());

create policy "Anyone can submit content report"
  on public.content_reports for insert with check (true);

create policy "Admins manage content reports"
  on public.content_reports for select using (public.is_admin());

create policy "Admins update content reports"
  on public.content_reports for update using (public.is_admin());

-- Platform settings: public read, admin write
create policy "Public reads platform settings"
  on public.platform_settings for select using (true);

create policy "Admin updates platform settings"
  on public.platform_settings for all using (public.is_admin());

-- Indexes for fast discovery & SEO queries
create index if not exists idx_videos_category_status on public.videos (category, status);
create index if not exists idx_videos_creator_id on public.videos (creator_id);
create index if not exists idx_profiles_username on public.profiles (username);
create index if not exists idx_profiles_country on public.profiles (country);
