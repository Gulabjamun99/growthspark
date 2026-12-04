import { DEFAULT_MODEL, loadGeminiSettings } from '../utils/storage';

export class GeminiError extends Error {
  constructor(message, code = 'API_ERROR') {
    super(message);
    this.name = 'GeminiError';
    this.code = code;
  }
}

export function buildProductBibleSystemPrompt(product) {
  const features = (product.coreFeatures || []).map((f, i) => `${i + 1}. ${f}`).join('\n');
  const competitors = (product.competitors || []).filter(Boolean).join(', ') || 'None specified';
  const doNotSay = (product.doNotSay || []).filter(Boolean);

  return `You are an elite Growth Product Strategist and Copywriter acting on behalf of "${product.name}".

=== PRODUCT BIBLE (SINGLE SOURCE OF TRUTH) ===
- Product Name: ${product.name}
- Product Type: ${product.type || 'Digital Product'}
- Official URL / Play Store Link: ${product.url || 'N/A'}
- Target Audience: ${product.targetAudience || 'N/A'}
- Core Features (ONLY reference these; DO NOT invent or hallucinate unverified features):
${features || 'No features listed.'}
- Pricing & Monetization Model: ${product.pricingModel || 'N/A'}
- Top Competitors: ${competitors}

=== STRICT GUARDRAILS ("DO NOT SAY" LIST) ===
You are STRICTLY FORBIDDEN from using, implying, or promising any of the following words, phrases, or claims:
${doNotSay.length > 0 ? doNotSay.map((w) => `- "${w}"`).join('\n') : '- No forbidden terms listed, but never fabricate fake stats, guarantees, or unverified claims.'}${
    product.winningPatterns
      ? `\n\n=== PROVEN WINNING PATTERNS (DOUBLE DOWN ON THESE) ===\n${product.winningPatterns}`
      : ''
  }

Always stay truthful to the Product Bible above.`;
}

