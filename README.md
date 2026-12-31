# STREAMNEXA — One Platform. Every Stream. Worldwide.

A production-ready, zero-budget (**₹0**) global streaming discovery and creator platform built with **React + TypeScript + Vite + Tailwind CSS + Supabase Free + Cloudflare Pages Free**.

## Live Links
- **GitHub Repository:** https://github.com/creovoai-puneet/streamnexa
- **Instant Live Preview (GitHub Pages):** https://creovoai-puneet.github.io/streamnexa/
- **Target Cloudflare Pages Production URL:** `https://streamnexa.pages.dev/`

---

## Core Modules Included
1. **Dark Navy Global Streaming UI:** Mobile-first dark navy (`#050914` / `#091022`) & electric cyan interface with all 11 navigation sections (`Home`, `Live`, `Movies`, `Series`, `Music`, `Gaming`, `Creators`, `Channels`, `Categories`, `Trending`, `About`).
2. **Creator Registration & Public Profiles:** Email + Google OAuth (Supabase Auth) with public indexable creator URLs (`/creator/:username`), custom bio, social links, channel directory, and account deletion.
3. **Automatic Creator Acquisition (`/automation`):** Official YouTube Data API v3 channel discovery via Cloudflare Pages Function (`/api/youtube-discover`), compliant opt-in creator invitation drafts + `/api/invite` email dispatch with unsubscribe links, AI SEO metadata helper, duplicate video detector, and live XML sitemap generator.
4. **Multi-Streaming Hub (`/studio` & `/live`):** Connect YouTube Live, Twitch, and Facebook Live channels, show live embeds, schedule upcoming sessions, and follow OBS Studio setup instructions.
5. **Verified Open-Licensed Entertainment Library:** Strictly verified Public Domain (Internet Archive), Creative Commons CC-BY (Blender Open Movies), NASA Public Domain live/mission media, and authorized official YouTube embeds across all 9 categories — with Search, Filters, Watchlist, Continue Watching, and Related Streams.
6. **Creator Video Upload & Storage Guardrails:** Configured **100 MB** free-tier direct-upload cap with real-time quota bar, mandatory copyright ownership declaration, draft/publish controls, and unlimited 0 MB authorized external embeds.
7. **Google SEO & Ranking Engine:** Dynamic titles, meta descriptions, canonicals, Open Graph/Twitter cards, `VideoObject`, `ProfilePage`, `Article`, `FAQPage`, `BreadcrumbList`, `Organization`, and `WebSite` JSON-LD schemas, `robots.txt`, static + dynamic `/api/sitemap.xml`, original Blog (`/blog`), and all **10 dedicated SEO landing pages**:
   - `/free-live-streaming`
   - `/multi-streaming-platform`
   - `/free-creator-channel`
   - `/movie-streaming`
   - `/live-tv`
   - `/gaming-streaming`
   - `/music-videos`
   - `/video-creators`
   - `/creators/india`
   - `/creators/worldwide`
8. **Creator Referral System:** Unique referral links per creator, registration tracking, and public referral leaderboard (explicitly non-cash community rewards during ₹0 launch).
9. **Future Monetization Modules (Disabled Initially):** Free/Premium membership, Creator Subscriptions, AdSense `ads.txt` readiness, and revenue-share blueprints with payment collection explicitly turned **OFF** until admin approval.
10. **Role-Based Admin Dashboard (`/admin`):** Zero hardcoded credentials in frontend code. Strictly checks Supabase `public.profiles.role = 'admin'` in production, covering creator approval/verification, video approval/featured/takedown, DMCA complaint queue, viewer reports, country analytics, and platform settings.
11. **Copyright & Legal Compliance:** Interactive Copyright/DMCA Takedown form (`/legal/copyright`), Privacy Policy + Unsubscribe handler (`/legal/privacy`), Terms of Service (`/legal/terms`), and Cookie Policy (`/legal/cookies`).

---

## Zero-Budget Deployment Guide (Cloudflare Pages + Supabase Free)

### 1. Set Up Supabase Free Database & Auth
1. Create a free project at [supabase.com](https://supabase.com/).
2. Open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql) to create all 10 tables, indexes, and Row-Level Security (RLS) policies.
3. In **Authentication → Providers**, enable **Email** and optionally **Google OAuth** (add `https://streamnexa.pages.dev/studio` to Redirect URLs).
4. Register your own account on the site, then promote yourself to Admin securely on the server side:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', verified = true
   WHERE email = 'puneettakkar293@gmail.com';
   ```

### 2. Deploy to Cloudflare Pages Free (`streamnexa.pages.dev`)
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select repository **`creovoai-puneet/streamnexa`** (branch `main`).
3. Configure build settings:
   - **Project name:** `streamnexa` (assigns `https://streamnexa.pages.dev`)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add Environment Variables (see [`.env.example`](./.env.example)):
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase anon public key
   - `VITE_SITE_URL` — `https://streamnexa.pages.dev`
   - *(Optional server-side secret)* `YOUTUBE_API_KEY` — official YouTube Data API v3 key (used only inside `/functions/api/youtube-discover.ts`)
   - *(Optional server-side secret)* `RESEND_API_KEY` — Resend Free Tier key (used only inside `/functions/api/invite.ts` for opt-in emails)
5. Deploy! Both the React app and all `/functions/api/*` serverless endpoints go live automatically with free SSL.

### 3. Google Search Console Verification
1. Open [Google Search Console](https://search.google.com/search-console) and add `https://streamnexa.pages.dev`.
2. Verify via HTML file upload (`public/`) or `<meta name="google-site-verification" ... />` in `index.html`.
3. Submit both `https://streamnexa.pages.dev/sitemap.xml` and `https://streamnexa.pages.dev/api/sitemap.xml`.

---

## Features Requiring External Infrastructure / Credentials
STREAMNEXA is transparent about what runs at **₹0** vs. what needs external services if you decide to scale later:
- **Simultaneous RTMP Multi-Stream Relay:** Requires an external RTMP ingest server (e.g., Nginx-RTMP VPS, Livepeer, or Restream). Free tier manages authorized embeds & schedules honestly without simulating RTMP relays.
- **Live YouTube Channel Discovery:** Requires a free Google Cloud **YouTube Data API v3** key (`YOUTUBE_API_KEY` server secret).
- **Automated Opt-In Email Dispatch:** Requires a free-tier **Resend** API key (`RESEND_API_KEY` server secret). Without it, compliant drafts can be copied and sent manually.
- **Large Direct Video Hosting (>100 MB/creator):** Requires object storage/CDN (e.g., Cloudflare R2 or Cloudflare Stream) once budget is approved.
- **Paid Subscriptions / Payouts:** Payment collection is intentionally disabled at launch until an approved gateway (Razorpay / Stripe) is enabled by an admin.

---

## Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```
Build & typecheck:
```bash
npm run typecheck
npm run build
```
