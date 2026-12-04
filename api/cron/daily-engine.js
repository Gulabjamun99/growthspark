import {
  appendUtmParams,
  buildBiblePromptFromRow,
  callGeminiServer,
  checkForbiddenWords,
  getAgentModesMap,
  getSupabaseServer,
  sendTelegramApproval,
  verifyCronAuth,
} from '../_lib/engine.js';

export default async function handler(req, res) {
  if (!verifyCronAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid CRON_SECRET' });
  }

  try {
    const supabase = getSupabaseServer();
    const modes = await getAgentModesMap(supabase);

    // Query online products (also keeps Supabase free-tier DB active)
    const { data: products, error: prodErr } = await supabase
      .from('products')
      .select('*')
      .eq('is_online', true);

    if (prodErr) throw new Error(prodErr.message);

    const results = [];
    const todayStr = new Date().toISOString().slice(0, 10);

    if (modes.daily_content === 'OFF') {
      await supabase.from('agent_logs').insert({
        agent_name: 'DailyEngine',
        action: 'heartbeat_skipped_off',
        status: 'skipped',
        details: { products_count: (products || []).length },
      });
      return res.status(200).json({ ok: true, mode: 'OFF', productsChecked: (products || []).length });
    }

    for (const product of products || []) {
      const effectiveMode =
        modes.daily_content === 'FULL_AUTO' && product.safety_mode === 'AUTO_MODE'
          ? 'FULL_AUTO'
          : 'APPROVAL';

      const systemInstruction = buildBiblePromptFromRow(product);
      const features = Array.isArray(product.core_features) ? product.core_features : [];
      const pickedFeature = features[0] || product.name;
      const utmUrl = appendUtmParams(product.url, {
        source: 'daily_autopilot',
        campaign: todayStr,
      });

      const prompt = `Generate 1 high-converting daily growth post (Hinglish 30-sec Reel/Short script + CTA) for "${product.name}" on ${todayStr}.
Highlight: ${pickedFeature}
MUST include this exact tracked link: ${utmUrl || product.url || ''}
Strictly obey DO NOT SAY guardrails.
Return ONLY valid JSON: { "content": "...", "platform": "Instagram/YouTube" }`;

      const ai = await callGeminiServer({ systemInstruction, prompt, jsonMode: true });
      const content = ai?.content || '';
      const forbiddenFound = checkForbiddenWords(content, product.do_not_say);
      const status =
        effectiveMode === 'FULL_AUTO' && forbiddenFound.length === 0
          ? 'Approved'
          : 'Pending_Approval';

      const itemId = `cnt-cron-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      await supabase.from('content_calendar').insert({
        id: itemId,
        product_id: product.id,
        feature: pickedFeature,
        language: 'Hinglish',
        format: '30-sec Reel/Short Script with 3-second hook',
        platform: ai?.platform || 'Instagram/YouTube',
        content,
        qa: { forbiddenFound, passed: forbiddenFound.length === 0 },
        status,
        scheduled_at: new Date().toISOString(),
      });

      let telegram = { sent: false };
      if (status === 'Pending_Approval') {
        telegram = await sendTelegramApproval({
          title: `Daily Content Approval • ${product.name}`,
          preview: content,
          entityType: 'content',
          entityId: itemId,
        });
      }

      await supabase.from('agent_logs').insert({
        product_id: product.id,
        agent_name: 'DailyEngine',
        action: 'generate_daily_content',
        status: 'success',
        details: { itemId, calendarStatus: status, telegramSent: telegram.sent },
      });

      results.push({ productId: product.id, itemId, status, telegramSent: telegram.sent });
    }

    return res.status(200).json({ ok: true, date: todayStr, results });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