export function appendUtmParams(rawUrl, { source = 'content_factory', campaign = 'growth' } = {}) {
  const url = (rawUrl || '').trim();
  if (!url || !/^https?:\/\//i.test(url)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}utm_source=${encodeURIComponent(source)}&utm_campaign=${encodeURIComponent(
    campaign
  )}`;
}

export function runDeterministicQaCheck(text, product) {
  const lower = (text || '').toLowerCase();
  const url = (product.url || '').trim();
  const hasLink = url ? lower.includes(url.toLowerCase()) || /https?:\/\/\S+/i.test(text) : true;

  const forbiddenList = (product.doNotSay || []).filter(Boolean);
  const forbiddenFound = forbiddenList.filter((term) => lower.includes(term.toLowerCase()));

  return {
    hasLink,
    forbiddenFound,
  };
}

const FALLBACK_MODELS = {
  'gemini-2.5-flash': 'gemini-2.5-flash-lite',
  'gemini-2.5-pro': 'gemini-2.5-flash',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchGeminiWithRetry({ endpoint, body, maxRetries = 2 }) {
  let lastResponse = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (response.ok || (response.status !== 503 && response.status !== 500 && response.status !== 502)) {
        return response;
      }
      lastResponse = response;
    } catch {
      if (attempt === maxRetries) {
        throw new GeminiError(
          'Network error while reaching Gemini API. Check your internet connection and try again.',
          'NETWORK'
        );
      }
    }
    if (attempt < maxRetries) {
      await sleep(1200 * (attempt + 1));
    }
  }
  return lastResponse;
}

async function callGemini({ systemInstruction, prompt, jsonMode = false }) {
  const { apiKey, model } = loadGeminiSettings();
  const trimmedKey = (apiKey || '').trim();
  const activeModel = model || DEFAULT_MODEL;

  if (!trimmedKey) {
    throw new GeminiError(
      'Gemini API key is missing. Click "API Key" in the top bar to add your free Google AI Studio key.',
      'MISSING_KEY'
    );
  }

  const buildEndpoint = (m) =>
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      m
    )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  const body = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  let response = await fetchGeminiWithRetry({
    endpoint: buildEndpoint(activeModel),
    body,
    maxRetries: 2,
  });

  // Automatic fallback to a lighter model if primary model is overloaded (503)
  if (response && response.status === 503 && FALLBACK_MODELS[activeModel]) {
    response = await fetchGeminiWithRetry({
      endpoint: buildEndpoint(FALLBACK_MODELS[activeModel]),
      body,
      maxRetries: 1,
    });
  }

  if (!response.ok) {
    let errDetail = '';
    try {
      const errJson = await response.json();
      errDetail = errJson?.error?.message || '';
    } catch {
      // ignore json parse failure
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new GeminiError(
        `Invalid or unauthorized Gemini API key (${response.status}). ${errDetail || 'Please verify your key in API Settings.'}`,
        'INVALID_KEY'
      );
    }
    if (response.status === 429) {
      throw new GeminiError(
        'Gemini API rate limit reached (429). Free tier requests are throttled — wait a few seconds and try again.',
        'RATE_LIMIT'
      );
    }
    if (response.status === 503) {
      throw new GeminiError(
        'Gemini servers are temporarily overloaded (503). Please wait 5–10 seconds and try again, or switch to gemini-2.5-flash-lite in API Settings.',
        'OVERLOADED'
      );
    }
    throw new GeminiError(
      `Gemini API error (${response.status}): ${errDetail || 'Unexpected error.'}`,
      'API_ERROR'
    );
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new GeminiError('Gemini returned an empty response. Try adjusting your input.', 'API_ERROR');
  }

  if (jsonMode) {
    return parseGeminiJson(text);
  }

  return text.trim();
}

function parseGeminiJson(rawText) {
  try {
    return JSON.parse(rawText);
  } catch {
    let cleaned = String(rawText || '')
      .replace(/```json\s*/gi, '')
      .replace(/```/g, '')
      .trim();

    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }

    // Remove trailing commas before } or ]
    cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');

    try {
      return JSON.parse(cleaned);
    } catch {
      throw new GeminiError(
        'AI response formatting glitch (invalid JSON). Please click Generate again to retry.',
        'API_ERROR'
      );
    }
  }
}

export async function generateContentFactoryPost({
  product,
  featureOrPainPoint,
  language,
  format,
  trackedUrlOverride = '',
}) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const utmSource = format.toLowerCase().includes('whatsapp')
    ? 'whatsapp'
    : format.toLowerCase().includes('telegram')
    ? 'telegram'
    : 'reel_short';
  const trackedUrl =
    trackedUrlOverride ||
    appendUtmParams(product.url, {
      source: utmSource,
      campaign: new Date().toISOString().slice(0, 10),
    });

  const prompt = `Create a high-converting growth asset with these parameters:
- Feature or Pain Point to highlight: ${featureOrPainPoint}
- Language: ${language} (if Hinglish, write natural everyday conversational Hindi+English in Latin script used by Indian Gen-Z/millennials; if Hindi, use natural Devanagari Hindi; if English, keep it crisp and punchy).
- Format: ${format}

Requirements:
1. If format is a 30-sec Reel/Short Script, clearly label [0-3s HOOK], [3-15s BODY], [15-25s PROOF/DEMO], [25-30s CTA].
2. MUST include this exact tracked product URL (${trackedUrl || 'product link'}) in the CTA.
3. Keep tone natural, human, and non-cringey.
4. Respect every rule in the DO NOT SAY list.

Return ONLY a valid JSON object with this exact shape:
{
  "content": "the full generated post or script",
  "toneNatural": true,
  "qaNotes": "1 short sentence explaining why this passes tone and Product Bible rules"
}`;

  const result = await callGemini({ systemInstruction, prompt, jsonMode: true });
  const content = result.content || '';
  const det = runDeterministicQaCheck(content, product);
  const toneNatural = result.toneNatural !== false;
  const passed = det.hasLink && det.forbiddenFound.length === 0 && toneNatural;

  return {
    content,
    qa: {
      hasLink: det.hasLink,
      forbiddenFound: det.forbiddenFound,
      toneNatural,
      passed,
      notes: result.qaNotes || (passed ? 'All QA checks passed.' : 'Review flagged QA items.'),
    },
  };
}

export async function generateAsoOptimization({ product }) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const prompt = `Act as an ASO (App Store Optimization) & SEO Specialist. Based strictly on the Product Bible, generate an optimized store listing & keyword pack.

Return ONLY a valid JSON object with this exact shape:
{
  "playStoreTitle": "Optimized title under 30 characters",
  "shortDescription": "Compelling short description under 80 characters",
  "seoMetaDescription": "Web/SEO meta description under 155 characters",
  "highIntentKeywords": ["keyword 1", "keyword 2", "keyword 3", "keyword 4", "keyword 5", "keyword 6", "keyword 7", "keyword 8"],
  "listingBullets": ["benefit bullet 1", "benefit bullet 2", "benefit bullet 3", "benefit bullet 4"]
}`;

  return callGemini({ systemInstruction, prompt, jsonMode: true });
}

export async function analyzeCompetitorReviews({ product, reviewsText }) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const prompt = `Analyze the following 1-star and 2-star competitor reviews pasted by the user. Extract the top user frustrations, then turn them into 3 high-converting ad hooks (that position ${product.name} truthfully without breaking the DO NOT SAY list) and 2 actionable feature ideas.

Competitor Reviews:
"""
${reviewsText}
"""

Return ONLY a valid JSON object with this exact shape:
{
  "topFrustrations": ["frustration 1", "frustration 2", "frustration 3", "frustration 4"],
  "adHooks": [
    { "title": "Hook Angle 1", "hook": "Exact 1-2 sentence ad hook", "angle": "Why it works" },
    { "title": "Hook Angle 2", "hook": "Exact 1-2 sentence ad hook", "angle": "Why it works" },
    { "title": "Hook Angle 3", "hook": "Exact 1-2 sentence ad hook", "angle": "Why it works" }
  ],
  "featureIdeas": [
    { "title": "Feature Idea 1", "description": "What to build and how it beats competitors", "impact": "High / Medium" },
    { "title": "Feature Idea 2", "description": "What to build and how it beats competitors", "impact": "High / Medium" }
  ]
}`;

  return callGemini({ systemInstruction, prompt, jsonMode: true });
}

export async function generateLeadPitch({ product, lead }) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const prompt = `Write a short, personalized, non-spammy outreach DM or email for this lead/creator.

Lead Details:
- Name: ${lead.name}
- Platform / Handle: ${lead.platform}
- Audience / Type: ${lead.followers}
- Current Status: ${lead.status}
- Context / Notes: ${lead.notes || 'None provided'}

Rules:
- Keep it under 120 words.
- Sound like a real founder/builder, zero corporate fluff or pushy sales jargon.
- Reference their platform/context naturally.
- Include the product link (${product.url || ''}) naturally if appropriate, and end with a low-friction question.
- Strictly obey the DO NOT SAY list.

Return plain text only (no markdown code fences).`;

  const pitch = await callGemini({ systemInstruction, prompt, jsonMode: false });
  const det = runDeterministicQaCheck(pitch, product);
  return {
    pitch,
    forbiddenFound: det.forbiddenFound,
  };
}

export async function generateCeoBrief({ product, weeklyMetrics, reachFunnel = null }) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const metricsSummary = weeklyMetrics
    .map(
      (m) =>
        `${m.week}: Installs=${m.installs}, Uninstalls=${m.uninstalls}, Net=${
          m.installs - m.uninstalls
        }, ActiveUsers=${m.activeUsers}, Revenue=$${m.revenue}`
    )
    .join('\n');

  const funnelBlock = reachFunnel
    ? `\n4-Stage Reach Funnel:
- Views: ${reachFunnel.views}
- Link Clicks: ${reachFunnel.clicks} (CTR: ${reachFunnel.ctr}%)
- Installs: ${reachFunnel.installs} (Install Rate: ${reachFunnel.installRate}%)
- Retained Users: ${reachFunnel.retained} (Uninstall Rate: ${reachFunnel.uninstallRate}%)
- Top-Clicked Hook: ${reachFunnel.topHook || 'None yet'}
- Automated Funnel Bottlenecks Detected: ${reachFunnel.diagnoses.join(' | ') || 'Healthy'}`
    : '';

  const prompt = `Act as a Chief Growth Officer delivering a concise CEO Daily Brief for "${product.name}".
Analyze the weekly metrics and 4-Stage Reach Funnel below. Identify trends, churn/drop-offs, and the #1 highest-leverage action for today.

Weekly Metrics:
${metricsSummary}${funnelBlock}

Return ONLY a valid JSON object with this exact shape:
{
  "executiveSummary": "2-sentence snapshot of overall trajectory",
  "winningPatterns": "1-2 concise sentences summarizing which hooks, formats, or channels are driving the strongest growth so AI agents can double down on them",
  "whatsWorking": ["specific insight 1 backed by the numbers", "specific insight 2 backed by the numbers"],
  "whereUsersDropOff": ["specific drop-off or churn observation backed by numbers", "secondary bottleneck"],
  "topPriorityToday": {
    "title": "Short imperative action title",
    "rationale": "Why this single action has the highest ROI today",
    "steps": ["step 1", "step 2", "step 3"]
  }
}`;

  return callGemini({ systemInstruction, prompt, jsonMode: true });
}

export async function generateDailyAutopilotPack({
  product,
  language = 'Hinglish',
  dateStr,
  trackedUrlOverride = '',
}) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const trackedUrl =
    trackedUrlOverride ||
    appendUtmParams(product.url, {
      source: 'daily_autopilot',
      campaign: dateStr,
    });

  const dailyStyles = [
    'Relatable Slice-of-Life Story / Everyday Chaos (funny & human)',
    'Before vs After Split Comparison (messy old habit vs calm new way)',
    'POV / Day-in-the-Life Micro-Vlog (10-second morning routine)',
    '3 Common Mistakes People Make Every Month (curiosity hook)',
    'Honest Myth-Buster / Friendly Advice (zero salesy tone)',
    'Trending Fast-Cut Problem-Solution Reel (high retention)',
  ];
  const dayIndex = new Date(dateStr).getDate() % dailyStyles.length;
  const todaysCreativeStyle = dailyStyles[dayIndex];

  const prompt = `Act as a Creative Growth Director & Consumer Psychologist running the daily growth engine for "${product.name}" on ${dateStr}.
Today's Creative Style & Format: "${todaysCreativeStyle}".
Do NOT repeat generic corporate templates. Write like a real human talking to a friend about normal day-to-day life problems!

Language for scripts, captions & pamphlet copy: ${language}
(Keep "googleVeoPrompt" in crisp English visual directions.)

Requirements:
1. Study today's market mood and pick 2 DIFFERENT everyday real-life moments/pain points relevant to ${(product.competitors || []).filter(Boolean).join(', ') || 'old habits'} and ${product.targetAudience || 'target users'}.
2. Make Video 1 & Video 2 feel like authentic, trending Reels/Shorts (natural pauses, relatable emotions, everyday examples — zero robotic marketing words).
3. Make the 2 Pamphlets feel warm, human, and attractive for normal people (relatable everyday headline, simple human benefits, natural CTA). Pick a recommendedTheme from ["indigo", "emerald", "saffron", "clean", "coral", "cream"] and layoutStyle from ["phone_showcase", "before_after", "story_poster"].
4. Include this exact UTM-tracked product link (${trackedUrl || product.url || ''}) in the YouTube pinned comments and WhatsApp/Telegram post.
5. Strictly obey the DO NOT SAY list and never invent unverified features.

Return ONLY a valid JSON object with this exact shape:
{
  "dailyTheme": "Catchy human theme for today",
  "creativeStyle": "${todaysCreativeStyle}",
  "competitorResearch": {
    "painPoint": "Real everyday frustration users face today",
    "whyItConverts": "1-2 sentence consumer insight explaining why this resonates today"
  },
  "videoPacks": [
    {
      "label": "Video 1 • ${todaysCreativeStyle}",
      "painPoint": "Specific everyday moment in Video 1",
      "hook3Sec": "Natural, scroll-stopping 3-second opening line",
      "fullScript": "Complete natural spoken script in ${language}",
      "googleVeoPrompt": "Detailed 9:16 vertical cinematic video prompt for Google Veo / Flow (warm natural lighting, real Indian home/daily life setting, smartphone in hand, authentic human emotion)",
      "storyboard": [
        { "time": "0-3s", "visual": "Relatable real-life visual", "textOverlay": "Short punchy text", "voiceover": "Spoken line" },
        { "time": "3-12s", "visual": "App screen recording / real moment", "textOverlay": "Key benefit text", "voiceover": "Spoken line" },
        { "time": "12-22s", "visual": "Feature demo shot", "textOverlay": "Proof/relief text", "voiceover": "Spoken line" },
        { "time": "22-30s", "visual": "End CTA screen with Google Play badge", "textOverlay": "Try Free on Google Play", "voiceover": "Friendly CTA line" }
      ],
      "instagramCaption": "Conversational caption + 8-10 trending hashtags",
      "youtubeTitle": "Curiosity-driven Shorts title under 70 chars",
      "youtubePinnedComment": "Friendly pinned comment with ${trackedUrl || product.url || 'product link'}"
    },
    {
      "label": "Video 2 • Alternative Trending Angle",
      "painPoint": "Different everyday moment in Video 2",
      "hook3Sec": "Natural, scroll-stopping 3-second opening line",
      "fullScript": "Complete natural spoken script in ${language}",
      "googleVeoPrompt": "Detailed 9:16 vertical cinematic video prompt for Google Veo / Flow",
      "storyboard": [
        { "time": "0-3s", "visual": "Relatable real-life visual", "textOverlay": "Short punchy text", "voiceover": "Spoken line" },
        { "time": "3-12s", "visual": "App screen recording / real moment", "textOverlay": "Key benefit text", "voiceover": "Spoken line" },
        { "time": "12-22s", "visual": "Feature demo shot", "textOverlay": "Proof/relief text", "voiceover": "Spoken line" },
        { "time": "22-30s", "visual": "End CTA screen with Google Play badge", "textOverlay": "Try Free on Google Play", "voiceover": "Friendly CTA line" }
      ],
      "instagramCaption": "Conversational caption + 8-10 trending hashtags",
      "youtubeTitle": "Curiosity-driven Shorts title under 70 chars",
      "youtubePinnedComment": "Friendly pinned comment with ${trackedUrl || product.url || 'product link'}"
    }
  ],
  "pamphlets": [
    {
      "badge": "REAL LIFE PROBLEM #1",
      "recommendedTheme": "coral",
      "layoutStyle": "phone_showcase",
      "beforeText": "Purana headache (e.g., Dairy & WhatsApp mein khoya hisaab)",
      "afterText": "Naya sukoon (e.g., 10 sec mein sab clear & synced)",
      "headline": "Short relatable 5-7 word human headline",
      "subheadline": "1 warm everyday sentence showing how ${product.name} makes life easier",
      "bullets": ["Simple human benefit 1", "Simple human benefit 2", "Simple human benefit 3"],
      "cta": "Download Free on Google Play"
    },
    {
      "badge": "REAL LIFE PROBLEM #2",
      "recommendedTheme": "cream",
      "layoutStyle": "before_after",
      "beforeText": "Purana headache",
      "afterText": "Naya sukoon",
      "headline": "Short relatable 5-7 word human headline",
      "subheadline": "1 warm everyday sentence showing how ${product.name} makes life easier",
      "bullets": ["Simple human benefit 1", "Simple human benefit 2", "Simple human benefit 3"],
      "cta": "Download Free on Google Play"
    }
  ],
  "whatsappMessage": "Warm, friendly, non-spammy WhatsApp/Telegram message with ${trackedUrl || product.url || 'product link'}"
}`;

  const result = await callGemini({ systemInstruction, prompt, jsonMode: true });
  const scriptsText = (result?.videoPacks || []).map((v) => v.fullScript || '').join('\n');
  const combinedText = `${scriptsText}\n${result?.whatsappMessage || ''}\n${
    (result?.pamphlets || []).map((p) => p.headline || '').join('\n')
  }`;
  const det = runDeterministicQaCheck(combinedText, product);

  return {
    ...result,
    dateStr,
    language,
    qa: {
      hasLink: det.hasLink,
      forbiddenFound: det.forbiddenFound,
      passed: det.hasLink && det.forbiddenFound.length === 0,
    },
  };
}

export async function generateGmbOfferPack({ product, offerTopic, language = 'Hinglish' }) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  const prompt = `Create a Weekly Google Business Profile (Google Maps) Offer Post AND a Festival/Local WhatsApp Broadcast message for "${product.name}".

Offer / Occasion Focus: ${offerTopic || 'Weekly Special Offer'}
Language: ${language}

Rules:
- Respect the Product Bible & DO NOT SAY guardrails strictly.
- Keep GMB post concise (under 150 words) with clear Offer Title, Details, and CTA.
- Include ${product.url || ''} in the WhatsApp Broadcast.

Return ONLY valid JSON:
{
  "gmbOfferTitle": "Short catchy Google Maps offer title (max 58 chars)",
  "gmbPostBody": "Compelling Google Business Profile post text with local CTA",
  "gmbCtaType": "Get Offer / Learn More / Download",
  "festivalWhatsappBroadcast": "Warm, forwardable WhatsApp broadcast message with ${product.url || 'link'}"
}`;

  const result = await callGemini({ systemInstruction, prompt, jsonMode: true });
  const det = runDeterministicQaCheck(
    `${result?.gmbPostBody || ''}\n${result?.festivalWhatsappBroadcast || ''}`,
    product
  );
  return {
    ...result,
    forbiddenFound: det.forbiddenFound,
  };
}

export async function runMarketAndRoadmapResearch({
  product,
  subreddit = '',
  reviewsText = '',
  metrics = [],
}) {
  const systemInstruction = buildProductBibleSystemPrompt(product);
  let redditSnippets = [];
  if (subreddit.trim()) {
    try {
      const clean = subreddit.replace(/^r\//i, '').trim();
      const res = await fetch(`https://www.reddit.com/r/${encodeURIComponent(clean)}/hot.json?limit=6`);
      if (res.ok) {
        const json = await res.json();
        redditSnippets = (json?.data?.children || []).map(
          (c) => `${c.data?.title || ''} — ${(c.data?.selftext || '').slice(0, 140)}`
        );
      }
    } catch {
      // ignore CORS/network issues on Reddit in browser
    }
  }

  const metricsSummary = (metrics || [])
    .slice(-4)
    .map((m) => `${m.week}: Installs=${m.installs}, Uninstalls=${m.uninstalls}, Active=${m.activeUsers}, Rev=$${m.revenue}`)
    .join('\n');

  const prompt = `Act as a Market & Taste Research Analyst + Senior Product Manager for "${product.name}".
Analyze the market signals, user feedback/complaints, and competitor landscape (${(product.competitors || []).join(', ')}).

${redditSnippets.length ? `Reddit Trends (r/${subreddit}):\n${redditSnippets.join('\n')}` : ''}
${reviewsText ? `User Feedback / Competitor Complaints:\n${reviewsText}` : ''}
${metricsSummary ? `Recent Analytics:\n${metricsSummary}` : ''}

Return ONLY valid JSON:
{
  "marketTrends": ["trend 1", "trend 2"],
  "topNewPainPoints": ["new pain point 1", "new pain point 2", "new pain point 3"],
  "winningPatterns": "1-2 sentence rule summarizing what content/product patterns win right now",
  "roadmapItems": [
    {
      "painPoint": "Specific complaint or competitor gap",
      "suggestedFix": "Concrete feature or UX improvement to build",
      "impactScore": 90,
      "effortScore": 35,
      "priorityScore": 92
    },
    {
      "painPoint": "Second complaint or competitor gap",
      "suggestedFix": "Concrete feature or UX improvement",
      "impactScore": 78,
      "effortScore": 50,
      "priorityScore": 74
    },
    {
      "painPoint": "Third complaint or competitor gap",
      "suggestedFix": "Concrete feature or UX improvement",
      "impactScore": 65,
      "effortScore": 25,
      "priorityScore": 70
    }
  ]
}`;

  return callGemini({ systemInstruction, prompt, jsonMode: true });
}
