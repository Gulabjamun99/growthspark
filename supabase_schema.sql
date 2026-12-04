-- Universal AI Growth Hub — Zero-Binary Supabase Schema
-- Strictly stores text, JSONB, numbers, and URLs ONLY. Never store binary files/images/videos.

-- 1. products (Product Bible data, online/offline flag, guardrails)
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT DEFAULT 'Android App',
  url TEXT DEFAULT '',
  target_audience TEXT DEFAULT '',
  core_features JSONB DEFAULT '[]'::jsonb,
  pricing_model TEXT DEFAULT '',
  competitors JSONB DEFAULT '[]'::jsonb,
  do_not_say JSONB DEFAULT '[]'::jsonb,
  winning_patterns TEXT DEFAULT '',
  safety_mode TEXT NOT NULL DEFAULT 'APPROVAL_MODE' CHECK (safety_mode IN ('AUTO_MODE', 'APPROVAL_MODE')),
  is_online BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. content_calendar (scripts, captions, status, scheduled_at, platform)
CREATE TABLE IF NOT EXISTS content_calendar (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  feature TEXT DEFAULT '',
  language TEXT DEFAULT 'Hinglish',
  format TEXT DEFAULT '',
  platform TEXT DEFAULT 'Instagram/YouTube',
  content TEXT NOT NULL,
  qa JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Pending_Approval', 'Approved', 'Posted')),
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. leads_crm (name, contact, channel, status, followups, retention drip, notes)
CREATE TABLE IF NOT EXISTS leads_crm (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact TEXT DEFAULT '',
  channel TEXT DEFAULT '',
  followers TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Cold' CHECK (status IN ('Cold', 'Warm', 'Hot', 'Converted')),
  last_contacted_at TIMESTAMPTZ,
  next_followup_at TIMESTAMPTZ,
  followup_count INTEGER NOT NULL DEFAULT 0,
  outreach_paused BOOLEAN NOT NULL DEFAULT false,
  retention_stage TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  last_pitch TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. analytics_logs (product_id, date, installs, uninstalls, active_users, revenue, utm_source, top_performing_hook)
CREATE TABLE IF NOT EXISTS analytics_logs (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  installs INTEGER NOT NULL DEFAULT 0,
  uninstalls INTEGER NOT NULL DEFAULT 0,
  active_users INTEGER NOT NULL DEFAULT 0,
  revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
  utm_source TEXT DEFAULT 'organic',
  top_performing_hook TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. agent_logs (agent_name, action, status, created_at — auto-cleanup older than 90 days)
CREATE TABLE IF NOT EXISTS agent_logs (
  id BIGSERIAL PRIMARY KEY,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  agent_name TEXT NOT NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'success',
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION cleanup_old_agent_logs()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM agent_logs WHERE created_at < NOW() - INTERVAL '90 days';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cleanup_old_agent_logs ON agent_logs;
CREATE TRIGGER trg_cleanup_old_agent_logs
AFTER INSERT ON agent_logs
FOR EACH STATEMENT
EXECUTE FUNCTION cleanup_old_agent_logs();

-- 6. product_roadmap (product_id, pain_point, frequency_count, suggested_fix, impact, effort, priority_score, status)
CREATE TABLE IF NOT EXISTS product_roadmap (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  pain_point TEXT NOT NULL,
  frequency_count INTEGER NOT NULL DEFAULT 1,
  suggested_fix TEXT DEFAULT '',
  impact_score INTEGER NOT NULL DEFAULT 75,
  effort_score INTEGER NOT NULL DEFAULT 40,
  priority_score INTEGER NOT NULL DEFAULT 50,
  source TEXT DEFAULT 'research',
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Planned', 'In_Progress', 'Shipped')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast per-product queries
CREATE INDEX IF NOT EXISTS idx_content_calendar_product ON content_calendar(product_id);
CREATE INDEX IF NOT EXISTS idx_leads_crm_product ON leads_crm(product_id);
CREATE INDEX IF NOT EXISTS idx_analytics_logs_product ON analytics_logs(product_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_created_at ON agent_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_product_roadmap_product ON product_roadmap(product_id);

-- 7. agent_settings (Global Autopilot per-agent mode: OFF / APPROVAL / FULL_AUTO)
CREATE TABLE IF NOT EXISTS agent_settings (
  agent_key TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'APPROVAL' CHECK (mode IN ('OFF', 'APPROVAL', 'FULL_AUTO')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO agent_settings (agent_key, mode) VALUES
  ('daily_content', 'APPROVAL'),
  ('crm_outreach', 'APPROVAL'),
  ('aso_spy', 'APPROVAL'),
  ('ceo_brief', 'FULL_AUTO'),
  ('community_reply', 'APPROVAL')
ON CONFLICT (agent_key) DO NOTHING;

-- Enable Row Level Security with permissive policy for zero-backend client-side anon key usage
-- Also ensure new columns exist if tables were created earlier
ALTER TABLE products ADD COLUMN IF NOT EXISTS winning_patterns TEXT DEFAULT '';
ALTER TABLE leads_crm ADD COLUMN IF NOT EXISTS followup_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads_crm ADD COLUMN IF NOT EXISTS outreach_paused BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE leads_crm ADD COLUMN IF NOT EXISTS retention_stage TEXT DEFAULT '';
ALTER TABLE product_roadmap ADD COLUMN IF NOT EXISTS impact_score INTEGER NOT NULL DEFAULT 75;
ALTER TABLE product_roadmap ADD COLUMN IF NOT EXISTS effort_score INTEGER NOT NULL DEFAULT 40;
ALTER TABLE product_roadmap ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'research';

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads_crm ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_roadmap ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on products" ON products;
DROP POLICY IF EXISTS "Allow all on content_calendar" ON content_calendar;
DROP POLICY IF EXISTS "Allow all on leads_crm" ON leads_crm;
DROP POLICY IF EXISTS "Allow all on analytics_logs" ON analytics_logs;
DROP POLICY IF EXISTS "Allow all on agent_logs" ON agent_logs;
DROP POLICY IF EXISTS "Allow all on product_roadmap" ON product_roadmap;
DROP POLICY IF EXISTS "Allow all on agent_settings" ON agent_settings;

CREATE POLICY "Allow all on products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on content_calendar" ON content_calendar FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on leads_crm" ON leads_crm FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on analytics_logs" ON analytics_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on agent_logs" ON agent_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on product_roadmap" ON product_roadmap FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on agent_settings" ON agent_settings FOR ALL USING (true) WITH CHECK (true);

-- 8. tracked_links (Free Built-in Click Tracker)
CREATE TABLE IF NOT EXISTS tracked_links (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  destination_url TEXT NOT NULL,
  source_platform TEXT DEFAULT 'instagram',
  campaign_hook TEXT DEFAULT '',
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracked_links_product ON tracked_links(product_id);
CREATE INDEX IF NOT EXISTS idx_tracked_links_slug ON tracked_links(slug);

ALTER TABLE analytics_logs ADD COLUMN IF NOT EXISTS total_views INTEGER NOT NULL DEFAULT 0;
ALTER TABLE analytics_logs ADD COLUMN IF NOT EXISTS total_clicks INTEGER NOT NULL DEFAULT 0;

ALTER TABLE tracked_links ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all on tracked_links" ON tracked_links;
CREATE POLICY "Allow all on tracked_links" ON tracked_links FOR ALL USING (true) WITH CHECK (true);
