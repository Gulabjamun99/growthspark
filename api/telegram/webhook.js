import { getSupabaseServer } from '../_lib/engine.js';

async function answerTelegram(token, callbackQueryId, text) {
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text }),
  });
}

async function updateTelegramMessage(token, chatId, messageId, statusText) {
  await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      reply_markup: {
        inline_keyboard: [[{ text: statusText, callback_data: 'done' }]],
      },
    }),
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).json({ ok: true, message: 'Telegram webhook endpoint ready' });
  }

  try {
    const update = req.body || {};
    const cb = update.callback_query;
    if (!cb || !cb.data) {
      return res.status(200).json({ ok: true, ignored: true });
    }

    // Security lock: only allow callbacks from the configured owner TELEGRAM_CHAT_ID
    const allowedChatId = process.env.TELEGRAM_CHAT_ID;
    const senderId = cb.from?.id || cb.message?.chat?.id;
    if (allowedChatId && String(senderId) !== String(allowedChatId)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized Telegram user' });
    }

    const [decision, entityType, entityId] = String(cb.data).split(':');
    if (!['approve', 'reject'].includes(decision) || !entityType || !entityId) {
      return res.status(200).json({ ok: true, ignored: true });
    }

    const supabase = getSupabaseServer();
    const isApproved = decision === 'approve';

    if (entityType === 'content') {
      const nextStatus = isApproved ? 'Approved' : 'Draft';
      await supabase.from('content_calendar').update({ status: nextStatus }).eq('id', entityId);
      await supabase.from('agent_logs').insert({
        agent_name: 'TelegramWebhook',
        action: `content_${decision}`,
        status: 'success',
        details: { entityId, nextStatus },
      });
    } else if (entityType === 'lead') {
      const nextStatus = isApproved ? 'Warm' : 'Cold';
      await supabase.from('leads_crm').update({ status: nextStatus }).eq('id', entityId);
      await supabase.from('agent_logs').insert({
        agent_name: 'TelegramWebhook',
        action: `lead_${decision}`,
        status: 'success',
        details: { entityId, nextStatus },
      });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      const label = isApproved ? '✅ Approved in Growth Hub' : '❌ Rejected (Moved to Draft)';
      await answerTelegram(token, cb.id, label);
      if (cb.message?.chat?.id && cb.message?.message_id) {
        await updateTelegramMessage(token, cb.message.chat.id, cb.message.message_id, label);
      }
    }

    return res.status(200).json({ ok: true, decision, entityType, entityId });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
