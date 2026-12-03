import { AlertTriangle, KeyRound, X } from 'lucide-react';

export default function ErrorBanner({ error, onOpenApiSettings, onDismiss }) {
  if (!error) return null;

  const isKeyIssue = error.code === 'MISSING_KEY' || error.code === 'INVALID_KEY';

  return (
    <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
        <div>
          <p className="font-semibold">
            {error.code === 'MISSING_KEY'
              ? 'Gemini API Key Required'
              : error.code === 'RATE_LIMIT'
              ? 'Rate Limit Reached'
              : 'AI Agent Error'}
          </p>
          <p className="mt-0.5 opacity-90">{error.message}</p>
          {isKeyIssue && onOpenApiSettings && (
            <button
              type="button"
              onClick={onOpenApiSettings}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-rose-500"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Configure Gemini API Key
            </button>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-500/20"
          aria-label="Dismiss error"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
