import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CalendarPlus,
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  Film,
  Flame,
  ImagePlus,
  Loader2,
  MessageCircle,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  Video,
} from 'lucide-react';
import { generateDailyAutopilotPack } from '../services/gemini';
import ErrorBanner from './ErrorBanner';
import OfflineGrowthSection from './OfflineGrowthSection';

const LANGUAGES = ['Hinglish', 'English', 'Hindi'];

const PAMPHLET_THEMES = {
  indigo: {
    name: 'Modern Indigo',
    bg1: '#0f172a',
    bg2: '#1e1b4b',
    bg3: '#312e81',
    accent: '#fbbf24',
    text: '#ffffff',
    subtext: '#cbd5e1',
    cardBg: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(129,140,248,0.4)',
    check: '#34d399',
    ctaBg: '#4f46e5',
    ctaText: '#ffffff',
    previewClass: 'from-slate-900 via-indigo-950 to-indigo-900 text-white',
  },
  emerald: {
    name: 'Royal Emerald',
    bg1: '#022c22',
    bg2: '#064e3b',
    bg3: '#065f46',
    accent: '#fde047',
    text: '#ffffff',
    subtext: '#d1fae5',
    cardBg: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(52,211,153,0.4)',
    check: '#6ee7b7',
    ctaBg: '#10b981',
    ctaText: '#022c22',
    previewClass: 'from-emerald-950 via-emerald-900 to-teal-900 text-white',
  },
  saffron: {
    name: 'Festive Gold',
    bg1: '#451a03',
    bg2: '#78350f',
    bg3: '#92400e',
    accent: '#fef08a',
    text: '#ffffff',
    subtext: '#fde68a',
    cardBg: 'rgba(255,255,255,0.1)',
    cardBorder: 'rgba(251,191,36,0.45)',
    check: '#fde047',
    ctaBg: '#f59e0b',
    ctaText: '#451a03',
    previewClass: 'from-amber-950 via-amber-900 to-orange-900 text-white',
  },
  clean: {
    name: 'Clean Fintech',
    bg1: '#f8fafc',
    bg2: '#eef2ff',
    bg3: '#e0e7ff',
    accent: '#4338ca',
    text: '#0f172a',
    subtext: '#475569',
    cardBg: 'rgba(255,255,255,0.92)',
    cardBorder: 'rgba(99,102,241,0.3)',
    check: '#059669',
    ctaBg: '#0f172a',
    ctaText: '#ffffff',
    previewClass: 'from-slate-50 via-indigo-50 to-indigo-100 text-slate-900',
  },
  coral: {
    name: 'Warm Sunset Coral',
    bg1: '#4c0519',
    bg2: '#881337',
    bg3: '#be123c',
    accent: '#fde047',
    text: '#ffffff',
    subtext: '#ffe4e6',
    cardBg: 'rgba(255,255,255,0.1)',
    cardBorder: 'rgba(253,164,175,0.45)',
    check: '#6ee7b7',
    ctaBg: '#f43f5e',
    ctaText: '#ffffff',
    previewClass: 'from-rose-950 via-rose-900 to-pink-800 text-white',
  },
  cream: {
    name: 'Warm Cream & Ink',
    bg1: '#fffbeb',
    bg2: '#fef3c7',
    bg3: '#fde68a',
    accent: '#b45309',
    text: '#1c1917',
    subtext: '#57534e',
    cardBg: 'rgba(255,255,255,0.92)',
    cardBorder: 'rgba(217,119,6,0.35)',
    check: '#059669',
    ctaBg: '#1c1917',
    ctaText: '#ffffff',
    previewClass: 'from-amber-50 via-orange-50 to-amber-100 text-stone-900',
  },
};

