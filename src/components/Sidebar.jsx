import {
  BookOpen,
  BarChart3,
  Compass,
  Flame,
  Megaphone,
  SearchCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  {
    id: 'autopilot',
    label: 'Daily Autopilot',
    subtitle: '1-Click Research, Video & Flyer',
    icon: Flame,
  },
  {
    id: 'bible',
    label: 'Product Bible',
    subtitle: 'Source of Truth & Guardrails',
    icon: BookOpen,
  },
  {
    id: 'content',
    label: 'Content Factory',
    subtitle: 'Scripts, Posts & QA Critic',
    icon: Megaphone,
  },
  {
    id: 'aso',
    label: 'ASO / SEO Spy',
    subtitle: 'Listings & Review Mining',
    icon: SearchCheck,
  },
  {
    id: 'crm',
    label: 'Outreach CRM',
    subtitle: 'Leads & AI Pitch Drafter',
    icon: Users,
  },
  {
    id: 'analytics',
    label: 'Analytics & CEO Brief',
    subtitle: 'KPIs & Daily Priority',
    icon: BarChart3,
  },
  {
    id: 'roadmap',
    label: 'AI Product Roadmap',
    subtitle: 'Research & Closed-Loop Brain',
    icon: Compass,
  },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  activeProduct,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Growth Hub
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Universal AI OS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active Product Pill */}
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Active Context
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
            {activeProduct?.name || 'No Product'}
          </p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {activeProduct?.doNotSay?.length || 0} guardrails enforced
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.label}</p>
                  <p
                    className={`truncate text-[11px] ${
                      isActive ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Footer badge */}
        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-200">100% Client-Side</p>
            <p className="mt-0.5 leading-relaxed">
              Zero backend. Data stays in your browser&apos;s localStorage.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
