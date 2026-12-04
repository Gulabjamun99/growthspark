import { getSupabaseServer, verifyCronAuth } from '../_lib/engine.js';

async function publishToTelegram(post) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const channelId = process.env.TELEGRAM_CHANNEL_ID || process.env.TELEGRAM_CHAT_ID;
  if (!token || !channelId) {
    return { published: false, reason: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID' };
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: channelId,
      text: post.content,
    }),
  });
  return { published: res.ok, platform: 'Telegram', status: res.status };
}

async function publishToInstagram(post) {
  const igUserId = process.env.IG_USER_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;
  const mediaUrl = post.qa?.mediaUrl || '';
  if (!igUserId || !accessToken || !mediaUrl) {
    return {
      published: false,
      reason: 'Missing IG_USER_ID, META_ACCESS_TOKEN, or public mediaUrl',
    };
  }
  const createRes = await fetch(`https://graph.facebook.com/v20.0/${igUserId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_url: mediaUrl,
      caption: post.content,
      access_token: accessToken,
    }),
  });
  const created = await createRes.json();
  if (!createRes.ok || !created.id) {
    return { published: false, reason: created?.error?.message || 'IG media container failed' };
  }
  const pubRes = await fetch(`https://graph.facebook.com/v20.0/${igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      creation_id: created.id,
      access_token: accessToken,
    }),
  });
  return { published: pubRes.ok, platform: 'Instagram', status: pubRes.status };
}

async function publishToYouTube(post) {
  const ytToken = process.env.YOUTUBE_ACCESS_TOKEN;
  if (!ytToken) {
    return { published: false, reason: 'Missing YOUTUBE_ACCESS_TOKEN' };
  }
  // YouTube Data API requires multipart video binary; log metadata readiness when OAuth token is present
  return {
    published: false,
    platform: 'YouTube',
    reason: 'Video binary upload requires client/studio upload; copy & pinned comment ready.',
    title: post.feature || 'YouTube Short',
  };
}

export default async function handler(req, res) {
  if (!verifyCronAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid CRON_SECRET' });
  }

  try {
    const supabase = getSupabaseServer();
    const nowIso = new Date().toISOString();

    const { data: duePosts, error } = await supabase
      .from('content_calendar')
      .select('*')
      .eq('status', 'Approved')
      .or(`scheduled_at.is.null,scheduled_at.lte.${nowIso}`)
      .limit(10);

    if (error) throw new Error(error.message);

    const results = [];

    for (const post of duePosts || []) {
      const platformLower = (post.platform || post.format || '').toLowerCase();
      let outcome;

      if (platformLower.includes('instagram')) {
        outcome = await publishToInstagram(post);
      } else if (platformLower.includes('youtube')) {
        outcome = await publishToYouTube(post);
      } else {
        outcome = await publishToTelegram(post);
      }

      if (outcome.published) {
        await supabase.from('content_calendar').update({ status: 'Posted' }).eq('id', post.id);
      }

      await supabase.from('agent_logs').insert({
        product_id: post.product_id,
        agent_name: 'PublisherAgent',
        action: outcome.published ? 'auto_publish_success' : 'auto_publish_skipped',
        status: outcome.published ? 'success' : 'skipped',
        details: { postId: post.id, platform: post.platform, ...outcome },
      });

      results.push({ postId: post.id, ...outcome });
    }

    return res.status(200).json({
      ok: true,
      checked: (duePosts || []).length,
      results,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
