import { createClient } from '@supabase/supabase-js';
import { loadSupabaseSettings } from '../utils/storage';

let cachedClient = null;
let cachedKey = '';

export function getSupabaseClient(overrideSettings = null) {
  const { url, anonKey } = overrideSettings || loadSupabaseSettings();
  const cleanUrl = (url || '').trim();
  const cleanKey = (anonKey || '').trim();
  if (!cleanUrl || !cleanKey) return null;

  const cacheId = `${cleanUrl}::${cleanKey}`;
  if (cachedClient && cachedKey === cacheId) {
    return cachedClient;
  }

  cachedClient = createClient(cleanUrl, cleanKey, {
    auth: { persistSession: false },
  });
  cachedKey = cacheId;
  return cachedClient;
}

export function isSupabaseConfigured() {
  const { url, anonKey } = loadSupabaseSettings();
  return Boolean((url || '').trim() && (anonKey || '').trim());
}

function canSyncOnline() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  return isSupabaseConfigured();
}

function toProductRow(p) {
  return {
    id: p.id,
    name: p.name || 'Untitled Product',
    type: p.type || 'Android App',
    url: p.url || '',
    target_audience: p.targetAudience || '',
    core_features: Array.isArray(p.coreFeatures) ? p.coreFeatures : [],
    pricing_model: p.pricingModel || '',
    competitors: Array.isArray(p.competitors) ? p.competitors.filter(Boolean) : [],
    do_not_say: Array.isArray(p.doNotSay) ? p.doNotSay.filter(Boolean) : [],
    winning_patterns: p.winningPatterns || '',
    safety_mode: p.safetyMode === 'AUTO_MODE' ? 'AUTO_MODE' : 'APPROVAL_MODE',
    is_online: p.isOnline !== false,
    updated_at: new Date().toISOString(),
  };
}

function fromProductRow(r) {
  return {
    id: r.id,
    name: r.name,
    type: r.type || 'Android App',
    url: r.url || '',
    targetAudience: r.target_audience || '',
    coreFeatures: Array.isArray(r.core_features) ? r.core_features : [],
    pricingModel: r.pricing_model || '',
    competitors: Array.isArray(r.competitors) ? r.competitors : [],
    doNotSay: Array.isArray(r.do_not_say) ? r.do_not_say : [],
    winningPatterns: r.winning_patterns || '',
    safetyMode: r.safety_mode || 'APPROVAL_MODE',
    isOnline: r.is_online !== false,
  };
}

function toContentRow(c) {
  const validStatuses = ['Draft', 'Pending_Approval', 'Approved', 'Posted'];
  return {
    id: c.id,
    product_id: c.productId,
    feature: c.feature || '',
    language: c.language || 'Hinglish',
    format: c.format || '',
    platform: c.platform || (c.format?.includes('WhatsApp') ? 'WhatsApp' : c.format?.includes('Telegram') ? 'Telegram' : 'Instagram/YouTube'),
    content: c.content || '',
    qa: c.qa && typeof c.qa === 'object' ? c.qa : {},
    status: validStatuses.includes(c.status) ? c.status : 'Draft',
    scheduled_at: c.scheduledAt || null,
    created_at: c.createdAt || new Date().toISOString(),
  };
}

function fromContentRow(r) {
  return {
    id: r.id,
    productId: r.product_id,
    feature: r.feature || '',
    language: r.language || 'Hinglish',
    format: r.format || '',
    platform: r.platform || '',
    content: r.content || '',
    qa: r.qa || {},
    status: r.status || 'Draft',
    scheduledAt: r.scheduled_at || null,
    createdAt: r.created_at || new Date().toISOString(),
  };
}

function toLeadRow(l) {
  const validStatuses = ['Cold', 'Warm', 'Hot', 'Converted'];
  return {
    id: l.id,
    product_id: l.productId,
    name: l.name || 'Unnamed Lead',
    contact: l.contact || l.platform || '',
    channel: l.channel || l.platform || '',
    followers: l.followers || '',
    status: validStatuses.includes(l.status) ? l.status : 'Cold',
    last_contacted_at: l.lastContactedAt || null,
    next_followup_at: l.nextFollowupAt || null,
    followup_count: Number(l.followupCount) || 0,
    outreach_paused: Boolean(l.outreachPaused),
    retention_stage: l.retentionStage || '',
    notes: l.notes || '',
    last_pitch: l.lastPitch || '',
  };
}

