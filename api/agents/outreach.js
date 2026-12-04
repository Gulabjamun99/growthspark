import {
  buildBiblePromptFromRow,
  callGeminiServer,
  checkForbiddenWords,
  getAgentModesMap,
  getSupabaseServer,
  sendTelegramApproval,
  verifyCronAuth,
} from '../_lib/engine.js';

const MAX_DAILY_COLD_EMAILS = 25;

async function sendEmailViaProvider({ to, subject, text }) {
  const resendKey = process.env.RESEND_API_KEY;
  const brevoKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.OUTREACH_FROM_EMAIL || 'onboarding@resend.dev';
  const fromName = process.env.OUTREACH_FROM_NAME || 'Growth Hub';

  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        subject,
        text,
      }),
    });
    return { sent: res.ok, provider: 'Resend', status: res.status };
  }

  if (brevoKey) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    });
    return { sent: res.ok, provider: 'Brevo', status: res.status };
  }

  return { sent: false, reason: 'Missing RESEND_API_KEY or BREVO_API_KEY' };
}

async function sendWhatsAppCloud({ phone, text }) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  const cleanPhone = String(phone || '').replace(/[^\d]/g, '');
  if (!token || !phoneId || cleanPhone.length < 8) {
    return {
      sent: false,
      waLink: cleanPhone.length >= 8 ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}` : '',
    };
  }

  const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: cleanPhone,
      type: 'text',
      text: { body: text },
    }),
  });
  return { sent: res.ok, provider: 'WhatsAppCloud', status: res.status };
}

function getNextRetentionStep(stage) {
  if (!stage || stage === 'day_1_welcome') {
    return {
      currentStage: 'day_1_welcome',
      nextStage: 'day_3_tip',
      daysUntilNext: 2,
      goal: 'Day 1 Welcome: Warmly welcome them, share quick-start tip, zero pushiness.',
    };
  }
  if (stage === 'day_3_tip') {
    return {
      currentStage: 'day_3_tip',
      nextStage: 'day_7_review',
      daysUntilNext: 4,
      goal: 'Day 3 Value Tip: Share 1 practical workflow tip from Product Bible core features.',
    };
  }
  return {
    currentStage: 'day_7_review',
    nextStage: 'completed',
    daysUntilNext: null,
    goal: 'Day 7 Feedback/Review: Ask politely how their experience has been & invite honest feedback/review.',
  };
}

export default async function handler(req, res) {
  if (!verifyCronAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid CRON_SECRET' });
  }

  try {
    const supabase = getSupabaseServer();
    const modes = await getAgentModesMap(supabase);

    if (modes.crm_outreach === 'OFF') {
      return res.status(200).json({ ok: true, mode: 'OFF', processed: [] });
    }

    // Anti-spam check: count cold emails sent today
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const { count: sentTodayCount } = await supabase
      .from('agent_logs')
      .select('id', { count: 'exact', head: true })
      .eq('agent_name', 'OutreachAgent')
      .eq('action', 'send_cold_email')
      .gte('created_at', todayStart.toISOString());

    let remainingColdQuota = Math.max(0, MAX_DAILY_COLD_EMAILS - (sentTodayCount || 0));

    const { data: products } = await supabase.from('products').select('*').eq('is_online', true);
    const productMap = new Map((products || []).map((p) => [p.id, p]));

    const nowIso = new Date().toISOString();
    const { data: dueLeads } = await supabase
      .from('leads_crm')
      .select('*')
      .eq('outreach_paused', false)
      .in('status', ['Cold', 'Warm', 'Converted'])
      .or(`next_followup_at.is.null,next_followup_at.lte.${nowIso}`)
      .limit(remainingColdQuota > 0 ? remainingColdQuota : 10);

    const processed = [];

    for (const lead of dueLeads || []) {
      const product = productMap.get(lead.product_id);
      if (!product) continue;

      const isConverted = lead.status === 'Converted';

      // Auto-pause Cold/Warm leads after 3 follow-ups
      if (!isConverted && (lead.followup_count || 0) >= 3) {
        await supabase
          .from('leads_crm')
          .update({ outreach_paused: true })
          .eq('id', lead.id);
        processed.push({ leadId: lead.id, action: 'auto_paused_after_3_followups' });
        continue;
      }

      if (!isConverted && remainingColdQuota <= 0) {
        continue;
      }

      const systemInstruction = buildBiblePromptFromRow(product);
      const retentionInfo = isConverted ? getNextRetentionStep(lead.retention_stage) : null;

      const prompt = isConverted
        ? `Write a warm retention message (<90 words) for a converted user/partner: ${lead.name}.
Stage: ${retentionInfo.goal}
Include ${product.url || ''} only if helpful. Return ONLY JSON: { "subject": "...", "message": "..." }`
        : `Write a personalized, non-spammy follow-up #${(lead.followup_count || 0) + 1} (<100 words) for ${
            lead.name
          } (${lead.channel || lead.contact}, ${lead.followers}).
