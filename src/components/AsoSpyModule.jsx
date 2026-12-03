import { useState } from 'react';
import {
  Check,
  Copy,
  Lightbulb,
  Loader2,
  MessageSquareWarning,
  SearchCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { analyzeCompetitorReviews, generateAsoOptimization } from '../services/gemini';
import ErrorBanner from './ErrorBanner';

const SAMPLE_REVIEWS = `1★ "App keeps crashing right when I finish a 50-minute session and I lose my entire streak!"
1★ "Too many aggressive pop-up ads before I can even start a timer. Uninstalled immediately."
2★ "Doesn't work offline in the library! Why does a simple focus timer need constant internet?"
1★ "Subscription is way too expensive and they charge automatically without a reminder."`;

export default function AsoSpyModule({
  product,
  savedAso,
  onSaveAso,
  onOpenApiSettings,
}) {
  const [asoLoading, setAsoLoading] = useState(false);
  const [spyLoading, setSpyLoading] = useState(false);
  const [reviewsText, setReviewsText] = useState('');
  const [error, setError] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const listing = savedAso?.listing || null;
  const spy = savedAso?.spy || null;

  const handleCopy = async (key, text) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const handleGenerateAso = async () => {
    setAsoLoading(true);
    setError(null);
    try {
      const res = await generateAsoOptimization({ product });
      onSaveAso({ listing: res, spy });
    } catch (err) {
      setError(err);
    } finally {
      setAsoLoading(false);
    }
  };

  const handleAnalyzeReviews = async () => {
    if (!reviewsText.trim()) {
      setError({ message: 'Paste some 1-star or 2-star competitor reviews first.' });
      return;
    }
    setSpyLoading(true);
    setError(null);
    try {
      const res = await analyzeCompetitorReviews({ product, reviewsText });
      onSaveAso({ listing, spy: res });
    } catch (err) {
      setError(err);
    } finally {
      setSpyLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <SearchCheck className="h-5 w-5 text-indigo-500" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            ASO / SEO &amp; Competitor Spy Agent
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Optimize store visibility for{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>{' '}
          and mine competitor 1-star/2-star reviews for winning ad hooks.
        </p>
      </div>

      <ErrorBanner
        error={error}
        onOpenApiSettings={onOpenApiSettings}
        onDismiss={() => setError(null)}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Panel 1: Keyword & Listing Optimizer */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Keyword &amp; Listing Optimizer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Grounded in your Product Bible features &amp; guardrails.
              </p>
            </div>
            <button
              type="button"
              disabled={asoLoading}
              onClick={handleGenerateAso}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {asoLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Optimizing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Optimize Listing
                </>
              )}
            </button>
          </div>

          {!listing ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <Tag className="h-8 w-8 text-slate-300 dark:text-slate-700" />
              <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-400">
                Click &quot;Optimize Listing&quot; to generate Play Store Title, Short Description,
                and high-intent keywords.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Play Store Title ({(listing.playStoreTitle || '').length}/30 chars)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('title', listing.playStoreTitle)}
                    className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {copiedKey === 'title' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {listing.playStoreTitle}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Short Description ({(listing.shortDescription || '').length}/80 chars)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('short', listing.shortDescription)}
                    className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {copiedKey === 'short' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                  {listing.shortDescription}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    SEO Meta Description
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('meta', listing.seoMetaDescription)}
                    className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {copiedKey === 'meta' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {listing.seoMetaDescription}
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    High-Intent Keywords
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('kw', (listing.highIntentKeywords || []).join(', '))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {copiedKey === 'kw' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === 'kw' ? 'Copied All' : 'Copy All'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(listing.highIntentKeywords || []).map((kw, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Panel 2: Competitor Review Analyzer */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Competitor Review Analyzer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paste 1★ / 2★ reviews of {(product.competitors || []).filter(Boolean).join(', ') || 'competitors'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReviewsText(SAMPLE_REVIEWS)}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Load Sample Reviews
            </button>
          </div>

          <textarea
            rows={4}
            value={reviewsText}
            onChange={(e) => setReviewsText(e.target.value)}
            placeholder="Paste 1-star / 2-star reviews from Play Store, G2, or Reddit..."
            className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />

          <button
            type="button"
            disabled={spyLoading}
            onClick={handleAnalyzeReviews}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            {spyLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Mining Frustrations &amp; Hooks...
              </>
            ) : (
              <>
                <MessageSquareWarning className="h-4 w-4" /> Analyze Reviews → 3 Ad Hooks + 2
                Feature Ideas
              </>
            )}
          </button>

          {spy && (
            <div className="mt-5 space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-rose-500">
                  Top User Frustrations
                </p>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {(spy.topFrustrations || []).map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-500">
                  3 Ad Hooks
                </p>
                <div className="space-y-2">
                  {(spy.adHooks || []).map((h, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {h.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`hook-${i}`, h.hook)}
                          className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {copiedKey === `hook-${i}` ? 'Copied' : 'Copy Hook'}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                        &ldquo;{h.hook}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-500">
                  <Lightbulb className="h-3.5 w-3.5" /> 2 Feature Ideas
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(spy.featureIdeas || []).map((idea, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {idea.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {idea.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
