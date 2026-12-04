import {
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

    const { data: products } = await supabase.from('products').select('*').eq('is_online', true);
    const productMap = new Map((products || []).map((p) => [p.id, p]));

    const outreachActions = [];

    if (modes.crm_outreach !== 'OFF') {
      // Find up to 3 Cold/Warm leads that haven't been pitched yet or are due for follow-up
      const { data: leads } = await supabase
        .from('leads_crm')
        .select('*')
        .in('status', ['Cold', 'Warm'])
        .or(`last_pitch.eq.,next_followup_at.lte.${new Date().toISOString()}`)
        .limit(3);

      for (const lead of leads || []) {
        const product = productMap.get(lead.product_id);
        if (!product) continue;

        const systemInstruction = buildBiblePromptFromRow(product);
        const prompt = `Write a short, friendly, non-spammy outreach DM (<100 words) for ${lead.name} (${lead.channel || lead.contact}, ${lead.followers}).
Notes: ${lead.notes || 'Creator/Community'}
Include ${product.url || ''} naturally. Return plain text only.`;

        const pitch = await callGeminiServer({ systemInstruction, prompt, jsonMode: false });
        const forbiddenFound = checkForbiddenWords(pitch, product.do_not_say);

        const nextFollowup = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
        await supabase
          .from('leads_crm')
          .update({
            last_pitch: pitch,
            last_contacted_at: new Date().toISOString(),
            next_followup_at: nextFollowup,
          })
          .eq('id', lead.id);

        let telegram = { sent: false };
        if (modes.crm_outreach === 'APPROVAL') {
          telegram = await sendTelegramApproval({
            title: `Outreach Pitch • ${lead.name} (${product.name})`,
            preview: `${pitch}\n\nGuardrail issues: ${forbiddenFound.length}`,
            entityType: 'lead',
            entityId: lead.id,
          });
        }

        outreachActions.push({ leadId: lead.id, telegramSent: telegram.sent });
      }
    }

    await supabase.from('agent_logs').insert({
      agent_name: 'HourlyEngine',
      action: 'outreach_and_schedule_check',
      status: 'success',
      details: { mode: modes.crm_outreach, draftedCount: outreachActions.length },
    });

    return res.status(200).json({
      ok: true,
      mode: modes.crm_outreach,
      draftedCount: outreachActions.length,
      outreachActions,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
