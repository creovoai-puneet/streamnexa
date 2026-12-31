interface Env {
  RESEND_API_KEY?: string;
  SITE_URL?: string;
}

interface InvitePayload {
  channelName?: string;
  recipientEmail?: string;
  optInConfirmed?: boolean;
  invitationSlug?: string;
  unsubscribeToken?: string;
  customMessage?: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const headers = { 'Content-Type': 'application/json' };
  let body: InvitePayload;
  try {
    body = (await context.request.json()) as InvitePayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), { status: 400, headers });
  }

  const channelName = (body.channelName || '').trim().slice(0, 100);
  const recipientEmail = (body.recipientEmail || '').trim().toLowerCase();
  const optInConfirmed = Boolean(body.optInConfirmed);

  if (!channelName || !recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    return new Response(
      JSON.stringify({ error: 'Valid channelName and recipientEmail are required.' }),
      { status: 400, headers }
    );
  }

  if (!optInConfirmed) {
    return new Response(
      JSON.stringify({
        error: 'Compliance block: Recipient opt-in or permitted business contact confirmation is required before sending.',
      }),
      { status: 403, headers }
    );
  }

  const siteUrl = (context.env.SITE_URL || 'https://streamnexa.pages.dev').replace(/\/$/, '');
  const inviteUrl = `${siteUrl}/free-creator-channel?invite=${encodeURIComponent(body.invitationSlug || channelName.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`;
  const unsubscribeUrl = `${siteUrl}/legal/privacy?unsubscribe=${encodeURIComponent(body.unsubscribeToken || 'token')}`;

  if (!context.env.RESEND_API_KEY) {
    return new Response(
      JSON.stringify({
        sent: false,
        configured: false,
        mode: 'draft_only',
        message:
          'RESEND_API_KEY is not configured yet. Draft saved locally — copy the compliant invitation text or add RESEND_API_KEY in Cloudflare Pages secrets to send via Resend Free Tier.',
        inviteUrl,
        unsubscribeUrl,
      }),
      { status: 200, headers }
    );
  }

  try {
    const emailHtml = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#0f172a">
        <h2>You're Invited to Claim Your Free STREAMNEXA Creator Channel</h2>
        <p>Hi ${channelName},</p>
        <p>${(body.customMessage || 'We would love to feature your channel in the STREAMNEXA global creator directory at ₹0 cost.').replace(/</g, '&lt;')}</p>
        <p><a href="${inviteUrl}" style="display:inline-block;padding:12px 20px;background:#0ea5e9;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Claim Free Creator Channel</a></p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0" />
        <p style="font-size:12px;color:#64748b">You received this invitation via an authorized creator contact request. <a href="${unsubscribeUrl}">Unsubscribe permanently</a>.</p>
      </div>
    `;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${context.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'STREAMNEXA Creators <onboarding@resend.dev>',
        to: [recipientEmail],
        subject: `${channelName} — Claim Your Free STREAMNEXA Creator Channel`,
        html: emailHtml,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      return new Response(
        JSON.stringify({ sent: false, error: `Email provider returned HTTP ${res.status}`, detail }),
        { status: 502, headers }
      );
    }

    return new Response(
      JSON.stringify({ sent: true, configured: true, inviteUrl, unsubscribeUrl }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ sent: false, error: err instanceof Error ? err.message : 'Send failed' }),
      { status: 500, headers }
    );
  }
};
