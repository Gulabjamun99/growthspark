import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Kanban,
  Loader2,
  Mail,
  MessageCircle,
  PauseCircle,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
  Trash2,
  Upload,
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

function parseImportedLeads(rawText, productId, existingLeads) {
  const existingKeys = new Set(
    existingLeads.flatMap((l) => [
      (l.name || '').trim().toLowerCase(),
      (l.contact || l.platform || '').trim().toLowerCase(),
    ])
  );

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const added = [];
  let skippedDuplicates = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line.toLowerCase().includes('name') && line.includes(',')) {
      continue; // skip CSV header
    }
    const parts = line.split(/[,\t|]/).map((p) => p.trim().replace(/^["']|["']$/g, ''));
    const name = parts[0] || '';
    if (!name) continue;
    const contact = parts[1] || '';
    const channel = parts[2] || (contact.includes('@') ? 'Email' : 'Social/Maps');
    const notes = parts.slice(3).join(', ') || '';

    const nameKey = name.toLowerCase();
    const contactKey = contact.toLowerCase();
    if (existingKeys.has(nameKey) || (contactKey && existingKeys.has(contactKey))) {
      skippedDuplicates += 1;
      continue;
    }

    existingKeys.add(nameKey);
    if (contactKey) existingKeys.add(contactKey);

    added.push({
      id: `lead-${Date.now()}-${i}`,
      productId,
      name,
      platform: contact || channel,
      contact,
      channel,
      followers: '',
      status: 'Cold',
      followupCount: 0,
      outreachPaused: false,
      retentionStage: '',
      notes,
      lastPitch: '',
    });
  }

  return { added, skippedDuplicates };
}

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
  const [showFinder, setShowFinder] = useState(false);
  const [nicheQuery, setNicheQuery] = useState('Home & Family Budget Creators');
  const [cityQuery, setCityQuery] = useState('India');
  const [bulkText, setBulkText] = useState('');
  const [importNotice, setImportNotice] = useState('');
  const csvRef = useRef(null);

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

  const handleStatusChange = (lead, nextStatus) => {
    if (nextStatus === 'Converted') {
      const tomorrow = new Date(Date.now() + 86400000).toISOString();
      onUpdateLead(lead.id, {
        status: 'Converted',
        retentionStage: 'day_1_welcome',
        nextFollowupAt: tomorrow,
        outreachPaused: false,
      });
    } else {
      onUpdateLead(lead.id, { status: nextStatus });
    }
  };

  const handleCreateLead = (e) => {
    e.preventDefault();
    if (!newLead.name.trim()) return;
    const isConverted = newLead.status === 'Converted';
    onAddLead({
      id: `lead-${Date.now()}`,
      productId: product.id,
      ...newLead,
      name: newLead.name.trim(),
      contact: newLead.platform.trim(),
      channel: newLead.platform.trim(),
      followupCount: 0,
      outreachPaused: false,
      retentionStage: isConverted ? 'day_1_welcome' : '',
      nextFollowupAt: isConverted ? new Date(Date.now() + 86400000).toISOString() : null,
      lastPitch: '',
    });
    setNewLead({ name: '', platform: '', followers: '', status: 'Cold', notes: '' });
    setShowAddForm(false);
  };

  const handleImportText = (textToParse) => {
    const { added, skippedDuplicates } = parseImportedLeads(
      textToParse ?? bulkText,
      product.id,
      leads
    );
    added.forEach((l) => onAddLead(l));
    setImportNotice(
      `Imported ${added.length} clean lead(s). Skipped ${skippedDuplicates} duplicate(s).`
    );
    if (!textToParse) setBulkText('');
  };

  const handleCsvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleImportText(String(reader.result || ''));
    reader.readAsText(file);
    e.target.value = '';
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

  const getWhatsAppUrl = (lead, text) => {
    const raw = (lead?.contact || lead?.platform || '').replace(/[^\d]/g, '');
    if (raw.length >= 8) {
      return `https://wa.me/${raw}?text=${encodeURIComponent(text || '')}`;
    }
    return `https://wa.me/?text=${encodeURIComponent(text || '')}`;
  };

  const searchLinks = [
    {
      label: 'Instagram Creators',
      url: `https://www.google.com/search?q=${encodeURIComponent(
        `site:instagram.com "${nicheQuery}" "${cityQuery}"`
      )}`,
    },
    {
      label: 'YouTube Channels',
      url: `https://www.google.com/search?q=${encodeURIComponent(
        `site:youtube.com "${nicheQuery}" "${cityQuery}"`
      )}`,
    },
    {
      label: 'Google Maps / Local B2B',
      url: `https://www.google.com/maps/search/${encodeURIComponent(`${nicheQuery} ${cityQuery}`)}`,
    },
  ];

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
            Autonomous follow-ups (max 25/day, auto-pause after 3), Day 1/3/7 Retention Drips &amp;
            Lead Finder for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{product.name}</span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFinder((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
          >
            <Search className="h-3.5 w-3.5" /> Lead Finder &amp; Importer
          </button>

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

      {/* Lead Finder & Duplicate-Safe Importer */}
      {showFinder && (
        <div className="rounded-2xl border border-indigo-500/30 bg-white p-5 shadow-sm dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Lead Finder &amp; Duplicate-Safe Importer
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowFinder(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Search Query Builder */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                1. Generate Niche + City Search Queries
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={nicheQuery}
                  onChange={(e) => setNicheQuery(e.target.value)}
                  placeholder="Target Niche / Keyword"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="City / Region"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {searchLinks.map((lnk) => (
                  <a
                    key={lnk.label}
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300"
                  >
                    {lnk.label} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>

            {/* Bulk CSV / Directory Importer */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  2. Import CSV / Google Maps / Directory (Auto-Deduplicates)
                </p>
                <button
                  type="button"
                  onClick={() => csvRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Upload className="h-3 w-3" /> Upload CSV
                </button>
                <input
                  ref={csvRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </div>
              <textarea
                rows={3}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Name, Email/Phone/Handle, Channel, Notes&#10;Priya Sharma, priya@example.com, Email, Homemaker budget Reels&#10;Noida RWA, +919876543210, WhatsApp, Society group"
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  {importNotice}
                </span>
                <button
                  type="button"
                  onClick={() => handleImportText()}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Parse &amp; Import Clean Leads
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
              placeholder="Email / Phone / @Handle"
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

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleDraftPitch(pitchLead)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Regenerate
                </button>
                <a
                  href={getWhatsAppUrl(pitchLead, pitchText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> 1-Click WhatsApp
                </a>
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
                <th className="px-4 py-3 font-semibold">Contact / Handle</th>
                <th className="px-4 py-3 font-semibold">Followers / Type</th>
                <th className="px-4 py-3 font-semibold">Status &amp; Drip</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No leads yet. Click &quot;Add Lead&quot; or &quot;Lead Finder &amp; Importer&quot;.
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
                      {lead.platform || lead.contact}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {lead.followers}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={lead.status}
                          onChange={(e) => handleStatusChange(lead, e.target.value)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold outline-none ${
                            STATUS_BADGE[lead.status] || STATUS_BADGE.Cold
                          }`}
                        >
                          {STATUSES.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                            >
                              {s}
                            </option>
                          ))}
                        </select>
                        {lead.status === 'Converted' && lead.retentionStage && (
                          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            {lead.retentionStage.replace(/_/g, ' ')}
                          </span>
                        )}
                        {lead.outreachPaused && lead.status !== 'Converted' && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            <PauseCircle className="h-3 w-3" /> Paused (3/3)
                          </span>
                        )}
                      </div>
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
                          onChange={(e) => handleStatusChange(lead, e.target.value)}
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
