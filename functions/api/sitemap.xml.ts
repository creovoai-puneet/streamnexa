interface Env {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SITE_URL?: string;
}

const STATIC_PATHS = [
  '/', '/live', '/movies', '/series', '/music', '/gaming',
  '/creators', '/channels', '/categories', '/trending', '/about', '/blog',
  '/free-live-streaming', '/multi-streaming-platform', '/free-creator-channel',
  '/movie-streaming', '/live-tv', '/gaming-streaming', '/music-videos',
  '/video-creators', '/creators/india', '/creators/worldwide',
  '/legal/privacy', '/legal/terms', '/legal/cookies', '/legal/copyright',
];

export const onRequestGet = async (context: { env: Env }) => {
  const siteUrl = (context.env.SITE_URL || 'https://streamnexa.pages.dev').replace(/\/$/, '');
  const dynamicUrls: string[] = [];

  if (context.env.VITE_SUPABASE_URL && context.env.VITE_SUPABASE_ANON_KEY) {
    try {
      const headers = {
        apikey: context.env.VITE_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${context.env.VITE_SUPABASE_ANON_KEY}`,
      };
      const [profilesRes, videosRes] = await Promise.all([
        fetch(`${context.env.VITE_SUPABASE_URL}/rest/v1/profiles?select=username&creator_status=eq.approved&limit=200`, { headers }),
        fetch(`${context.env.VITE_SUPABASE_URL}/rest/v1/videos?select=id&status=eq.published&limit=300`, { headers }),
      ]);
      if (profilesRes.ok) {
        const profiles = (await profilesRes.json()) as Array<{ username: string }>;
        profiles.forEach((p) => dynamicUrls.push(`/creator/${encodeURIComponent(p.username)}`));
      }
      if (videosRes.ok) {
        const videos = (await videosRes.json()) as Array<{ id: string }>;
        videos.forEach((v) => dynamicUrls.push(`/watch/${encodeURIComponent(v.id)}`));
      }
    } catch {
      // Fall back cleanly to static paths if Supabase is unreachable
    }
  }

  const allUrls = [...STATIC_PATHS, ...dynamicUrls];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (path) =>
      `  <url><loc>${siteUrl}${path}</loc><changefreq>${path === '/' ? 'daily' : 'weekly'}</changefreq><priority>${path === '/' ? '1.0' : '0.8'}</priority></url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
