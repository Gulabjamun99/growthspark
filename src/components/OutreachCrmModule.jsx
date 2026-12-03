import { useState } from 'react';
import {
  Check,
  Copy,
  Kanban,
  Loader2,
  Mail,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { generateLeadPitch } from '../services/gemini';
import ErrorBanner from './ErrorBanner';

const STATUSES = ['Cold', 'Warm', 'Hot', 'Converted'];

const STATUS_BADGE = {
  Cold: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  Warm: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  Hot: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  Converted: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
};

export default function OutreachCrmModule({
  product,
  leads,
  onAddLead,
  onUpdateLead,
  onDeleteLead,
  onOpenApiSettings,
}) {
  const [viewMode, setViewMode] = useState('table');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLead, setNewLead] = useState({
    name: '',
    platform: '',
    followers: '',
    status: 'Cold',
    notes: '',
  });

  const [pitchLead, setPitchLead] = useState(null);
  const [pitchText, setPitchText] = useState('');
  const [pitchForbidden, setPitchForbidden] = useState([]);
  const [pitchLoading, setPitchLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const handleCreateLead = (e) => {
    e.preventDefault();
    if (!newLead.name.trim()) return;
    onAddLead({
      id: `lead-${Date.now()}`,
      productId: product.id,
      ...newLead,
      name: newLead.name.trim(),
      lastPitch: '',
    });
    setNewLead({ name: '', platform: '', followers: '', status: 'Cold', notes: '' });
    setShowAddForm(false);
  };

  const handleDraftPitch = async (lead) => {
    setPitchLead(lead);
    setPitchText('');
    setPitchForbidden([]);
    setPitchLoading(true);
    setError(null);
    try {
      const res = await generateLeadPitch({ product, lead });
      setPitchText(res.pitch);
      setPitchForbidden(res.forbiddenFound || []);
      onUpdateLead(lead.id, { lastPitch: res.pitch });
    } catch (err) {
      setError(err);
    } finally {
      setPitchLoading(false);
    }
  };

  const handleCopyPitch = async () => {
    await navigator.clipboard.writeText(pitchText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-500" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Lead &amp; Influencer Outreach CRM
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track creators &amp; B2B leads for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>
            . Human-in-the-loop AI pitches — zero auto-spam.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === 'kanban'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Add Lead
          </button>
        </div>
      </div>

      <ErrorBanner
        error={error}
        onOpenApiSettings={onOpenApiSettings}
        onDismiss={() => setError(null)}
      />

      {/* Add Lead Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateLead}
          className="rounded-2xl border border-indigo-500/30 bg-white p-5 shadow-sm dark:bg-slate-900"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Add Micro-Influencer or B2B Lead
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Name *"
              value={newLead.name}
              onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="text"
              placeholder="Platform / Handle (e.g. IG @handle)"
              value={newLead.platform}
              onChange={(e) => setNewLead({ ...newLead, platform: e.target.value })}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="text"
              placeholder="Followers / Type (e.g. 25K EdTech)"
              value={newLead.followers}
              onChange={(e) => setNewLead({ ...newLead, followers: e.target.value })}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <select
              value={newLead.status}
              onChange={(e) => setNewLead({ ...newLead, status: e.target.value })}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Notes / Niche context for AI pitch personalization..."
              value={newLead.notes}
              onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Save Lead
            </button>
          </div>
        </form>
      )}

      {/* AI Pitch Generator Panel */}
      {pitchLead && (
        <div className="rounded-2xl border border-indigo-500/40 bg-white p-5 shadow-md dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mail className="h-4.5 w-4.5 text-indigo-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI Pitch Draft for {pitchLead.name}
              </h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {pitchLead.platform}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPitchLead(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {pitchLoading ? (
            <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              Drafting personalized non-spammy pitch using Product Bible...
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2 text-xs">
                {pitchForbidden.length === 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> Guardrails Passed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-medium text-rose-600 dark:text-rose-400">
                    <ShieldAlert className="h-3.5 w-3.5" /> Forbidden terms found:{' '}
                    {pitchForbidden.join(', ')}
                  </span>
                )}
              </div>

              <textarea
                rows={5}
                value={pitchText}
                onChange={(e) => setPitchText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleDraftPitch(pitchLead)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={handleCopyPitch}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied to Clipboard!' : '1-Click Copy Pitch'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table or Kanban View */}
      {viewMode === 'table' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Lead</th>
                <th className="px-4 py-3 font-semibold">Platform / Handle</th>
                <th className="px-4 py-3 font-semibold">Followers / Type</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No leads yet. Click &quot;Add Lead&quot; to start building your pipeline.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {lead.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {lead.platform}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {lead.followers}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.status}
                        onChange={(e) => onUpdateLead(lead.id, { status: e.target.value })}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold outline-none ${
                          STATUS_BADGE[lead.status] || STATUS_BADGE.Cold
                        }`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {lead.notes}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDraftPitch(lead)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                        >
                          <Mail className="h-3 w-3" /> Draft Pitch
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLead(lead.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                          aria-label="Delete lead"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((status) => {
            const colLeads = leads.filter((l) => l.status === status);
            return (
              <div
                key={status}
                className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[status]}`}
                  >
                    {status}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">{colLeads.length}</span>
                </div>

                <div className="space-y-2.5">
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {lead.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lead.platform} • {lead.followers}
                      </p>
                      {lead.notes && (
                        <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-400">
                          {lead.notes}
                        </p>
                      )}
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleDraftPitch(lead)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                        >
                          <Mail className="h-3 w-3" /> Draft Pitch
                        </button>
                        <select
                          value={lead.status}
                          onChange={(e) => onUpdateLead(lead.id, { status: e.target.value })}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
