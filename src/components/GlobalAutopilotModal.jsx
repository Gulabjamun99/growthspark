import { useState } from 'react';
import { Bot, CheckCircle2, ShieldAlert, X, Zap } from 'lucide-react';

const AGENTS = [
  {
    key: 'daily_content',
    name: 'Daily Content & Video Agent',
    desc: 'Runs at 8:00 AM IST via /api/cron/daily-engine. Generates daily Reel/post drafts.',
  },
  {
    key: 'crm_outreach',
    name: 'Lead & Influencer Outreach Agent',
    desc: 'Runs every 2 hours via /api/cron/hourly-engine. Drafts follow-up DMs/emails.',
  },
  {
    key: 'aso_spy',
    name: 'ASO / SEO & Competitor Spy Agent',
    desc: 'Audits store keywords & competitor review gaps for Product Roadmap.',
  },
  {
    key: 'ceo_brief',
    name: 'Analytics & CEO Daily Brief Agent',
    desc: 'Analyzes weekly metrics and surfaces daily #1 growth priority.',
  },
  {
    key: 'community_reply',
    name: 'Comment & Review Reply Agent',
    desc: 'Replies to YouTube comments, Play Store & GMB reviews via /api/agents/community.',
  },
];

const MODE_OPTIONS = [
  { id: 'OFF', label: 'OFF', style: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  {
    id: 'APPROVAL',
    label: 'APPROVAL (Telegram)',
    style: 'bg-amber-500 text-white',
  },
  {
    id: 'FULL_AUTO',
    label: 'FULL AUTO',
    style: 'bg-emerald-600 text-white',
  },
];

export default function GlobalAutopilotModal({ onClose, modes, onSave }) {
  const [draft, setDraft] = useState(() => ({ ...modes }));
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    onSave(draft);
    setSaved(true);
    setTimeout(() => onClose(), 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Global Autopilot Settings (24/7 Engine)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Control whether each agent runs OFF, in Telegram APPROVAL mode, or FULL AUTO.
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

        <form onSubmit={handleSave} className="mt-5 space-y-3">
          {AGENTS.map((agent) => {
            const current = draft[agent.key] || 'APPROVAL';
            return (
              <div
                key={agent.key}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {agent.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{agent.desc}</p>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {MODE_OPTIONS.map((opt) => {
                    const active = current === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, [agent.key]: opt.id }))}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? opt.style
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <span>
              In <strong>APPROVAL</strong> mode, drafts are saved as{' '}
              <code className="font-mono">Pending_Approval</code> and sent to your Telegram Bot
              with <strong>✅ Approve / ❌ Reject</strong> buttons.
            </span>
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              {saved ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Saved
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" /> Save Autopilot Modes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