function fromLeadRow(r) {
  return {
    id: r.id,
    productId: r.product_id,
    name: r.name,
    platform: r.channel || r.contact || '',
    contact: r.contact || '',
    channel: r.channel || '',
    followers: r.followers || '',
    status: r.status || 'Cold',
    lastContactedAt: r.last_contacted_at || null,
    nextFollowupAt: r.next_followup_at || null,
    followupCount: Number(r.followup_count) || 0,
    outreachPaused: Boolean(r.outreach_paused),
    retentionStage: r.retention_stage || '',
    notes: r.notes || '',
    lastPitch: r.last_pitch || '',
  };
}

function toAnalyticsRow(productId, m) {
  return {
    id: `${productId}__${m.id || m.week}`,
    product_id: productId,
    date: m.week || m.date || 'Week',
    installs: Number(m.installs) || 0,
    uninstalls: Number(m.uninstalls) || 0,
    active_users: Number(m.activeUsers) || 0,
    revenue: Number(m.revenue) || 0,
    utm_source: m.utmSource || 'organic',
    top_performing_hook: m.topPerformingHook || '',
  };
}

export async function testSupabaseConnection(url, anonKey) {
  const client = getSupabaseClient({ url, anonKey });
  if (!client) {
    throw new Error('Please enter both Supabase URL and Anon Key.');
  }
  const { error } = await client.from('products').select('id').limit(1);
  if (error) {
    throw new Error(error.message || 'Failed to connect to Supabase.');
  }
  return true;
}

export async function fetchAllFromSupabase() {
  if (!canSyncOnline()) return null;
  const client = getSupabaseClient();
  if (!client) return null;

  const [prodRes, calRes, leadRes, anaRes, rmRes, linkRes] = await Promise.all([
    client.from('products').select('*').order('created_at', { ascending: true }),
    client.from('content_calendar').select('*').order('created_at', { ascending: false }),
    client.from('leads_crm').select('*').order('created_at', { ascending: false }),
    client.from('analytics_logs').select('*').order('created_at', { ascending: true }),
    client.from('product_roadmap').select('*').order('priority_score', { ascending: false }),
    client.from('tracked_links').select('*').order('clicks', { ascending: false }),
  ]);

  if (prodRes.error) throw new Error(prodRes.error.message);

  const products = (prodRes.data || []).map(fromProductRow);
  const contentCalendar = (calRes.data || []).map(fromContentRow);
  const leads = (leadRes.data || []).map(fromLeadRow);

  const analytics = {};
  (anaRes.data || []).forEach((row) => {
    if (!analytics[row.product_id]) analytics[row.product_id] = [];
    analytics[row.product_id].push({
      id: row.id.replace(`${row.product_id}__`, ''),
      week: row.date,
      installs: row.installs,
      uninstalls: row.uninstalls,
      activeUsers: row.active_users,
      revenue: Number(row.revenue) || 0,
      utmSource: row.utm_source || 'organic',
      topPerformingHook: row.top_performing_hook || '',
    });
  });

  const roadmaps = {};
  (rmRes.data || []).forEach((row) => {
    if (!roadmaps[row.product_id]) roadmaps[row.product_id] = [];
    roadmaps[row.product_id].push({
      id: row.id,
      productId: row.product_id,
      painPoint: row.pain_point,
      frequencyCount: row.frequency_count || 1,
      suggestedFix: row.suggested_fix || '',
      impactScore: row.impact_score || 75,
      effortScore: row.effort_score || 40,
      priorityScore: row.priority_score || 50,
      source: row.source || 'research',
      status: row.status || 'Open',
      createdAt: row.created_at,
    });
  });

  const trackedLinks = (linkRes?.data || []).map((row) => ({
    id: row.id,
    productId: row.product_id,
    slug: row.slug,
    destinationUrl: row.destination_url,
    sourcePlatform: row.source_platform || 'instagram',
    campaignHook: row.campaign_hook || '',
    clicks: Number(row.clicks) || 0,
    createdAt: row.created_at,
  }));

  return { products, contentCalendar, leads, analytics, roadmaps, trackedLinks };
}

