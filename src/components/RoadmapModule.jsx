import { useState } from 'react';
import {
  Brain,
  Compass,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { runMarketAndRoadmapResearch } from '../services/gemini';
import ErrorBanner from './ErrorBanner';

const ROADMAP_STATUSES = ['Open', 'Planned', 'In_Progress', 'Shipped'];

const STATUS_COLORS = {
  Open: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  Planned: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  In_Progress: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Shipped: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
};

export default function RoadmapModule({
  product,
  roadmapItems,
  metrics,
  onAddRoadmapItems,
  onUpdateRoadmapItem,
  onDeleteRoadmapItem,
  onUpdateWinningPatterns,
  onOpenApiSettings,
}) {
  const [subreddit, setSubreddit] = useState('');
  const [reviewsText, setReviewsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState(null);

  const [manualPain, setManualPain] = useState('');
  const [manualFix, setManualFix] = useState('');

  const handleRunResearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await runMarketAndRoadmapResearch({
        product,
        subreddit,
        reviewsText,
        metrics,
      });
      setInsights({
        marketTrends: res.marketTrends || [],
        topNewPainPoints: res.topNewPainPoints || [],
      });
      if (res.winningPatterns) {
        onUpdateWinningPatterns(res.winningPatterns);
      }
      const newItems = (res.roadmapItems || []).map((it, idx) => ({
        id: `rm-${product.id}-${Date.now()}-${idx}`,
        productId: product.id,
        painPoint: it.painPoint || 'User pain point',
        frequencyCount: 1,
        suggestedFix: it.suggestedFix || '',
        impactScore: Number(it.impactScore) || 75,
        effortScore: Number(it.effortScore) || 40,
        priorityScore: Number(it.priorityScore) || 75,
        source: 'market_research_agent',
        status: 'Open',
      }));
      if (newItems.length > 0) {
        onAddRoadmapItems(newItems);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddManual = (e) => {
    e.preventDefault();
    if (!manualPain.trim()) return;
    onAddRoadmapItems([
      {
        id: `rm-${product.id}-${Date.now()}`,
        productId: product.id,
        painPoint: manualPain.trim(),
        frequencyCount: 1,
        suggestedFix: manualFix.trim(),
        impactScore: 80,
        effortScore: 40,
        priorityScore: 80,
        source: 'manual',
        status: 'Open',
      },
    ]);
    setManualPain('');
    setManualFix('');
  };

  const sortedItems = [...roadmapItems].sort(
    (a, b) => (b.priorityScore || 0) - (a.priorityScore || 0)
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-indigo-500" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            AI Product Roadmap &amp; Self-Improving Brain
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Closed-loop market &amp; taste research, Impact vs. Effort prioritization, and learned
          winning patterns for{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>
          .
        </p>
      </div>

      <ErrorBanner
        error={error}
        onOpenApiSettings={onOpenApiSettings}
        onDismiss={() => setError(null)}
      />

      {/* Closed-Loop Winning Patterns Banner */}
      <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <Brain className="h-4 w-4" /> Learned Winning Patterns (Injected into Content Factory &amp;
          Daily Autopilot)
        </div>
        <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200">
          {product.winningPatterns ||
            'No winning patterns learned yet. Run Market Research below or Generate CEO Brief in Analytics to auto-populate.'}
        </p>
      </div>

      {/* Market & Taste Research Runner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-emerald-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Market &amp; Taste Research Agent
            </h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleRunResearch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing Trends &amp; Gaps...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Run Market &amp; Roadmap Research
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="text"
            value={subreddit}
            onChange={(e) => setSubreddit(e.target.value)}
            placeholder="Optional Subreddit (e.g. personalfinanceindia)"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="text"
            value={reviewsText}
            onChange={(e) => setReviewsText(e.target.value)}
            placeholder="Optional pasted user complaints, Play Store reviews, or feedback..."
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white md:col-span-2"
          />
        </div>

        {insights && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs font-bold uppercase text-indigo-500">Market Trends &amp; Taste</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {insights.marketTrends.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs font-bold uppercase text-rose-500">Top 3 New Pain Points</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {insights.topNewPainPoints.map((p, i) => (
                  <li key={i}>• {p}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Add Manual Roadmap Item + Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleAddManual} className="mb-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            required
            value={manualPain}
            onChange={(e) => setManualPain(e.target.value)}
            placeholder="Add user pain point or complaint..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <input
            type="text"
            value={manualFix}
            onChange={(e) => setManualFix(e.target.value)}
            placeholder="Suggested product fix..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" /> Add Item
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-4 font-semibold">Pain Point / Gap</th>
                <th className="py-2.5 pr-4 font-semibold">Suggested Fix</th>
                <th className="py-2.5 pr-4 font-semibold">Impact</th>
                <th className="py-2.5 pr-4 font-semibold">Effort</th>
                <th className="py-2.5 pr-4 font-semibold">Priority</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 text-right font-semibold">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {sortedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No roadmap items yet. Run Market &amp; Roadmap Research above!
                  </td>
                </tr>
              ) : (
                sortedItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                      {item.painPoint}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {item.suggestedFix}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-emerald-500">
                      {item.impactScore || 75}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-amber-500">
                      {item.effortScore || 40}
                    </td>
                    <td className="py-3 pr-4 font-bold text-indigo-500">
                      {item.priorityScore || 75}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={item.status}
                        onChange={(e) => onUpdateRoadmapItem(item.id, { status: e.target.value })}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold outline-none ${
                          STATUS_COLORS[item.status] || STATUS_COLORS.Open
                        }`}
                      >
                        {ROADMAP_STATUSES.map((s) => (
                          <option
                            key={s}
                            value={s}
                            className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                          >
                            {s.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRoadmapItem(item.id)}
                        className="rounded p-1 text-slate-400 hover:text-rose-500"
                        aria-label="Delete roadmap item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