Notes: ${lead.notes || 'Creator/Lead'}
Include ${product.url || ''} naturally. Return ONLY JSON: { "subject": "...", "message": "..." }`;

      const ai = await callGeminiServer({ systemInstruction, prompt, jsonMode: true });
      const subject = ai?.subject || `Quick note regarding ${product.name}`;
      const message = ai?.message || '';
      const forbiddenFound = checkForbiddenWords(message, product.do_not_say);

      const isFullAuto =
        modes.crm_outreach === 'FULL_AUTO' &&
        product.safety_mode === 'AUTO_MODE' &&
        forbiddenFound.length === 0;

      const contactStr = (lead.contact || '').trim();
      const isEmail = contactStr.includes('@');
      const isPhone = /^\+?\d[\d\s-]{7,}$/.test(contactStr);

      let delivery = { sent: false, channel: 'queue' };

      if (isFullAuto) {
        if (isEmail) {
          delivery = await sendEmailViaProvider({ to: contactStr, subject, text: message });
          if (delivery.sent && !isConverted) {
            remainingColdQuota -= 1;
            await supabase.from('agent_logs').insert({
              product_id: product.id,
              agent_name: 'OutreachAgent',
              action: 'send_cold_email',
              status: 'success',
              details: { leadId: lead.id, provider: delivery.provider },
            });
          }
        } else if (isPhone) {
          delivery = await sendWhatsAppCloud({ phone: contactStr, text: message });
        }
      } else {
        const waPhone = isPhone ? contactStr.replace(/[^\d]/g, '') : '';
        const waUrl = waPhone ? `\n\n1-Click WhatsApp: https://wa.me/${waPhone}?text=${encodeURIComponent(message)}` : '';
        await sendTelegramApproval({
          title: `${isConverted ? `Retention (${retentionInfo.currentStage})` : `Follow-up #${(lead.followup_count || 0) + 1}`} • ${lead.name}`,
          preview: `Subject: ${subject}\n\n${message}${waUrl}`,
          entityType: 'lead',
          entityId: lead.id,
        });
      }

      // Update lead schedule
      if (isConverted) {
        const isDone = retentionInfo.nextStage === 'completed';
        const nextDate = isDone
          ? null
          : new Date(Date.now() + retentionInfo.daysUntilNext * 86400000).toISOString();
        await supabase
          .from('leads_crm')
          .update({
            last_pitch: message,
            last_contacted_at: nowIso,
            retention_stage: retentionInfo.nextStage,
            next_followup_at: nextDate,
            outreach_paused: isDone,
          })
          .eq('id', lead.id);
      } else {
        const nextCount = (lead.followup_count || 0) + 1;
        const nextDate = new Date(Date.now() + 3 * 86400000).toISOString();
        await supabase
          .from('leads_crm')
          .update({
            last_pitch: message,
            last_contacted_at: nowIso,
            followup_count: nextCount,
            next_followup_at: nextDate,
            outreach_paused: nextCount >= 3,
          })
          .eq('id', lead.id);
      }

      await supabase.from('agent_logs').insert({
        product_id: product.id,
        agent_name: 'OutreachAgent',
        action: isConverted ? 'retention_drip' : 'outreach_followup',
        status: delivery.sent ? 'sent' : 'queued',
        details: { leadId: lead.id, subject, delivery, forbiddenFound },
      });

      processed.push({ leadId: lead.id, isConverted, delivery });
    }

    return res.status(200).json({
      ok: true,
      remainingColdQuota,
      processedCount: processed.length,
      processed,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
