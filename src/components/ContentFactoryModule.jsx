import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Megaphone,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { generateContentFactoryPost, runDeterministicQaCheck } from '../services/gemini';
import ErrorBanner from './ErrorBanner';

const LANGUAGES = ['Hinglish', 'English', 'Hindi'];
const FORMATS = [
  '30-sec Reel/Short Script with 3-second hook',
  'WhatsApp Group Message',
  'Telegram Post',
];

export default function ContentFactoryModule({
  product,
  calendarItems,
  onSaveToCalendar,
  onUpdateStatus,
  onDeleteItem,
  onCreateTrackedLink,
  onOpenApiSettings,
}) {
  const features = product.coreFeatures || [];
  const [selectedFeature, setSelectedFeature] = useState(features[0] || '');
  const [customPainPoint, setCustomPainPoint] = useState('');
  const [useCustom, setUseCustom] = useState(features.length === 0);
  const [language, setLanguage] = useState('Hinglish');
  const [format, setFormat] = useState(FORMATS[0]);
  const [useClickTracker, setUseClickTracker] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [generated, setGenerated] = useState(null);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [filterStatus, setFilterStatus] = useState('All');

  const activeTopic = useCustom ? customPainPoint.trim() : selectedFeature || features[0] || '';

  const handleGenerate = async () => {
    if (!activeTopic) {
      setError({ message: 'Please select a feature or enter a pain point first.' });
      return;
    }
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    try {
      let trackedUrlOverride = '';
      if (useClickTracker && product.url && onCreateTrackedLink) {
        const sourcePlatform = format.toLowerCase().includes('whatsapp')
          ? 'whatsapp'
          : format.toLowerCase().includes('telegram')
          ? 'telegram'
          : 'instagram';
        const link = onCreateTrackedLink({
          destinationUrl: product.url,
          sourcePlatform,
          campaignHook: activeTopic,
        });
        trackedUrlOverride = link?.shortUrl || '';
      }
      const res = await generateContentFactoryPost({
        product,
        featureOrPainPoint: activeTopic,
        language,
        format,
        trackedUrlOverride,
      });
      setGenerated({
        ...res,
        feature: activeTopic,
        language,
        format,
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSave = (status = 'Draft') => {
    if (!generated) return;
    onSaveToCalendar({
      id: `cnt-${Date.now()}`,
      productId: product.id,
      feature: generated.feature,
      language: generated.language,
      format: generated.format,
      content: generated.content,
      qa: generated.qa,
      status,
      createdAt: new Date().toISOString(),
    });
    setSavedNotice(status);
  };

  const handleEditGeneratedContent = (newText) => {
    if (!generated) return;
    const det = runDeterministicQaCheck(newText, product);
    setGenerated({
      ...generated,
      content: newText,
      qa: {
        ...generated.qa,
        hasLink: det.hasLink,
        forbiddenFound: det.forbiddenFound,
        passed: det.hasLink && det.forbiddenFound.length === 0 && generated.qa.toneNatural,
      },
    });
  };

  const filteredCalendar = calendarItems.filter((item) =>
    filterStatus === 'All' ? true : item.status === filterStatus
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-indigo-500" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Content Factory Agent
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Generate viral scripts and community posts grounded in{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>
          &apos;s Product Bible with automatic QA Critic verification.
        </p>
      </div>

      <ErrorBanner
        error={error}
        onOpenApiSettings={onOpenApiSettings}
        onDismiss={() => setError(null)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Feature or Pain Point
              </label>
              <button
                type="button"
                onClick={() => setUseCustom((v) => !v)}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {useCustom ? 'Choose from Product Bible' : '+ Custom Pain Point'}
              </button>
            </div>

            {useCustom ? (
              <textarea
                rows={3}
                value={customPainPoint}
                onChange={(e) => setCustomPainPoint(e.target.value)}
                placeholder="e.g., Students wasting 3 hours a night scrolling Reels before exams"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            ) : (
              <select
                value={selectedFeature || features[0] || ''}
                onChange={(e) => setSelectedFeature(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {features.map((f, i) => (
                  <option key={i} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Language
            </label>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    language === lang
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Format
            </label>
            <div className="space-y-2">
              {FORMATS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                    format === fmt
                      ? 'border-indigo-600 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <input
              type="checkbox"
              checked={useClickTracker}
              onChange={(e) => setUseClickTracker(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Use Built-in Click Tracker (<code className="font-mono">/api/go/slug</code>)</span>
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Generating &amp; Running QA...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Generate Content
              </>
            )}
          </button>
        </div>

        {/* Output + QA Critic */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          {!generated ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Ready to draft content for {product.name}
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Select a feature, language, and format on the left. Every draft is automatically
                audited against your DO NOT SAY list.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col space-y-4">
              {/* QA Critic Badge */}
              <div
                className={`rounded-xl border p-3.5 ${
                  generated.qa.passed
                    ? 'border-emerald-500/30 bg-emerald-500/10'
                    : 'border-amber-500/40 bg-amber-500/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {generated.qa.passed ? (
                      <ShieldCheck className="h-4.5 w-4.5 text-emerald-500" />
                    ) : (
                      <ShieldAlert className="h-4.5 w-4.5 text-amber-500" />
                    )}
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                      QA Critic Check: {generated.qa.passed ? 'PASSED' : 'NEEDS REVIEW'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        generated.qa.hasLink
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {generated.qa.hasLink ? '✓ Link Included' : '✕ Missing Link'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        generated.qa.forbiddenFound.length === 0
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {generated.qa.forbiddenFound.length === 0
                        ? '✓ 0 Forbidden Words'
                        : `✕ Caught: ${generated.qa.forbiddenFound.join(', ')}`}
                    </span>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
                      ✓ Natural Tone
                    </span>
                  </div>
                </div>
                {generated.qa.notes && (
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {generated.qa.notes}
                  </p>
                )}
              </div>

              <textarea
                rows={10}
                value={generated.content}
                onChange={(e) => handleEditGeneratedContent(e.target.value)}
                className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(generated.content)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSave('Draft')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" /> Save to Content Calendar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave('Approved')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark as Approved/Posted
                  </button>
                </div>
              </div>

              {savedNotice && (
                <p className="text-right text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Saved to Content Calendar as {savedNotice}.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content Calendar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Content Calendar ({calendarItems.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved scripts and posts for {product.name}
            </p>
          </div>

          <div className="flex gap-1.5">
            {['All', 'Draft', 'Approved', 'Posted'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filterStatus === st
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredCalendar.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No content items in this view yet. Generate a post above and save it!
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredCalendar.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-indigo-600 dark:text-indigo-400">
                        {item.language}
                      </span>
                      <span className="rounded-md bg-slate-200 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.format}
                      </span>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.status === 'Posted'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : item.status === 'Approved'
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {item.content}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.content)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      Copy
                    </button>
                    {item.status !== 'Posted' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStatus(item.id, item.status === 'Draft' ? 'Approved' : 'Posted')
                        }
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
                      >
                        {item.status === 'Draft' ? 'Approve' : 'Mark Posted'}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                    aria-label="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
