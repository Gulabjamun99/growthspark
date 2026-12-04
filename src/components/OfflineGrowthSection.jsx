import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Loader2,
  MapPin,
  QrCode,
  Sparkles,
  Store,
} from 'lucide-react';
import { generateGmbOfferPack } from '../services/gemini';

export default function OfflineGrowthSection({
  product,
  language,
  onCreateTrackedLink,
  onError,
}) {
  const [waNumber, setWaNumber] = useState('91');
  const [qrMessage, setQrMessage] = useState(
    `Hi! I saw your offer for ${product.name} and want to know more.`
  );
  const [utmSource, setUtmSource] = useState('offline_pamphlet');
  const [trackedShortUrl, setTrackedShortUrl] = useState('');
  const qrCanvasRef = useRef(null);

  const [offerTopic, setOfferTopic] = useState('Weekend / Festival Special');
  const [gmbLoading, setGmbLoading] = useState(false);
  const [gmbResult, setGmbResult] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const cleanPhone = waNumber.replace(/[^\d]/g, '');
  const fullWaText = `${qrMessage.trim()} [src:${utmSource.trim() || 'qr'}]`;
  const rawDestinationUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(fullWaText)}`
    : `${product.url || 'https://play.google.com'}?utm_source=${encodeURIComponent(
        utmSource.trim() || 'offline_qr'
      )}`;
  const trackableUrl = trackedShortUrl || rawDestinationUrl;

  const handleCreateQrTrackedLink = () => {
    if (!onCreateTrackedLink) return;
    const link = onCreateTrackedLink({
      destinationUrl: rawDestinationUrl,
      sourcePlatform: 'offline_qr',
      campaignHook: `QR: ${utmSource.trim() || 'offline_pamphlet'}`,
    });
    if (link?.shortUrl) {
      setTrackedShortUrl(link.shortUrl);
    }
  };

  useEffect(() => {
    if (!qrCanvasRef.current) return;
    QRCode.toCanvas(
      qrCanvasRef.current,
      trackableUrl,
      {
        width: 190,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      },
      () => {}
    );
  }, [trackableUrl]);

  const handleDownloadQr = () => {
    if (!qrCanvasRef.current) return;
    const link = document.createElement('a');
    link.download = `${product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${
      utmSource || 'qr'
    }.png`;
    link.href = qrCanvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handleCopy = async (key, text) => {
    await navigator.clipboard.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1600);
  };

  const handleGenerateGmb = async () => {
    setGmbLoading(true);
    try {
      const res = await generateGmbOfferPack({ product, offerTopic, language });
      setGmbResult(res);
    } catch (err) {
      if (onError) onError(err);
    } finally {
      setGmbLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Store className="h-5 w-5 text-emerald-500" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Offline Growth: Trackable QR &amp; GMB Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate WhatsApp-linked QR codes for printed pamphlets &amp; weekly Google Business
              Profile offers.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Trackable QR Code Generator */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 lg:col-span-6">
          <div className="mb-3 flex items-center gap-2">
            <QrCode className="h-4 w-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Trackable QR Code Generator
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="space-y-3 sm:col-span-7">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  WhatsApp Number (with country code)
                </label>
                <input
                  type="text"
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  placeholder="919876543210"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  UTM / Source Tag
                </label>
                <input
                  type="text"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  placeholder="offline_pamphlet"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Pre-filled Customer Message
                </label>
                <textarea
                  rows={2}
                  value={qrMessage}
                  onChange={(e) => setQrMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:col-span-5">
              <canvas ref={qrCanvasRef} className="rounded-lg" />
              <button
                type="button"
                onClick={handleDownloadQr}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" /> Download QR PNG
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900">
            <span className="truncate font-mono text-slate-500 dark:text-slate-400">
              {trackableUrl}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              {onCreateTrackedLink && (
                <button
                  type="button"
                  onClick={handleCreateQrTrackedLink}
                  className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {trackedShortUrl ? 'Tracked ✓' : 'Track Clicks'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCopy('qrurl', trackableUrl)}
                className="font-semibold text-indigo-600 dark:text-indigo-400"
              >
                {copiedKey === 'qrurl' ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>

        {/* Google Business Profile (GMB) Weekly Offer Generator */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                GMB Weekly Offer &amp; Festival Broadcast
              </h3>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={offerTopic}
              onChange={(e) => setOfferTopic(e.target.value)}
              placeholder="e.g., Diwali Special / Free Setup Week"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              disabled={gmbLoading}
              onClick={handleGenerateGmb}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {gmbLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Generate
            </button>
          </div>

          {!gmbResult ? (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Enter an offer or festival occasion and click <strong>Generate</strong> to create a
              Google Maps post + WhatsApp broadcast.
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-indigo-500">
                    Google Maps Offer: {gmbResult.gmbOfferTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('gmb', `${gmbResult.gmbOfferTitle}\n\n${gmbResult.gmbPostBody}`)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400"
                  >
                    {copiedKey === 'gmb' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === 'gmb' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300">
                  {gmbResult.gmbPostBody}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-emerald-500">
                    Festival WhatsApp Broadcast
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('fest', gmbResult.festivalWhatsappBroadcast)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400"
                  >
                    {copiedKey === 'fest' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === 'fest' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300">
                  {gmbResult.festivalWhatsappBroadcast}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