export async function migrateLocalDataToSupabase(appData) {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured. Save your URL and Anon Key first.');
  }

  const productRows = (appData.products || []).map(toProductRow);
  if (productRows.length > 0) {
    const { error } = await client.from('products').upsert(productRows, { onConflict: 'id' });
    if (error) throw new Error(`Products migration failed: ${error.message}`);
  }

  const validProductIds = new Set(productRows.map((p) => p.id));

  const calendarRows = (appData.contentCalendar || [])
    .filter((c) => validProductIds.has(c.productId))
    .map(toContentRow);
  if (calendarRows.length > 0) {
    const { error } = await client
      .from('content_calendar')
      .upsert(calendarRows, { onConflict: 'id' });
    if (error) throw new Error(`Content Calendar migration failed: ${error.message}`);
  }

  const leadRows = (appData.leads || [])
    .filter((l) => validProductIds.has(l.productId))
    .map(toLeadRow);
  if (leadRows.length > 0) {
    const { error } = await client.from('leads_crm').upsert(leadRows, { onConflict: 'id' });
    if (error) throw new Error(`Leads CRM migration failed: ${error.message}`);
  }

  const analyticsRows = [];
  Object.entries(appData.analytics || {}).forEach(([productId, rows]) => {
    if (!validProductIds.has(productId)) return;
    (rows || []).forEach((m) => analyticsRows.push(toAnalyticsRow(productId, m)));
  });
  if (analyticsRows.length > 0) {
    const { error } = await client
      .from('analytics_logs')
      .upsert(analyticsRows, { onConflict: 'id' });
    if (error) throw new Error(`Analytics migration failed: ${error.message}`);
  }

  await logAgentAction({
    productId: appData.activeProductId || null,
    agentName: 'System',
    action: 'migrate_local_to_supabase',
    status: 'success',
    details: {
      products: productRows.length,
      contentCalendar: calendarRows.length,
      leads: leadRows.length,
      analytics: analyticsRows.length,
    },
  });

  return {
    products: productRows.length,
    contentCalendar: calendarRows.length,
    leads: leadRows.length,
    analytics: analyticsRows.length,
  };
}

export async function syncProductToSupabase(product) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('products').upsert(toProductRow(product), { onConflict: 'id' });
  } catch (err) {
    console.warn('Supabase product sync skipped (offline fallback):', err.message);
  }
}

export async function deleteProductFromSupabase(productId) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('products').delete().eq('id', productId);
  } catch (err) {
    console.warn('Supabase product delete skipped:', err.message);
  }
}

export async function syncContentItemToSupabase(item) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('content_calendar').upsert(toContentRow(item), { onConflict: 'id' });
  } catch (err) {
    console.warn('Supabase content sync skipped:', err.message);
  }
}

export async function deleteContentItemFromSupabase(id) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('content_calendar').delete().eq('id', id);
  } catch (err) {
    console.warn('Supabase content delete skipped:', err.message);
  }
}

export async function syncLeadToSupabase(lead) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('leads_crm').upsert(toLeadRow(lead), { onConflict: 'id' });
  } catch (err) {
    console.warn('Supabase lead sync skipped:', err.message);
  }
}

export async function deleteLeadFromSupabase(id) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('leads_crm').delete().eq('id', id);
  } catch (err) {
    console.warn('Supabase lead delete skipped:', err.message);
  }
}

export async function syncAnalyticsToSupabase(productId, metricsArray) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('analytics_logs').delete().eq('product_id', productId);
    const rows = (metricsArray || []).map((m) => toAnalyticsRow(productId, m));
    if (rows.length > 0) {
      await client.from('analytics_logs').upsert(rows, { onConflict: 'id' });
    }
  } catch (err) {
    console.warn('Supabase analytics sync skipped:', err.message);
  }
}

