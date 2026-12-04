import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react';
import { DEFAULT_MODEL } from '../utils/storage';
import { testSupabaseConnection } from '../services/supabase';

const MODELS = [
  { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash (Recommended • Free Tier)' },
  { id: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite (Ultra Fast)' },
  { id: 'gemini-2.5-pro', label: 'gemini-2.5-pro (Deep Reasoning)' },
];

export default function ApiKeyModal({
  onClose,
  settings,
  onSave,
  supabaseSettings,
  onSaveSupabase,
  onMigrateToSupabase,
  onPullFromSupabase,
}) {
  const [activeSection, setActiveSection] = useState('gemini');
  const [apiKey, setApiKey] = useState(settings.apiKey || '');
  const [model, setModel] = useState(settings.model || DEFAULT_MODEL);
  const [showKey, setShowKey] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [sbUrl, setSbUrl] = useState(supabaseSettings?.url || '');
  const [sbAnonKey, setSbAnonKey] = useState(supabaseSettings?.anonKey || '');
  const [sbStatus, setSbStatus] = useState(null);
  const [sbBusy, setSbBusy] = useState(false);

  const handleGeminiSubmit = (e) => {
    e.preventDefault();
    onSave({ apiKey: apiKey.trim(), model });
    setSavedToast(true);
    setTimeout(() => {
      onClose();
    }, 450);
  };

  const handleSaveAndTestSupabase = async (e) => {
    e.preventDefault();
    setSbBusy(true);
    setSbStatus(null);
    try {
      await testSupabaseConnection(sbUrl, sbAnonKey);
      onSaveSupabase({ url: sbUrl.trim(), anonKey: sbAnonKey.trim() });
      setSbStatus({
        ok: true,
        text: 'Connected & saved! Supabase sync is active (with offline localStorage fallback).',
      });
    } catch (err) {
      setSbStatus({
        ok: false,
        text: err.message || 'Connection failed. Check URL, Anon Key, and SQL schema.',
      });
    } finally {
      setSbBusy(false);
    }
  };

  const handleMigrateClick = async () => {
    setSbBusy(true);
    setSbStatus(null);
    try {
      await testSupabaseConnection(sbUrl, sbAnonKey);
      onSaveSupabase({ url: sbUrl.trim(), anonKey: sbAnonKey.trim() });
      const counts = await onMigrateToSupabase();
      setSbStatus({
        ok: true,
        text: `Migrated ${counts.products} product(s), ${counts.contentCalendar} post(s), ${counts.leads} lead(s), and ${counts.analytics} analytics row(s) to Supabase!`,
      });
    } catch (err) {
      setSbStatus({ ok: false, text: err.message || 'Migration failed.' });
    } finally {
      setSbBusy(false);
    }
  };

  const handlePullClick = async () => {
    setSbBusy(true);
    setSbStatus(null);
    try {
      await testSupabaseConnection(sbUrl, sbAnonKey);
      onSaveSupabase({ url: sbUrl.trim(), anonKey: sbAnonKey.trim() });
      await onPullFromSupabase();
      setSbStatus({ ok: true, text: 'Pulled latest data from Supabase into app!' });
    } catch (err) {
      setSbStatus({ ok: false, text: err.message || 'Sync pull failed.' });
    } finally {
      setSbBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              {activeSection === 'gemini' ? (
                <KeyRound className="h-5 w-5" />
              ) : (
                <Database className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                API &amp; Cloud Sync Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Zero-cost client-side configuration.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setActiveSection('gemini')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              activeSection === 'gemini'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Gemini API Key
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('supabase')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              activeSection === 'supabase'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Database className="h-3.5 w-3.5" /> Supabase DB Sync
          </button>
        </div>

        {activeSection === 'gemini' ? (
          <form onSubmit={handleGeminiSubmit} className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Google AI Studio API Key
                </label>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Get free key <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Default Model (auto-fallback to flash-lite on 503)
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
              >
                {savedToast ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Saved
                  </>
                ) : (
                  'Save Gemini Settings'
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSaveAndTestSupabase} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Supabase Project URL
              </label>
              <input
                type="url"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                placeholder="https://xyzcompany.supabase.co"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Supabase Anon / Public Key
              </label>
              <input
                type="password"
                value={sbAnonKey}
                onChange={(e) => setSbAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              Run <code className="font-mono">supabase_schema.sql</code> in your Supabase SQL
              Editor first. Only text &amp; JSON are synced (zero binary files). Offline fallback to{' '}
              <code className="font-mono">localStorage</code> is automatic.
            </div>

            {sbStatus && (
              <div
                className={`rounded-xl border p-3 text-xs font-medium ${
                  sbStatus.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {sbStatus.text}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={sbBusy}
                  onClick={handleMigrateClick}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {sbBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="h-3.5 w-3.5" />
                  )}
                  Migrate localStorage → Supabase
                </button>
                <button
                  type="button"
                  disabled={sbBusy}
                  onClick={handlePullClick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Pull
                </button>
              </div>

              <button
                type="submit"
                disabled={sbBusy}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
              >
                Test &amp; Save
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
