interface Env {
  VITE_SUPABASE_URL?: string;
  YOUTUBE_API_KEY?: string;
  RESEND_API_KEY?: string;
}

export const onRequestGet = async (context: { env: Env }) => {
  return new Response(
    JSON.stringify({
      ok: true,
      service: 'streamnexa-pages-api',
      integrations: {
        supabaseConfigured: Boolean(context.env.VITE_SUPABASE_URL),
        youtubeDataApiConfigured: Boolean(context.env.YOUTUBE_API_KEY),
        resendEmailConfigured: Boolean(context.env.RESEND_API_KEY),
        rtmpIngestServerConfigured: false,
        paymentsEnabled: false,
      },
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
};
