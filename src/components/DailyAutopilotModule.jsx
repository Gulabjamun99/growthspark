import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckSquare,
  Copy,
  Download,
  Film,
  Flame,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
} from 'lucide-react';
import { generateDailyAutopilotPack } from '../services/gemini';
import ErrorBanner from './ErrorBanner';

const LANGUAGES = ['Hinglish', 'English', 'Hindi'];

const DEFAULT_CHECKLIST = [
  { id: 'record', label: 'Record 15–30s phone screen video using Storyboard' },
  { id: 'ig', label: 'Post Instagram Reel + verify Link in Bio' },
  { id: 'yt', label: 'Post YouTube Short + pin Comment with Play Store link' },
  { id: 'wa', label: 'Share PNG Pamphlet & message in 2 WhatsApp / Telegram groups' },
  { id: 'dm', label: 'Send 3 personalized Outreach DMs from CRM' },
];

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(' ');
  let line = '';
  let currY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = `${line}${words[n]} `;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = `${words[n]} `;
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currY);
    currY += lineHeight;
  }
  return currY;
}

function downloadPamphletPng(product, pamphlet) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#1e1b4b');
  grad.addColorStop(1, '#312e81');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Accent glow circle
  ctx.fillStyle = 'rgba(99, 102, 241, 0.18)';
  ctx.beginPath();
  ctx.arc(900, 180, 260, 0, Math.PI * 2);
  ctx.fill();

  // Top badge
  ctx.fillStyle = 'rgba(99, 102, 241, 0.28)';
  ctx.fillRect(80, 85, 360, 52);
  ctx.fillStyle = '#c7d2fe';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillText((product.type || 'ANDROID APP').toUpperCase(), 105, 119);

  // Product Name
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px Inter, sans-serif';
  let y = wrapCanvasText(ctx, product.name, 80, 220, 920, 62);

  // Headline
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 64px Inter, sans-serif';
  y = wrapCanvasText(ctx, pamphlet?.headline || 'Simplify Your Daily Life', 80, y + 40, 920, 76);

  // Subheadline
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '32px Inter, sans-serif';
  y = wrapCanvasText(ctx, pamphlet?.subheadline || product.targetAudience || '', 80, y + 25, 920, 44);

  // Feature bullets card
  const cardTop = Math.max(y + 45, 620);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fillRect(80, cardTop, 920, 390);
  ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(80, cardTop, 920, 390);

  const bullets = (pamphlet?.bullets && pamphlet.bullets.length > 0
    ? pamphlet.bullets
    : (product.coreFeatures || []).slice(0, 3)
  ).slice(0, 3);

  let by = cardTop + 72;
  bullets.forEach((b) => {
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillText('✓', 120, by);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 30px Inter, sans-serif';
    by = wrapCanvasText(ctx, b, 170, by, 790, 40) + 26;
  });

  // CTA Button
  ctx.fillStyle = '#4f46e5';
  ctx.fillRect(80, 1085, 920, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(pamphlet?.cta || 'Download Now', 120, 1144);

  // URL footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = '24px Inter, sans-serif';
  wrapCanvasText(ctx, product.url || '', 80, 1235, 920, 34);

  const link = document.createElement('a');
  link.download = `${product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-pamphlet.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function DailyAutopilotModule({
  product,
  savedDaily,
  onSaveDaily,
  onSaveToCalendar,
  onOpenApiSettings,
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [language, setLanguage] = useState(savedDaily?.pack?.language || 'Hinglish');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [savedCal, setSavedCal] = useState(false);

  const pack = savedDaily?.pack || null;
  const checklist = savedDaily?.checklist || {};

  const handleCopy = async (key, text) => {
    await navigator.clipboard.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const handleRunAutopilot = async () => {
    setLoading(true);
    setError(null);
    setSavedCal(false);
    try {
      const result = await generateDailyAutopilotPack({
        product,
        language,
        dateStr: todayStr,
      });
      onSaveDaily({
        pack: result,
        checklist: savedDaily?.pack?.dateStr === todayStr ? checklist : {},
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleCheck = (id) => {
    onSaveDaily({
      pack,
      checklist: {
        ...checklist,
        [id]: !checklist[id],
      },
    });
  };

  const handleSaveScriptToCalendar = () => {
    if (!pack?.videoPack?.fullScript) return;
    onSaveToCalendar({
      id: `cnt-${Date.now()}`,
      productId: product.id,
      feature: pack.dailyTheme || 'Daily Autopilot Reel',
      language: pack.language || language,
      format: '30-sec Reel/Short Script with 3-second hook',
      content: `${pack.videoPack.fullScript}\n\nCaption:\n${pack.videoPack.instagramCaption}`,
      qa: {
        hasLink: pack.qa?.hasLink ?? true,
        forbiddenFound: pack.qa?.forbiddenFound || [],
        toneNatural: true,
        passed: pack.qa?.passed ?? true,
        notes: 'Generated by Daily Autopilot',
      },
      status: 'Approved',
      createdAt: new Date().toISOString(),
    });
    setSavedCal(true);
  };

  const completedCount = DEFAULT_CHECKLIST.filter((c) => checklist[c.id]).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-amber-500" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Daily Autopilot &amp; Reach Studio
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            1-Click daily competitor research, 30-sec video storyboard, Instagram/YouTube captions,
            and downloadable PNG pamphlet for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={loading}
            onClick={handleRunAutopilot}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Running Growth Team...
              </>
            ) : pack ? (
              <>
                <RefreshCw className="h-4 w-4" /> Regenerate Today&apos;s Pack
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Run Today&apos;s Growth Team ({todayStr})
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

      {!pack ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            Your Daily Growth Team is Ready
          </h2>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Click <strong>Run Today&apos;s Growth Team</strong> above. In one click, AI will
            research today&apos;s competitor pain point, write your 30-sec Reel/Short storyboard,
            prepare YouTube &amp; Instagram captions, and build a downloadable PNG Pamphlet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left 7 cols: Research + Video Storyboard + Distribution */}
          <div className="space-y-6 xl:col-span-7">
            {/* Competitor Research */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4.5 w-4.5 text-rose-500" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Today&apos;s Angle: {pack.dailyTheme}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />{' '}
                  {pack.qa?.passed ? 'Guardrails Passed' : 'Review Guardrails'}
                </span>
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                Competitor Pain Point: {pack.competitorResearch?.painPoint}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {pack.competitorResearch?.whyItConverts}
              </p>
            </div>

            {/* 30-Sec Video Storyboard */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Film className="h-4.5 w-4.5 text-indigo-500" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    30-Sec Reel / YouTube Short Storyboard
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('script', pack.videoPack?.fullScript)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {copiedKey === 'script' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === 'script' ? 'Copied' : 'Copy Script'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveScriptToCalendar}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    {savedCal ? 'Saved!' : 'Save to Calendar'}
                  </button>
                </div>
              </div>

              <div className="mb-3 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                <strong>3-Sec Hook:</strong> &ldquo;{pack.videoPack?.hook3Sec}&rdquo;
              </div>

              <div className="space-y-2.5">
                {(pack.videoPack?.storyboard || []).map((scene, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center justify-between font-semibold text-indigo-600 dark:text-indigo-400">
                      <span>{scene.time}</span>
                      <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[11px]">
                        Text: {scene.textOverlay}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      <strong>Visual:</strong> {scene.visual}
                    </p>
                    <p className="mt-0.5 text-slate-900 dark:text-slate-200">
                      <strong>Voiceover:</strong> &ldquo;{scene.voiceover}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Social Captions & YouTube Pinned Comment */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Instagram &amp; YouTube Max-Reach Copy
              </h2>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                  <span>YouTube Shorts Title</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('yttitle', pack.videoPack?.youtubeTitle)}
                    className="text-indigo-600 dark:text-indigo-400"
                  >
                    {copiedKey === 'yttitle' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                  {pack.videoPack?.youtubeTitle}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                  <span>YouTube Pinned Comment (With Link)</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('ytpin', pack.videoPack?.youtubePinnedComment)}
                    className="text-indigo-600 dark:text-indigo-400"
                  >
                    {copiedKey === 'ytpin' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  {pack.videoPack?.youtubePinnedComment}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                  <span>Instagram Caption &amp; Hashtags</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('igcap', pack.videoPack?.instagramCaption)}
                    className="text-indigo-600 dark:text-indigo-400"
                  >
                    {copiedKey === 'igcap' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300">
                  {pack.videoPack?.instagramCaption}
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Pamphlet PNG + WhatsApp + Daily Checklist */}
          <div className="space-y-6 xl:col-span-5">
            {/* Downloadable Pamphlet */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Instant Pamphlet / Poster
                </h2>
                <button
                  type="button"
                  onClick={() => downloadPamphletPng(product, pack.pamphletCopy)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" /> Download PNG
                </button>
              </div>

              {/* Live Visual Flyer Preview */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 p-5 text-white shadow-inner">
                <span className="inline-block rounded-md bg-indigo-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                  {product.type || 'App'}
                </span>
                <p className="mt-2 text-lg font-bold">{product.name}</p>
                <p className="mt-1 text-xl font-extrabold leading-snug text-amber-400">
                  {pack.pamphletCopy?.headline}
                </p>
                <p className="mt-1.5 text-xs text-slate-300">{pack.pamphletCopy?.subheadline}</p>
                <div className="mt-4 space-y-1.5 rounded-xl border border-indigo-400/30 bg-white/5 p-3 text-xs">
                  {(pack.pamphletCopy?.bullets || []).map((b, i) => (
                    <p key={i} className="flex items-start gap-2">
                      <span className="font-bold text-emerald-400">✓</span>
                      <span>{b}</span>
                    </p>
                  ))}
                </div>
                <div className="mt-4 rounded-xl bg-indigo-600 py-2 text-center text-xs font-bold">
                  {pack.pamphletCopy?.cta || 'Download Free'}
                </div>
              </div>
            </div>

            {/* WhatsApp / Telegram Message */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4.5 w-4.5 text-emerald-500" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    WhatsApp / Telegram Post
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('wa', pack.whatsappMessage)}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {copiedKey === 'wa' ? 'Copied!' : 'Copy Message'}
                </button>
              </div>
              <p className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                {pack.whatsappMessage}
              </p>
            </div>

            {/* Daily Max-Reach Checklist */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Daily Max-Reach Checklist
                </h2>
                <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {completedCount}/{DEFAULT_CHECKLIST.length} Done
                </span>
              </div>
              <div className="space-y-2">
                {DEFAULT_CHECKLIST.map((item) => {
                  const checked = Boolean(checklist[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleCheck(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        checked
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 line-through dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
