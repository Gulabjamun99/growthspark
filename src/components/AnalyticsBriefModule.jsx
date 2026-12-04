import { useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  DollarSign,
  DownloadCloud,
  Eye,
  Link2,
  Loader2,
  MousePointerClick,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserMinus,
  Users,
} from 'lucide-react';
import { generateCeoBrief } from '../services/gemini';
import ErrorBanner from './ErrorBanner';

function parseCsvMetrics(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/['"]/g, ''));
  const findCol = (patterns) => headers.findIndex((h) => patterns.some((p) => h.includes(p)));

  const weekIdx = findCol(['week', 'date', 'period', 'day']);
  const installsIdx = findCol(['install', 'acquisition', 'new user']);
  const uninstallsIdx = findCol(['uninstall', 'churn', 'loss']);
  const activeIdx = findCol(['active', 'dau', 'mau', 'wau']);
  const revIdx = findCol(['revenue', 'admob', 'earning', 'income', 'usd', 'inr']);

  const parsed = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/['"$₹]/g, ''));
    if (cols.length < 2) continue;
    const toNum = (idx) => {
      if (idx === -1) return 0;
      const n = Number(cols[idx]);
      return Number.isFinite(n) ? n : 0;
    };
    parsed.push({
      id: `csv-${Date.now()}-${i}`,
      week: weekIdx !== -1 ? cols[weekIdx] : `Row ${i}`,
      installs: toNum(installsIdx),
      uninstalls: toNum(uninstallsIdx),
      activeUsers: toNum(activeIdx),
      revenue: toNum(revIdx),
    });
  }
  if (parsed.length === 0) {
    throw new Error('Could not parse any numeric rows from CSV.');
  }
  return parsed;
}

export default function AnalyticsBriefModule({
  product,
  metrics,
  trackedLinks = [],
  totalViews = 0,
  onSaveTotalViews,
  onFlagRoadmapFix,
  savedBrief,
  onSaveMetrics,
  onSaveBrief,
  onOpenApiSettings,
}) {
  const csvInputRef = useRef(null);
  const [entry, setEntry] = useState({
    week: '',
    installs: '',
    uninstalls: '',
    activeUsers: '',
    revenue: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAddWeek = (e) => {
    e.preventDefault();
    if (!entry.week.trim()) return;
    const next = [
      ...metrics,
      {
        id: `wk-${Date.now()}`,
        week: entry.week.trim(),
        installs: Number(entry.installs) || 0,
        uninstalls: Number(entry.uninstalls) || 0,
        activeUsers: Number(entry.activeUsers) || 0,
        revenue: Number(entry.revenue) || 0,
      },
    ];
    onSaveMetrics(next);
    setEntry({ week: '', installs: '', uninstalls: '', activeUsers: '', revenue: '' });
  };

  const handleCsvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCsvMetrics(String(reader.result || ''));
        onSaveMetrics(rows);
        setError(null);
      } catch (err) {
        setError({ message: err.message });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // KPI & 4-Stage Reach Funnel calculations
  const totalInstalls = metrics.reduce((acc, m) => acc + (m.installs || 0), 0);
  const totalUninstalls = metrics.reduce((acc, m) => acc + (m.uninstalls || 0), 0);
  const totalRevenue = metrics.reduce((acc, m) => acc + (m.revenue || 0), 0);
  const retainedUsers = Math.max(0, totalInstalls - totalUninstalls);
  const totalClicks = trackedLinks.reduce((acc, l) => acc + (Number(l.clicks) || 0), 0);
  const sortedLinks = [...trackedLinks].sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
  const topLink = sortedLinks[0] || null;

  const viewsNum = Number(totalViews) || 0;
  const ctrPct = viewsNum > 0 ? Number(((totalClicks / viewsNum) * 100).toFixed(1)) : 0;
  const installRatePct = totalClicks > 0 ? Number(((totalInstalls / totalClicks) * 100).toFixed(1)) : 0;
  const uninstallRatePct = totalInstalls > 0 ? Math.round((totalUninstalls / totalInstalls) * 100) : 0;

  const diagnoses = [];
  if (viewsNum > 0 && viewsNum < 500) {
    diagnoses.push({
      stage: 'Stage 1: Views (< 500)',
      issue: 'Weak 3-Second Hook / Topic / Timing',
      action: 'Test new 3-second hook styles & trending topics in Content Factory.',
      tone: 'amber',
    });
  } else if (viewsNum >= 500 && ctrPct < 2) {
    diagnoses.push({
      stage: 'Stage 2: CTR (< 2%)',
      issue: 'Weak CTA ya Unclear Offer',
      action: 'Use stronger CTA in video end-card & update YouTube/IG pinned comment.',
      tone: 'amber',
    });
  }
  if (totalClicks > 0 && installRatePct < 20) {
    diagnoses.push({
      stage: 'Stage 3: Install Rate (< 20%)',
      issue: 'Store Listing / Landing Page Trust Issue',
      action: 'Run ASO Spy Agent to upgrade Play Store title, screenshots, or description.',
      tone: 'rose',
    });
  }
  if (totalInstalls > 0 && uninstallRatePct > 35) {
    diagnoses.push({
      stage: 'Stage 4: Uninstall Rate (> 35%)',
      issue: 'In-App / Product Experience Issue',
      action: 'Add #1 Priority Fix to AI Product Roadmap immediately.',
      tone: 'rose',
    });
  }

  const handleGenerateBrief = async () => {
    if (metrics.length === 0) {
      setError({ message: 'Add at least 1 week of metrics or upload a CSV first.' });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const reachFunnel = {
        views: viewsNum,
        clicks: totalClicks,
        installs: totalInstalls,
        retained: retainedUsers,
        ctr: ctrPct,
        installRate: installRatePct,
        uninstallRate: uninstallRatePct,
        topHook: topLink?.campaignHook || '',
        diagnoses: diagnoses.map((d) => `${d.issue} -> ${d.action}`),
      };
      const res = await generateCeoBrief({ product, weeklyMetrics: metrics, reachFunnel });
      onSaveBrief(res, topLink);
      if (totalInstalls > 0 && uninstallRatePct > 35 && onFlagRoadmapFix) {
        onFlagRoadmapFix(
          res?.topPriorityToday?.title || 'Fix high Day-1/Week-1 uninstall drop-off',
          res?.topPriorityToday?.rationale || 'Uninstall rate exceeded 35% threshold.'
        );
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const latest = metrics[metrics.length - 1];
  const prev = metrics[metrics.length - 2];

  const calcDelta = (currVal, prevVal) => {
    if (!prevVal) return null;
    const pct = ((currVal - prevVal) / prevVal) * 100;
    return Math.round(pct);
  };

  const installDelta = latest && prev ? calcDelta(latest.installs, prev.installs) : null;
  const activeDelta = latest && prev ? calcDelta(latest.activeUsers, prev.activeUsers) : null;
  const revDelta = latest && prev ? calcDelta(latest.revenue, prev.revenue) : null;
  const churnRate = uninstallRatePct;

  // SVG Chart dimensions
  const maxVal = Math.max(
    10,
    ...metrics.map((m) => Math.max(m.installs || 0, m.activeUsers || 0, m.uninstalls || 0))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-500" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Analytics &amp; CEO Daily Brief
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upload Play Console CSV or log weekly numbers for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" /> Upload Play Console CSV
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvUpload}
            className="hidden"
          />

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateBrief}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating Brief...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Generate CEO Brief
              </>
            )}
          </button>
        </div>
      </div>

      <ErrorBanner
        error={error}
        onOpenApiSettings={onOpenApiSettings}
        onDismiss={() => setError(null)}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Installs"
          value={totalInstalls.toLocaleString()}
          delta={installDelta}
          subtitle="vs prior week"
          icon={DownloadCloud}
          color="indigo"
        />
        <KpiCard
          title="Total Uninstalls"
          value={totalUninstalls.toLocaleString()}
          badge={`${churnRate}% ratio`}
          subtitle="uninstalls / installs"
          icon={UserMinus}
          color="rose"
        />
        <KpiCard
          title="Active Users (Latest)"
          value={(latest?.activeUsers || 0).toLocaleString()}
          delta={activeDelta}
          subtitle="vs prior week"
          icon={Users}
          color="emerald"
        />
        <KpiCard
          title="Revenue / AdMob"
          value={`$${totalRevenue.toLocaleString()}`}
          delta={revDelta}
          subtitle="total logged period"
          icon={DollarSign}
          color="amber"
        />
      </div>

      {/* 4-Stage Reach Funnel & Bottleneck Analyzer */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              4-Stage Reach Funnel &amp; Bottleneck Analyzer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Views → Link Clicks (from /api/go/slug) → Installs → Retained Users
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Total Reel/Short Views:
            </label>
            <input
              type="number"
              min="0"
              value={totalViews}
              onChange={(e) => onSaveTotalViews && onSaveTotalViews(Number(e.target.value) || 0)}
              placeholder="e.g. 1200"
              className="w-28 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>1. Views</span>
              <Eye className="h-3.5 w-3.5 text-indigo-500" />
            </div>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {viewsNum.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-400">Target: ≥ 500</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>2. Link Clicks</span>
              <MousePointerClick className="h-3.5 w-3.5 text-sky-500" />
            </div>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {totalClicks.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-400">CTR: {ctrPct}% (Target ≥ 2%)</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>3. Installs</span>
              <DownloadCloud className="h-3.5 w-3.5 text-emerald-500" />
            </div>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {totalInstalls.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-400">Install Rate: {installRatePct}%</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>4. Retained Users</span>
              <Users className="h-3.5 w-3.5 text-violet-500" />
            </div>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {retainedUsers.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-400">Uninstalls: {uninstallRatePct}%</p>
          </div>
        </div>

        {diagnoses.length > 0 && (
          <div className="mt-4 space-y-2">
            {diagnoses.map((d, i) => (
              <div
                key={i}
                className={`rounded-xl border p-3 text-xs ${
                  d.tone === 'rose'
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                }`}
              >
                <span className="font-bold">{d.stage} — {d.issue}:</span> {d.action}
              </div>
            ))}
          </div>
        )}

        {sortedLinks.length > 0 && (
          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Link2 className="h-3.5 w-3.5 text-indigo-500" /> Top Tracked Links (/api/go/slug)
            </p>
            <div className="flex flex-wrap gap-2">
              {sortedLinks.slice(0, 5).map((l) => (
                <span
                  key={l.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                >
                  <code className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                    /api/go/{l.slug}
                  </code>{' '}
                  • {l.sourcePlatform} • <strong>{l.clicks || 0} clicks</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Trend Chart + CEO Brief */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Trend Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Weekly Growth Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active Users, Installs &amp; Uninstalls across {metrics.length} weeks
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1 text-emerald-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Active Users
              </span>
              <span className="flex items-center gap-1 text-indigo-500">
                <span className="h-2 w-2 rounded-full bg-indigo-500" /> Installs
              </span>
              <span className="flex items-center gap-1 text-rose-500">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Uninstalls
              </span>
            </div>
          </div>

          {metrics.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No weekly data yet. Add a week below or upload a CSV.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 640 230" className="h-56 w-full min-w-[460px]">
                {/* Horizontal grid */}
                {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                  const y = 20 + t * 170;
                  const val = Math.round(maxVal * (1 - t));
                  return (
                    <g key={idx}>
                      <line
                        x1="48"
                        y1={y}
                        x2="620"
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-slate-800"
                        strokeDasharray="3 3"
                      />
                      <text
                        x="40"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px]"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Lines */}
                {metrics.length > 1 && (
                  <>
                    <PolylineSeries
                      metrics={metrics}
                      field="activeUsers"
                      maxVal={maxVal}
                      color="#10b981"
                    />
                    <PolylineSeries
                      metrics={metrics}
                      field="installs"
                      maxVal={maxVal}
                      color="#6366f1"
                    />
                    <PolylineSeries
                      metrics={metrics}
                      field="uninstalls"
                      maxVal={maxVal}
                      color="#f43f5e"
                    />
                  </>
                )}

                {/* X-axis labels & dots */}
                {metrics.map((m, i) => {
                  const x =
                    metrics.length === 1
                      ? 330
                      : 58 + (i * (610 - 58)) / (metrics.length - 1);
                  const yActive = 190 - ((m.activeUsers || 0) / maxVal) * 170;
                  const yInstalls = 190 - ((m.installs || 0) / maxVal) * 170;
                  const yUninstalls = 190 - ((m.uninstalls || 0) / maxVal) * 170;
                  return (
                    <g key={m.id || i}>
                      <circle cx={x} cy={yActive} r="4" fill="#10b981" />
                      <circle cx={x} cy={yInstalls} r="4" fill="#6366f1" />
                      <circle cx={x} cy={yUninstalls} r="3.5" fill="#f43f5e" />
                      <text
                        x={x}
                        y="214"
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px]"
                      >
                        {m.week.slice(0, 10)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* CEO Brief Card */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-5">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4.5 w-4.5 text-indigo-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              CEO Daily Brief
            </h2>
          </div>

          {!savedBrief ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <Activity className="h-8 w-8 text-slate-300 dark:text-slate-700" />
              <p className="mt-2 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                Click &quot;Generate CEO Brief&quot; to get an AI executive diagnosis of what&apos;s
                working, where users drop off, and your #1 priority today.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4 text-xs">
              {savedBrief.executiveSummary && (
                <p className="rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {savedBrief.executiveSummary}
                </p>
              )}

              <div>
                <p className="mb-1.5 flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> 1. What is Working
                </p>
                <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                  {(savedBrief.whatsWorking || []).map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" /> 2. Where Users Are Dropping Off
                </p>
                <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                  {(savedBrief.whereUsersDropOff || []).map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {savedBrief.topPriorityToday && (
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    3. Top 1 Priority Action Today
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {savedBrief.topPriorityToday.title}
                  </p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {savedBrief.topPriorityToday.rationale}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Manual Weekly Entry + Data Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
          Manual Weekly Entry
        </h2>
        <form onSubmit={handleAddWeek} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <input
            type="text"
            required
            placeholder="Week label (e.g. Week 7)"
            value={entry.week}
            onChange={(e) => setEntry({ ...entry, week: e.target.value })}
            className="col-span-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:col-span-1"
          />
          <input
            type="number"
            min="0"
            required
            placeholder="Installs"
            value={entry.installs}
            onChange={(e) => setEntry({ ...entry, installs: e.target.value })}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="number"
            min="0"
            required
            placeholder="Uninstalls"
            value={entry.uninstalls}
            onChange={(e) => setEntry({ ...entry, uninstalls: e.target.value })}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="number"
            min="0"
            required
            placeholder="Active Users"
            value={entry.activeUsers}
            onChange={(e) => setEntry({ ...entry, activeUsers: e.target.value })}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            required
            placeholder="Revenue ($)"
            value={entry.revenue}
            onChange={(e) => setEntry({ ...entry, revenue: e.target.value })}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 sm:col-span-1"
          >
            <Plus className="h-3.5 w-3.5" /> Add Row
          </button>
        </form>

        {metrics.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Week</th>
                  <th className="py-2 pr-4 font-semibold">Installs</th>
                  <th className="py-2 pr-4 font-semibold">Uninstalls</th>
                  <th className="py-2 pr-4 font-semibold">Active Users</th>
                  <th className="py-2 pr-4 font-semibold">Revenue / AdMob</th>
                  <th className="py-2 text-right font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {metrics.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 pr-4 font-medium text-slate-900 dark:text-white">
                      {m.week}
                    </td>
                    <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">{m.installs}</td>
                    <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">{m.uninstalls}</td>
                    <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">
                      {m.activeUsers}
                    </td>
                    <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">${m.revenue}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onSaveMetrics(metrics.filter((r) => r.id !== m.id))}
                        className="rounded p-1 text-slate-400 hover:text-rose-500"
                        aria-label="Delete week"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function PolylineSeries({ metrics, field, maxVal, color }) {
  const points = metrics
    .map((m, i) => {
      const x = 58 + (i * (610 - 58)) / (metrics.length - 1);
      const y = 190 - ((m[field] || 0) / maxVal) * 170;
      return `${x},${y}`;
    })
    .join(' ');

  return <polyline fill="none" stroke={color} strokeWidth="2.5" points={points} />;
}

function KpiCard({ title, value, delta, badge, subtitle, icon: Icon, color }) {
  const colors = {
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${colors[color]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {value}
      </p>
      <div className="mt-1 flex items-center gap-1.5 text-xs">
        {delta !== null && delta !== undefined && (
          <span
            className={`inline-flex items-center font-semibold ${
              delta >= 0 ? 'text-emerald-500' : 'text-rose-500'
            }`}
          >
            {delta >= 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {Math.abs(delta)}%
          </span>
        )}
        {badge && (
          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
            {badge}
          </span>
        )}
        <span className="text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
}
