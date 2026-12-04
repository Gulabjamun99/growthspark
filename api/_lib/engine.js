import { createClient } from '@supabase/supabase-js';

export function verifyCronAuth(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // Allow if CRON_SECRET not configured yet
  const authHeader = req.headers.authorization || '';
  const cronHeader = req.headers['x-cron-secret'] || '';
  return authHeader === `Bearer ${secret}` || cronHeader === secret;
}

export function getSupabaseServer() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY/ANON_KEY env vars.');
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

export function buildBiblePromptFromRow(product) {
  const features = Array.isArray(product.core_features) ? product.core_features : [];
  const competitors = Array.isArray(product.competitors) ? product.competitors.filter(Boolean) : [];
  const doNotSay = Array.isArray(product.do_not_say) ? product.do_not_say.filter(Boolean) : [];

  return `You are an elite Growth Product Strategist acting on behalf of "${product.name}".
=== PRODUCT BIBLE (SINGLE SOURCE OF TRUTH) ===
- Product Name: ${product.name}
- Type: ${product.type || 'Android App'}
- Official URL: ${product.url || 'N/A'}
- Target Audience: ${product.target_audience || 'N/A'}
- Verified Core Features:
${features.map((f, i) => `${i + 1}. ${f}`).join('\n') || 'None'}
- Pricing: ${product.pricing_model || 'N/A'}
- Competitors: ${competitors.join(', ') || 'None'}

=== STRICT GUARDRAILS ("DO NOT SAY" LIST) ===
NEVER use, imply, or promise any of the following:
${doNotSay.map((w) => `- "${w}"`).join('\n') || '- Never fabricate claims.'}${
    product.winning_patterns
      ? `\n\n=== PROVEN WINNING PATTERNS (DOUBLE DOWN ON THESE) ===\n${product.winning_patterns}`
      : ''
  }`;
}

export function appendUtmParams(rawUrl, { source = 'autopilot', campaign = 'daily' } = {}) {
  const url = (rawUrl || '').trim();
  if (!url || !/^https?:\/\//i.test(url)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}utm_source=${encodeURIComponent(source)}&utm_campaign=${encodeURIComponent(
    campaign
  )}`;
}

export function checkForbiddenWords(text, doNotSayList = []) {
  const lower = (text || '').toLowerCase();
  return (doNotSayList || []).filter(Boolean).filter((w) => lower.includes(w.toLowerCase()));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function callGeminiServer({ systemInstruction, prompt, jsonMode = false }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY environment variable.');
  }

  const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!jsonMode) return text.trim();
        try {
          return JSON.parse(text);
        } catch {
          let cleaned = text.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
          const first = cleaned.indexOf('{');
          const last = cleaned.lastIndexOf('}');
          if (first !== -1 && last > first) cleaned = cleaned.slice(first, last + 1);
          cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');
          return JSON.parse(cleaned);
        }
      }

      if (res.status !== 503 && res.status !== 429) {
        const errText = await res.text();
        throw new Error(`Gemini ${model} error (${res.status}): ${errText}`);
      }
      await sleep(1200 * (attempt + 1));
    }
  }

  throw new Error('Both gemini-2.5-flash and gemini-2.5-flash-lite are temporarily unavailable.');
}

export async function getAgentModesMap(supabase) {
  const defaults = {
    daily_content: 'APPROVAL',
    crm_outreach: 'APPROVAL',
    aso_spy: 'APPROVAL',
    ceo_brief: 'FULL_AUTO',
  };
  try {
    const { data } = await supabase.from('agent_settings').select('agent_key, mode');
    (data || []).forEach((row) => {
      defaults[row.agent_key] = row.mode;
    });
  } catch {
    // use defaults
  }
  return defaults;
}

export async function sendTelegramApproval({ title, preview, entityType, entityId }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return { sent: false, reason: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID' };
  }

  const safePreview = String(preview || '').slice(0, 3200);
  const text = `🤖 *${title}*\n\n${safePreview}`;

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '✅ Approve', callback_data: `approve:${entityType}:${entityId}` },
            { text: '❌ Reject', callback_data: `reject:${entityType}:${entityId}` },
          ],
        ],
      },
    }),
  });

  return { sent: res.ok, status: res.status };
}
