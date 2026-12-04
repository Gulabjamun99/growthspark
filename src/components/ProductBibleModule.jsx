import { useRef, useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  CheckCircle2,
  Eye,
  ImagePlus,
  Plus,
  Save,
  ShieldAlert,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { buildProductBibleSystemPrompt } from '../services/gemini';

export default function ProductBibleModule({
  product,
  canDelete,
  onSaveProduct,
  onDeleteProduct,
}) {
  const [form, setForm] = useState(() => ({
    ...product,
    logoUrl: product.logoUrl || '',
    logoDataUrl: product.logoDataUrl || '',
    screenshotUrls: product.screenshotUrls || [],
    screenshotDataUrls: product.screenshotDataUrls || [],
    coreFeatures: product.coreFeatures || [],
    competitors: [
      product.competitors?.[0] || '',
      product.competitors?.[1] || '',
      product.competitors?.[2] || '',
    ],
    doNotSay: product.doNotSay || [],
  }));
  const [newFeature, setNewFeature] = useState('');
  const [newForbidden, setNewForbidden] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const logoInputRef = useRef(null);
  const screenInputRef = useRef(null);

  const handleUploadLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoDataUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadScreenshot = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        screenshotDataUrls: [...(prev.screenshotDataUrls || []), String(reader.result || '')].slice(0, 3),
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddFeature = () => {
    const val = newFeature.trim();
    if (!val) return;
    setForm((prev) => ({
      ...prev,
      coreFeatures: [...prev.coreFeatures, val],
    }));
    setNewFeature('');
  };

  const handleRemoveFeature = (idx) => {
    setForm((prev) => ({
      ...prev,
      coreFeatures: prev.coreFeatures.filter((_, i) => i !== idx),
    }));
  };

  const handleAddForbidden = () => {
    const val = newForbidden.trim();
    if (!val) return;
    if (form.doNotSay.some((w) => w.toLowerCase() === val.toLowerCase())) {
      setNewForbidden('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      doNotSay: [...prev.doNotSay, val],
    }));
    setNewForbidden('');
  };

  const handleRemoveForbidden = (idx) => {
    setForm((prev) => ({
      ...prev,
      doNotSay: prev.doNotSay.filter((_, i) => i !== idx),
    }));
  };

  const handleCompetitorChange = (idx, value) => {
    setForm((prev) => {
      const next = [...(prev.competitors || ['', '', ''])];
      next[idx] = value;
      return { ...prev, competitors: next };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveProduct({
      ...form,
      name: form.name.trim() || 'Untitled Product',
      competitors: form.competitors.map((c) => c.trim()).filter(Boolean),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-500" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Product Bible &amp; Guardrails
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Single Source of Truth injected into every AI agent&apos;s system prompt so it never
            hallucinates features or breaks compliance rules.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPromptPreview((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPromptPreview ? 'Hide System Prompt' : 'Preview System Prompt'}
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={() => onDeleteProduct(product.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Product
            </button>
          )}
        </div>
      </div>

      {showPromptPreview && (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/5 p-4 dark:bg-indigo-950/25">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Live System Prompt Injected Into All Agents
          </p>
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-3.5 font-mono text-xs text-slate-200">
            {buildProductBibleSystemPrompt(form)}
          </pre>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Core Product Info */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Core Identity
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Platform / Type
                </label>
                <select
                  value={form.type || 'Android App'}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Android App">Android App</option>
                  <option value="Website / SaaS">Website / SaaS</option>
                  <option value="iOS App">iOS App</option>
                  <option value="Chrome Extension">Chrome Extension</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Play Store / Website URL
              </label>
              <input
                type="url"
                value={form.url || ''}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://play.google.com/store/apps/details?id=..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Audience
              </label>
              <textarea
                rows={2}
                value={form.targetAudience || ''}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                placeholder="Who is your ideal user? Demographics, pain points, region..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Pricing / Monetization Model
              </label>
              <input
                type="text"
                value={form.pricingModel || ''}
                onChange={(e) => setForm({ ...form, pricingModel: e.target.value })}
                placeholder="e.g., Freemium + ₹99/mo Pro + AdMob banner"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* Brand Assets: Real Logo & App Screenshots */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Brand Assets (Original Logo &amp; App Screenshots)
            </h2>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Used directly inside Pamphlets &amp; Video Storyboards so nothing looks fake. Local
              uploads stay in browser <code className="font-mono">localStorage</code> only (zero DB
              binary storage).
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Company / App Logo
                  </span>
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                  >
                    <ImagePlus className="h-3 w-3" /> Upload Logo
                  </button>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadLogo}
                    className="hidden"
                  />
                </div>
                <input
                  type="url"
                  value={form.logoUrl || ''}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  placeholder="Or paste Logo Image URL..."
                  className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                {(form.logoDataUrl || form.logoUrl) && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <img
                      src={form.logoDataUrl || form.logoUrl}
                      alt="Logo preview"
                      className="h-10 w-10 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, logoDataUrl: '', logoUrl: '' })}
                      className="text-[11px] font-medium text-rose-500 hover:underline"
                    >
                      Remove Logo
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    App Screenshots (Max 3)
                  </span>
                  <button
                    type="button"
                    onClick={() => screenInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                  >
                    <Smartphone className="h-3 w-3" /> Upload Screen
                  </button>
                  <input
                    ref={screenInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadScreenshot}
                    className="hidden"
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(form.screenshotDataUrls || []).map((src, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={src}
                        alt={`Screenshot ${idx + 1}`}
                        className="h-16 w-10 rounded-lg border border-slate-300 object-cover dark:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            screenshotDataUrls: prev.screenshotDataUrls.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 p-0.5 text-white"
                        aria-label="Remove screenshot"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Core Features */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Core Features (Bullet List)
            </h2>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Agents can only pitch features listed here.
            </p>

            <div className="space-y-2">
              {form.coreFeatures.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    {feat}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(idx)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-slate-800"
                    aria-label="Remove feature"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddFeature();
                  }
                }}
                placeholder="Add a verified feature..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddFeature}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Right column: Competitors & DO NOT SAY Guardrails */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Top 3 Competitors
            </h2>
            <div className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div key={idx}>
                  <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                    Competitor #{idx + 1}
                  </label>
                  <input
                    type="text"
                    value={form.competitors?.[idx] || ''}
                    onChange={(e) => handleCompetitorChange(idx, e.target.value)}
                    placeholder={`Competitor ${idx + 1} name`}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 shadow-sm dark:bg-rose-950/15 sm:p-6">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Strict Guardrails (&quot;DO NOT SAY&quot;)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Forbidden words, fake claims, or promises. QA Critic will flag any output containing
              these terms.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {form.doNotSay.map((term, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-3 py-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  <AlertOctagon className="h-3 w-3" />
                  {term}
                  <button
                    type="button"
                    onClick={() => handleRemoveForbidden(idx)}
                    className="ml-0.5 rounded-full hover:text-rose-900 dark:hover:text-white"
                    aria-label={`Remove ${term}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newForbidden}
                onChange={(e) => setNewForbidden(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddForbidden();
                  }
                }}
                placeholder="e.g., 100% guaranteed"
                className="flex-1 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-rose-900/60 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddForbidden}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
          >
            {savedBanner ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Product Bible Saved!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save Product Bible
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
