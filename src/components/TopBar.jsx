import { useRef } from 'react';
import {
  Bot,
  ChevronDown,
  Database,
  Download,
  KeyRound,
  Menu,
  Moon,
  Plus,
  Sun,
  Upload,
} from 'lucide-react';

export default function TopBar({
  products,
  activeProductId,
  onSelectProduct,
  onOpenAddProduct,
  onOpenApiSettings,
  onOpenAutopilotSettings,
  hasApiKey,
  hasSupabase,
  onExport,
  onImportFile,
  theme,
  onToggleTheme,
  onToggleMobileNav,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = '';
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85 sm:px-6">
      {/* Left: Mobile menu + Product Switcher */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Toggle navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={activeProductId}
              onChange={(e) => onSelectProduct(e.target.value)}
              aria-label="Universal Product Switcher"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3.5 pr-9 text-sm font-semibold text-slate-900 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-slate-700"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.type || 'Product'})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            onClick={onOpenAddProduct}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add New Product</span>
          </button>
        </div>
      </div>

      {/* Right: Autopilot, API Key, Export/Import, Theme */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenAutopilotSettings}
          title="Global Autopilot Settings"
          aria-label="Global Autopilot Settings"
          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
        >
          <Bot className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Autopilot</span>
        </button>

        <button
          type="button"
          onClick={onOpenApiSettings}
          aria-label="API and Supabase Sync Settings"
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            hasApiKey
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{hasApiKey ? 'API Key Ready' : 'Set API Key'}</span>
          {hasSupabase && (
            <Database
              className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400"
              title="Supabase Sync Connected"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onExport}
          title="Export all data as JSON backup"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Export</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Import JSON backup"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Import</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
