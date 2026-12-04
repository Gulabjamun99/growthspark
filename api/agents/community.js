import {
  buildBiblePromptFromRow,
  callGeminiServer,
  checkForbiddenWords,
  getAgentModesMap,
  getSupabaseServer,
  sendTelegramApproval,
  verifyCronAuth,
} from '../_lib/engine.js';

async function fetchRecentYouTubeComments() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const channelId = process.env.YOUTUBE_CHANNEL_ID;
  if (!apiKey || !channelId) return [];

  const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&allThreadsRelatedToChannelId=${encodeURIComponent(
    channelId
  )}&maxResults=5&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.items || []).map((item) => {
    const s = item.snippet?.topLevelComment?.snippet || {};
    return {
      id: item.id,
      source: 'YouTube',
      author: s.authorDisplayName || 'Viewer',
      text: s.textDisplay || '',
      rating: null,
    };
  });
}

async function postYouTubeReply(parentId, replyText) {
  const ytToken = process.env.YOUTUBE_ACCESS_TOKEN;
  if (!ytToken || !parentId) return false;
  const res = await fetch('https://www.googleapis.com/youtube/v3/comments?part=snippet', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ytToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      snippet: {
        parentId,
        textOriginal: replyText,
      },
    }),
  });
  return res.ok;
}

export default async function handler(req, res) {
  if (!verifyCronAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid CRON_SECRET' });
  }

  try {
    const supabase = getSupabaseServer();
    const modes = await getAgentModesMap(supabase);

    if (modes.community_reply === 'OFF') {
      return res.status(200).json({ ok: true, mode: 'OFF', replies: [] });
    }

    const body = req.body || {};
    const { productId, reviews: providedReviews } = body;

    let productQuery = supabase.from('products').select('*').eq('is_online', true);
    if (productId) {
      productQuery = supabase.from('products').select('*').eq('id', productId);
    }
    const { data: products } = await productQuery.limit(1);
    const product = products?.[0];
    if (!product) {
      return res.status(404).json({ ok: false, error: 'No active product found in Supabase.' });
    }

    let reviews = Array.isArray(providedReviews) ? providedReviews : [];
    if (reviews.length === 0) {
      reviews = await fetchRecentYouTubeComments();
    }

    if (reviews.length === 0) {
      return res.status(200).json({
        ok: true,
        message: 'No new YouTube comments or reviews provided.',
        replies: [],
      });
    }

    const systemInstruction = buildBiblePromptFromRow(product);
    const isFullAuto =
      modes.community_reply === 'FULL_AUTO' && product.safety_mode === 'AUTO_MODE';

    const replies = [];
    for (const rev of reviews.slice(0, 5)) {
      const prompt = `Draft a short, warm, helpful public reply (<60 words) to this user ${
        rev.source || 'Review'
      } comment.
Author: ${rev.author || 'User'}
Rating: ${rev.rating ? `${rev.rating}★` : 'N/A'}
Comment: "${rev.text}"

Rules:
- Thank them if positive, or empathetically offer help if negative.
- Follow Product Bible & DO NOT SAY guardrails strictly.
- Return plain text only.`;

      const replyText = await callGeminiServer({ systemInstruction, prompt, jsonMode: false });
      const forbiddenFound = checkForbiddenWords(replyText, product.do_not_say);
      const replyId = `rep-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      let status = isFullAuto && forbiddenFound.length === 0 ? 'auto_approved' : 'Pending_Approval';
      let posted = false;

      if (status === 'auto_approved' && rev.source === 'YouTube' && rev.id) {
        posted = await postYouTubeReply(rev.id, replyText);
        if (posted) status = 'Posted';
      }

      if (status === 'Pending_Approval') {
        await sendTelegramApproval({
          title: `Community Reply • ${rev.source || 'Review'} (${product.name})`,
          preview: `User (${rev.author || 'User'}): "${rev.text}"\n\nDraft Reply:\n${replyText}`,
          entityType: 'reply',
          entityId: replyId,
        });
      }

      await supabase.from('agent_logs').insert({
        product_id: product.id,
        agent_name: 'CommunityAgent',
        action: 'draft_review_reply',
        status,
        details: {
          replyId,
          source: rev.source || 'Review',
          posted,
          forbiddenFound,
          replyText,
        },
      });

      replies.push({ replyId, source: rev.source, status, posted, replyText, forbiddenFound });
    }

    return res.status(200).json({ ok: true, productId: product.id, replies });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
