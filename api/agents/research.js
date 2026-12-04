import {
  buildBiblePromptFromRow,
  callGeminiServer,
  getSupabaseServer,
  verifyCronAuth,
} from '../_lib/engine.js';

async function fetchRedditPosts(subreddit) {
  if (!subreddit) return [];
  try {
    const clean = subreddit.replace(/^r\//i, '').trim();
    const res = await fetch(`https://www.reddit.com/r/${encodeURIComponent(clean)}/hot.json?limit=8`, {
      headers: { 'User-Agent': 'UniversalAIGrowthHub/1.0' },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.data?.children || []).map(
      (c) => `${c.data?.title || ''} — ${(c.data?.selftext || '').slice(0, 180)}`
    );
  } catch {
    return [];
  }
}

async function fetchRssTitles(rssUrl) {
  if (!rssUrl) return [];
  try {
    const res = await fetch(rssUrl);
    if (!res.ok) return [];
    const xml = await res.text();
    const matches = [...xml.matchAll(/<title[^>]*>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/gi)];
    return matches.slice(1, 9).map((m) => m[1]?.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  if (!verifyCronAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized: invalid CRON_SECRET' });
  }

  try {
    const supabase = getSupabaseServer();
    const body = req.body || {};
    const { productId, subreddit, rssUrl, reviewsText } = body;

    let query = supabase.from('products').select('*').eq('is_online', true);
    if (productId) {
      query = supabase.from('products').select('*').eq('id', productId);
    }
    const { data: products, error: prodErr } = await query;
    if (prodErr) throw new Error(prodErr.message);

    const [redditSignals, rssSignals] = await Promise.all([
      fetchRedditPosts(subreddit || process.env.RESEARCH_SUBREDDIT || ''),
      fetchRssTitles(rssUrl || process.env.RESEARCH_RSS_URL || ''),
    ]);

    const results = [];

    for (const product of products || []) {
      const systemInstruction = buildBiblePromptFromRow(product);

      // Fetch recent analytics for closed-loop winning_patterns analysis
      const { data: analyticsRows } = await supabase
        .from('analytics_logs')
        .select('*')
        .eq('product_id', product.id)
        .order('created_at', { ascending: false })
        .limit(6);

      const analyticsText = (analyticsRows || [])
        .map(
          (a) =>
            `${a.date}: Installs=${a.installs}, Uninstalls=${a.uninstalls}, Active=${a.active_users}, Rev=${a.revenue}, Hook=${a.top_performing_hook || 'N/A'}`
        )
        .join('\n');

      const externalSignals = [
        redditSignals.length ? `Reddit Signals:\n${redditSignals.join('\n')}` : '',
        rssSignals.length ? `RSS Trends:\n${rssSignals.join('\n')}` : '',
        reviewsText ? `User Reviews/Complaints:\n${reviewsText}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const prompt = `Act as a Market & Taste Research Analyst + Senior Product Manager for "${product.name}".
Analyze the market signals, competitor context (${(product.competitors || []).join(', ')}), and weekly analytics below.

${externalSignals || 'No external feed provided — infer from target audience & competitor landscape.'}

Recent Analytics:
${analyticsText || 'Early launch stage — no analytics logged yet.'}

Return ONLY valid JSON:
{
  "marketTrends": ["trend 1", "trend 2"],
  "topNewPainPoints": ["pain point 1", "pain point 2", "pain point 3"],
  "winningPatterns": "1-2 concise sentences summarizing what content/hook/channel patterns drive best results so Content Factory doubles down on them",
  "roadmapItems": [
    {
      "pain_point": "Specific user complaint or competitor gap",
      "suggested_fix": "Concrete product improvement or feature to build",
      "impact_score": 85,
      "effort_score": 35,
      "priority_score": 90
    },
    {
      "pain_point": "Second user complaint or competitor gap",
      "suggested_fix": "Concrete product improvement",
      "impact_score": 75,
      "effort_score": 50,
      "priority_score": 72
    }
  ]
}`;

      const ai = await callGeminiServer({ systemInstruction, prompt, jsonMode: true });

      if (ai?.winningPatterns) {
        await supabase
          .from('products')
          .update({ winning_patterns: ai.winningPatterns, updated_at: new Date().toISOString() })
          .eq('id', product.id);
      }

      const roadmapRows = (ai?.roadmapItems || []).map((item, idx) => ({
        id: `rm-${product.id}-${Date.now()}-${idx}`,
        product_id: product.id,
        pain_point: item.pain_point || 'User pain point',
        frequency_count: 1,
        suggested_fix: item.suggested_fix || '',
        impact_score: Number(item.impact_score) || 75,
        effort_score: Number(item.effort_score) || 40,
        priority_score: Number(item.priority_score) || 75,
        source: 'market_research_agent',
        status: 'Open',
      }));

      if (roadmapRows.length > 0) {
        await supabase.from('product_roadmap').upsert(roadmapRows, { onConflict: 'id' });
      }

      await supabase.from('agent_logs').insert({
        product_id: product.id,
        agent_name: 'ResearchAgent',
        action: 'weekly_market_and_roadmap_sync',
        status: 'success',
        details: {
          roadmapAdded: roadmapRows.length,
          winningPatterns: ai?.winningPatterns || '',
        },
      });

      results.push({
        productId: product.id,
        marketTrends: ai?.marketTrends || [],
        topNewPainPoints: ai?.topNewPainPoints || [],
        winningPatterns: ai?.winningPatterns || '',
        roadmapAdded: roadmapRows.length,
      });
    }

    return res.status(200).json({ ok: true, results });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
