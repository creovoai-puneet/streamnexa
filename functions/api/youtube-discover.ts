interface Env {
  YOUTUBE_API_KEY?: string;
}

interface YouTubeSearchItem {
  id: { channelId?: string };
  snippet: {
    channelId: string;
    title: string;
    description: string;
    thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
    publishedAt: string;
  };
}

const REGION_MAP: Record<string, string> = {
  India: 'IN',
  USA: 'US',
  UK: 'GB',
  Canada: 'CA',
  Australia: 'AU',
  Worldwide: 'US',
};

export const onRequestGet = async (context: { request: Request; env: Env }) => {
  const url = new URL(context.request.url);
  const query = (url.searchParams.get('q') || '').trim().slice(0, 80);
  const country = (url.searchParams.get('country') || 'India').trim();
  const category = (url.searchParams.get('category') || 'Education').trim();
  const maxResults = Math.min(Math.max(Number(url.searchParams.get('limit') || 6), 1), 12);

  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300',
  };

  const apiKey = context.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        configured: false,
        source: 'official_youtube_api_unconfigured',
        message:
          'Add YOUTUBE_API_KEY in Cloudflare Pages environment variables to enable live official YouTube Data API v3 channel discovery.',
        channels: [],
      }),
      { status: 200, headers }
    );
  }

  try {
    const regionCode = REGION_MAP[country] || 'IN';
    const searchTerm = query || `${category} creator ${country === 'Worldwide' ? '' : country}`.trim();
    const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    apiUrl.searchParams.set('part', 'snippet');
    apiUrl.searchParams.set('type', 'channel');
    apiUrl.searchParams.set('q', searchTerm);
    apiUrl.searchParams.set('regionCode', regionCode);
    apiUrl.searchParams.set('maxResults', String(maxResults));
    apiUrl.searchParams.set('safeSearch', 'strict');
    apiUrl.searchParams.set('key', apiKey);

    const res = await fetch(apiUrl.toString());
    if (!res.ok) {
      return new Response(
        JSON.stringify({
          configured: true,
          error: `YouTube API returned HTTP ${res.status}. Verify API quota and restrictions.`,
          channels: [],
        }),
        { status: 502, headers }
      );
    }

    const data = (await res.json()) as { items?: YouTubeSearchItem[] };
    const channels = (data.items || []).map((item) => ({
      channelId: item.snippet.channelId || item.id.channelId || '',
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || '',
      publishedAt: item.snippet.publishedAt,
      country,
      category,
      channelUrl: `https://www.youtube.com/channel/${item.snippet.channelId || item.id.channelId || ''}`,
      emerging: new Date(item.snippet.publishedAt).getFullYear() >= 2022,
    }));

    return new Response(
      JSON.stringify({
        configured: true,
        source: 'youtube_data_api_v3',
        quotaNote: 'Uses official YouTube Data API v3 search.list (100 quota units/call). Cached 5 min.',
        channels,
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        configured: true,
        error: err instanceof Error ? err.message : 'Discovery request failed',
        channels: [],
      }),
      { status: 500, headers }
    );
  }
};