const DEFAULT_CHECKLIST = [
  { id: 'record1', label: 'Create Video 1 (Phone Screen Recording or Google Veo/Flow)' },
  { id: 'record2', label: 'Create Video 2 & schedule for evening slot' },
  { id: 'ig', label: 'Post Instagram Reel + verify Play Store Link in Bio' },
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
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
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

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function downloadPamphletPng(product, pamphlet, themeKey, logoDataUrl, screenshotSrc) {
  const theme = PAMPHLET_THEMES[themeKey] || PAMPHLET_THEMES.indigo;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, theme.bg1);
  grad.addColorStop(0.55, theme.bg2);
  grad.addColorStop(1, theme.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Decorative circles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.arc(930, 160, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(140, 1220, 200, 0, Math.PI * 2);
  ctx.fill();

  // Header: Logo + Product Name + Badge
  if (logoDataUrl) {
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.save();
        drawRoundedRect(ctx, 80, 80, 110, 110, 24);
        ctx.clip();
        ctx.drawImage(img, 80, 80, 110, 110);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = logoDataUrl;
    });
  } else {
    ctx.fillStyle = theme.ctaBg;
    drawRoundedRect(ctx, 80, 80, 110, 110, 24);
    ctx.fill();
    ctx.fillStyle = theme.ctaText;
    ctx.font = 'bold 46px Inter, sans-serif';
    const initials = (product.name || 'AP')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    ctx.fillText(initials || 'AP', 103, 152);
  }

  ctx.fillStyle = theme.text;
  ctx.font = 'bold 44px Inter, sans-serif';
  ctx.fillText(product.name.slice(0, 28), 215, 132);

  ctx.fillStyle = theme.subtext;
  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillText((pamphlet?.badge || product.type || 'ANDROID APP').toUpperCase(), 215, 174);

  // Headline
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 64px Inter, sans-serif';
  let y = wrapCanvasText(
    ctx,
    pamphlet?.headline || 'Simplify Your Daily Expenses',
    80,
    290,
    920,
    78
  );

  // Subheadline
  ctx.fillStyle = theme.subtext;
  ctx.font = '32px Inter, sans-serif';
  y = wrapCanvasText(
    ctx,
    pamphlet?.subheadline || product.targetAudience || '',
    80,
    y + 24,
    920,
    44
  );

  // Feature card (narrower if real app screenshot mockup is rendered on the right)
  const cardTop = Math.max(y + 42, 600);
  const hasScreen = Boolean(screenshotSrc);
  const cardWidth = hasScreen ? 580 : 920;
  ctx.fillStyle = theme.cardBg;
  drawRoundedRect(ctx, 80, cardTop, cardWidth, 430, 28);
  ctx.fill();
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const bullets = (pamphlet?.bullets && pamphlet.bullets.length > 0
    ? pamphlet.bullets
    : (product.coreFeatures || []).slice(0, 3)
  ).slice(0, 3);

  let by = cardTop + 74;
  bullets.forEach((b) => {
    ctx.fillStyle = theme.check;
    ctx.font = 'bold 30px Inter, sans-serif';
    ctx.fillText('✓', 114, by);
    ctx.fillStyle = theme.text;
    ctx.font = hasScreen ? '600 26px Inter, sans-serif' : '600 30px Inter, sans-serif';
    by = wrapCanvasText(ctx, b, 156, by, cardWidth - 105, 36) + 26;
  });

  // Real App Screenshot Phone Mockup on right if available
  if (hasScreen) {
    const px = 695;
    const py = cardTop - 15;
    const pw = 305;
    const ph = 460;
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, px, py, pw, ph, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.stroke();

    await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        drawRoundedRect(ctx, px + 12, py + 14, pw - 24, ph - 28, 22);
        ctx.clip();
        ctx.drawImage(img, px + 12, py + 14, pw - 24, ph - 28);
        ctx.restore();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = screenshotSrc;
    });
  }

  // Google Play CTA Pill + Scan-to-Download QR Code
  ctx.fillStyle = '#09090b';
  drawRoundedRect(ctx, 80, 1085, 500, 122, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Play triangle icon
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.moveTo(122, 1124);
  ctx.lineTo(122, 1168);
  ctx.lineTo(162, 1146);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.fillText('GET IT ON', 185, 1132);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px Inter, sans-serif';
  ctx.fillText('Google Play', 185, 1174);

  // Middle CTA Pill
  ctx.fillStyle = theme.ctaBg;
  drawRoundedRect(ctx, 598, 1085, 222, 122, 22);
  ctx.fill();
  ctx.fillStyle = theme.ctaText;
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText('100% FREE', 626, 1138);
  ctx.font = '600 21px Inter, sans-serif';
  ctx.fillText('Scan & Install', 626, 1174);

  // Scannable App Download QR Code on bottom-right
  const qrTarget = (product.url || 'https://play.google.com').trim();
  try {
    const qrDataUrl = await QRCode.toDataURL(qrTarget, {
      width: 140,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, 840, 1072, 160, 160, 18);
    ctx.fill();
    await new Promise((resolve) => {
      const qrImg = new Image();
      qrImg.onload = () => {
        ctx.drawImage(qrImg, 850, 1078, 140, 140);
        resolve();
      };
      qrImg.onerror = () => resolve();
      qrImg.src = qrDataUrl;
    });
  } catch {
    // ignore QR fallback
  }

  // URL Footer
  ctx.fillStyle = theme.subtext;
  ctx.font = '20px Inter, sans-serif';
  wrapCanvasText(ctx, qrTarget, 80, 1265, 740, 28);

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
  onCreateTrackedLink,
  onSaveProductLogo,
  onOpenApiSettings,
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [language, setLanguage] = useState(savedDaily?.pack?.language || 'Hinglish');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [savedCalIdx, setSavedCalIdx] = useState(null);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [activePamphletIdx, setActivePamphletIdx] = useState(0);
  const [pamphletTheme, setPamphletTheme] = useState('indigo');
  const [pamphletQrUrl, setPamphletQrUrl] = useState('');
  const logoInputRef = useRef(null);

  useEffect(() => {
    const target = (product.url || 'https://play.google.com').trim();
    QRCode.toDataURL(target, {
      width: 110,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((u) => setPamphletQrUrl(u))
      .catch(() => {});
  }, [product.url]);

  const pack = savedDaily?.pack || null;
  const checklist = savedDaily?.checklist || {};
  const logoDataUrl = savedDaily?.logoDataUrl || product.logoDataUrl || product.logoUrl || '';
  const screenshotSrc =
    product.screenshotDataUrls?.[0] || product.screenshotUrls?.[0] || '';

  // Support both new videoPacks array and legacy single videoPack
  const videoList = pack?.videoPacks?.length
    ? pack.videoPacks
    : pack?.videoPack
    ? [{ label: 'Video 1', ...pack.videoPack }]
    : [];

  const pamphletList = pack?.pamphlets?.length
    ? pack.pamphlets
    : pack?.pamphletCopy
    ? [{ badge: 'FEATURED', ...pack.pamphletCopy }]
    : [];

  const activeVideo = videoList[activeVideoIdx] || videoList[0] || null;
  const activePamphlet = pamphletList[activePamphletIdx] || pamphletList[0] || null;
  const activeTheme = PAMPHLET_THEMES[pamphletTheme] || PAMPHLET_THEMES.indigo;

  const handleCopy = async (key, text) => {
    await navigator.clipboard.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (onSaveProductLogo) {
        onSaveProductLogo(dataUrl);
      }
      onSaveDaily({
        ...savedDaily,
        pack,
        checklist,
        logoDataUrl: dataUrl,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRunAutopilot = async () => {
    setLoading(true);
    setError(null);
    setSavedCalIdx(null);
    try {
      let trackedUrlOverride = '';
      if (product.url && onCreateTrackedLink) {
        const link = onCreateTrackedLink({
          destinationUrl: product.url,
          sourcePlatform: 'instagram',
          campaignHook: `Daily Autopilot ${todayStr}`,
        });
        trackedUrlOverride = link?.shortUrl || '';
      }
      const result = await generateDailyAutopilotPack({
        product,
        language,
        dateStr: todayStr,
        trackedUrlOverride,
      });
      onSaveDaily({
        ...savedDaily,
        pack: result,
        checklist: savedDaily?.pack?.dateStr === todayStr ? checklist : {},
      });
      setActiveVideoIdx(0);
      setActivePamphletIdx(0);
      if (result?.pamphlets?.[0]?.recommendedTheme && PAMPHLET_THEMES[result.pamphlets[0].recommendedTheme]) {
        setPamphletTheme(result.pamphlets[0].recommendedTheme);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleCheck = (id) => {
    onSaveDaily({
      ...savedDaily,
      pack,
      checklist: {
        ...checklist,
        [id]: !checklist[id],
      },
    });
  };

  const handleSaveScriptToCalendar = (video, idx) => {
    if (!video?.fullScript) return;
    onSaveToCalendar({
      id: `cnt-${Date.now()}`,
      productId: product.id,
      feature: video.painPoint || pack.dailyTheme || 'Daily Autopilot Reel',
      language: pack.language || language,
      format: '30-sec Reel/Short Script with 3-second hook',
      content: `${video.fullScript}\n\nCaption:\n${video.instagramCaption || ''}`,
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
    setSavedCalIdx(idx);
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
            Generates <strong>2 daily problem-focused videos</strong> (with Google Veo/Flow
            prompts) + <strong>2 designer pamphlets</strong> with Google Play CTA for{' '}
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
                <Loader2 className="h-4 w-4 animate-spin" /> Generating 2 Videos &amp; Flyers...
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
            Click <strong>Run Today&apos;s Growth Team</strong> above to generate 2 daily
            problem-solving Video Storyboards + Google Veo/Flow Prompts + 2 Designer PNG Pamphlets
            with your Logo &amp; Google Play CTA.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left 7 cols: Research + 2 Video Packs + Social Copy */}
          <div className="space-y-6 xl:col-span-7">
            {/* Competitor Research */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4.5 w-4.5 text-rose-500" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Today&apos;s Research: {pack.dailyTheme}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />{' '}
                  {pack.qa?.passed ? 'Guardrails Passed' : 'Review Guardrails'}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                Primary Pain Point: {pack.competitorResearch?.painPoint}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {pack.competitorResearch?.whyItConverts}
              </p>
            </div>

            {/* Video Switcher + Storyboard + Google Veo Prompt */}
            {activeVideo && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Film className="h-4.5 w-4.5 text-indigo-500" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Daily Video Packs ({videoList.length})
                    </h2>
                  </div>

                  <div className="flex gap-1.5">
                    {videoList.map((v, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveVideoIdx(idx)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          activeVideoIdx === idx
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        Video {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                {activeVideo.painPoint && (
                  <p className="mb-3 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    Angle: {activeVideo.painPoint}
                  </p>
                )}

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <span>
                    <strong>3-Sec Hook:</strong> &ldquo;{activeVideo.hook3Sec}&rdquo;
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(`script-${activeVideoIdx}`, activeVideo.fullScript)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {copiedKey === `script-${activeVideoIdx}` ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedKey === `script-${activeVideoIdx}` ? 'Copied' : 'Copy Script'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveScriptToCalendar(activeVideo, activeVideoIdx)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      <CalendarPlus className="h-3 w-3" />
                      {savedCalIdx === activeVideoIdx ? 'Saved!' : 'Save'}
                    </button>
                  </div>
                </div>

                {/* Google Veo / Flow Prompt */}
                {activeVideo.googleVeoPrompt && (
                  <div className="mb-4 rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300">
                        <Video className="h-3.5 w-3.5" /> Google Veo / Flow AI Video Prompt
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(`veo-${activeVideoIdx}`, activeVideo.googleVeoPrompt)
                          }
                          className="rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-500"
                        >
                          {copiedKey === `veo-${activeVideoIdx}` ? 'Copied Prompt!' : 'Copy Prompt'}
                        </button>
                        <a
                          href="https://labs.google/fx/tools/flow"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:underline dark:text-violet-300"
                        >
                          Open Google Flow <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {activeVideo.googleVeoPrompt}
                    </p>
                  </div>
                )}

                <div className="space-y-2.5">
                  {(activeVideo.storyboard || []).map((scene, idx) => (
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
            )}

            {/* Social Captions & YouTube Pinned Comment */}
            {activeVideo && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Instagram &amp; YouTube Copy (Video {activeVideoIdx + 1})
                </h2>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                    <span>YouTube Shorts Title</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('yttitle', activeVideo.youtubeTitle)}
                      className="text-indigo-600 dark:text-indigo-400"
                    >
                      {copiedKey === 'yttitle' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                    {activeVideo.youtubeTitle}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                    <span>YouTube Pinned Comment (With Link)</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('ytpin', activeVideo.youtubePinnedComment)}
                      className="text-indigo-600 dark:text-indigo-400"
                    >
                      {copiedKey === 'ytpin' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                    {activeVideo.youtubePinnedComment}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-slate-500">
                    <span>Instagram Caption &amp; Hashtags</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('igcap', activeVideo.instagramCaption)}
                      className="text-indigo-600 dark:text-indigo-400"
                    >
                      {copiedKey === 'igcap' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300">
                    {activeVideo.instagramCaption}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: Designer Pamphlet Studio + WhatsApp + Checklist */}
          <div className="space-y-6 xl:col-span-5">
            {activePamphlet && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Designer Pamphlet Studio
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {logoDataUrl ? 'Change Logo' : 'Upload Logo'}
                    </button>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadPamphletPng(
                          product,
                          activePamphlet,
                          pamphletTheme,
                          logoDataUrl,
                          screenshotSrc
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PNG
                    </button>
                  </div>
                </div>

                {/* Problem Selector & Theme Picker */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {pamphletList.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePamphletIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          activePamphletIdx === idx
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        Problem {idx + 1}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-1">
                    {Object.entries(PAMPHLET_THEMES).map(([key, t]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPamphletTheme(key)}
                        title={t.name}
                        className={`h-5 w-5 rounded-full border-2 transition ${
                          pamphletTheme === key
                            ? 'scale-110 border-indigo-500'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                        style={{ backgroundColor: t.bg2 }}
                      />
                    ))}
                  </div>
                </div>

                {/* Live Visual Flyer Preview */}
                <div
                  className={`rounded-2xl bg-gradient-to-br p-5 shadow-inner ${activeTheme.previewClass}`}
                >
                  <div className="flex items-center gap-3">
                    {logoDataUrl ? (
                      <img
                        src={logoDataUrl}
                        alt={product.name}
                        className="h-11 w-11 rounded-xl object-cover shadow-md"
                      />
                    ) : (
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold shadow-md"
                        style={{
                          backgroundColor: activeTheme.ctaBg,
                          color: activeTheme.ctaText,
                        }}
                      >
                        {(product.name || 'AP')
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((w) => w[0]?.toUpperCase() || '')
                          .join('')}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold leading-tight">{product.name}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                        {activePamphlet.badge || product.type || 'Android App'}
                      </p>
                    </div>
                  </div>

                  <p
                    className="mt-4 text-xl font-extrabold leading-snug"
                    style={{ color: activeTheme.accent }}
                  >
                    {activePamphlet.headline}
                  </p>
                  <p className="mt-1.5 text-xs opacity-85">{activePamphlet.subheadline}</p>

                  {activePamphlet.beforeText && activePamphlet.afterText && (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-lg bg-rose-500/20 px-2.5 py-1.5">
                        <span className="font-bold text-rose-300">Before:</span>{' '}
                        <span className="opacity-90">{activePamphlet.beforeText}</span>
                      </div>
                      <div className="rounded-lg bg-emerald-500/20 px-2.5 py-1.5">
                        <span className="font-bold text-emerald-300">After:</span>{' '}
                        <span className="opacity-90">{activePamphlet.afterText}</span>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex gap-3">
                    <div
                      className="flex-1 space-y-2 rounded-xl border p-3 text-xs"
                      style={{
                        backgroundColor: activeTheme.cardBg,
                        borderColor: activeTheme.cardBorder,
                      }}
                    >
                      {(activePamphlet.bullets || []).map((b, i) => (
                        <p key={i} className="flex items-start gap-2">
                          <span className="font-bold" style={{ color: activeTheme.check }}>
                            ✓
                          </span>
                          <span>{b}</span>
                        </p>
                      ))}
                    </div>

                    {screenshotSrc && (
                      <div className="w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-white/30 bg-zinc-950 p-1 shadow-lg">
                        <img
                          src={screenshotSrc}
                          alt="App Screenshot"
                          className="h-36 w-full rounded-xl object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {/* Google Play Badge + Free CTA + Scan-to-Download QR */}
                  <div className="mt-4 flex items-center gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/20 bg-zinc-950 px-3 py-2 text-white">
                      <Play className="h-4 w-4 fill-emerald-400 text-emerald-400" />
                      <div className="leading-tight">
                        <p className="text-[8px] font-semibold uppercase tracking-wider text-zinc-400">
                          GET IT ON
                        </p>
                        <p className="text-xs font-bold">Google Play</p>
                      </div>
                    </div>
                    <div
                      className="rounded-xl px-3 py-2 text-center text-xs font-bold"
                      style={{
                        backgroundColor: activeTheme.ctaBg,
                        color: activeTheme.ctaText,
                      }}
                    >
                      Scan &amp; Install
                    </div>
                    {pamphletQrUrl && (
                      <div className="shrink-0 rounded-xl bg-white p-1 shadow-md">
                        <img
                          src={pamphletQrUrl}
                          alt="Scan to download app"
                          className="h-11 w-11 rounded-md"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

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

      {/* Offline Growth Studio (Always Available) */}
      <OfflineGrowthSection
        product={product}
        language={language}
        onCreateTrackedLink={onCreateTrackedLink}
        onError={(err) => setError(err)}
      />
    </div>
  );
}