export async function syncRoadmapIdeasToSupabase(productId, featureIdeas) {
  if (!canSyncOnline() || !Array.isArray(featureIdeas) || featureIdeas.length === 0) return;
  try {
    const client = getSupabaseClient();
    const rows = featureIdeas.map((idea, idx) => ({
      id: `rm-${productId}-${Date.now()}-${idx}`,
      product_id: productId,
      pain_point: idea.title || 'Competitor Gap',
      frequency_count: 1,
      suggested_fix: idea.description || '',
      priority_score: idea.impact === 'High' ? 90 : 65,
      status: 'Open',
    }));
    await client.from('product_roadmap').upsert(rows, { onConflict: 'id' });
  } catch (err) {
    console.warn('Supabase roadmap sync skipped:', err.message);
  }
}

export async function logAgentAction({ productId = null, agentName, action, status = 'success', details = {} }) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('agent_logs').insert({
      product_id: productId,
      agent_name: agentName,
      action,
      status,
      details,
    });
  } catch (err) {
    console.warn('Supabase agent_logs skipped:', err.message);
  }
}

export async function fetchAgentModesFromSupabase() {
  if (!canSyncOnline()) return null;
  try {
    const client = getSupabaseClient();
    const { data, error } = await client.from('agent_settings').select('agent_key, mode');
    if (error || !data || data.length === 0) return null;
    const map = {};
    data.forEach((r) => {
      map[r.agent_key] = r.mode;
    });
    return map;
  } catch {
    return null;
  }
}

export async function upsertRoadmapItemToSupabase(item) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('product_roadmap').upsert(
      {
        id: item.id,
        product_id: item.productId,
        pain_point: item.painPoint,
        frequency_count: Number(item.frequencyCount) || 1,
        suggested_fix: item.suggestedFix || '',
        impact_score: Number(item.impactScore) || 75,
        effort_score: Number(item.effortScore) || 40,
        priority_score: Number(item.priorityScore) || 50,
        source: item.source || 'research',
        status: item.status || 'Open',
      },
      { onConflict: 'id' }
    );
  } catch (err) {
    console.warn('Supabase roadmap upsert skipped:', err.message);
  }
}

export async function deleteRoadmapItemFromSupabase(id) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    await client.from('product_roadmap').delete().eq('id', id);
  } catch (err) {
    console.warn('Supabase roadmap delete skipped:', err.message);
  }
}

export async function saveAgentModesToSupabase(modes) {
  if (!canSyncOnline()) return;
  try {
    const client = getSupabaseClient();
    const rows = Object.entries(modes).map(([agent_key, mode]) => ({
      agent_key,
      mode,
      updated_at: new Date().toISOString(),
    }));
    await client.from('agent_settings').upsert(rows, { onConflict: 'agent_key' });
  } catch (err) {
    console.warn('Supabase agent_settings sync skipped:', err.message);
  }
}

export function buildTrackedLinkObject({
  product,
  destinationUrl,
  sourcePlatform = 'instagram',
  campaignHook = '',
}) {
  const prefix = (product?.name || 'app')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 4) || 'app';
  const plat = (sourcePlatform || 'web')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 4);
  const rand = Math.random().toString(36).slice(2, 6);
  const slug = `${prefix}-${plat}-${rand}`;
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://growthspark-five.vercel.app';
  const shortUrl = `${origin}/api/go/${slug}`;

  return {
    id: `lnk-${Date.now()}-${rand}`,
    productId: product.id,
    slug,
    shortUrl,
    destinationUrl: (destinationUrl || product.url || '').trim(),
    sourcePlatform,
    campaignHook: (campaignHook || '').slice(0, 140),
    clicks: 0,
    createdAt: new Date().toISOString(),
  };
}

export async function syncTrackedLinkToSupabase(link) {
  if (!canSyncOnline() || !link?.slug || !link?.destinationUrl) return;
  try {
    const client = getSupabaseClient();
    await client.from('tracked_links').upsert(
      {
        id: link.id,
        product_id: link.productId,
        slug: link.slug,
        destination_url: link.destinationUrl,
        source_platform: link.sourcePlatform || 'instagram',
        campaign_hook: link.campaignHook || '',
        clicks: Number(link.clicks) || 0,
      },
      { onConflict: 'id' }
    );
  } catch (err) {
    console.warn('Supabase tracked_links sync skipped:', err.message);
  }
}
