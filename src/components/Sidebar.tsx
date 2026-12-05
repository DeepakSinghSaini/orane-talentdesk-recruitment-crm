import {
  BarChart3,
  CalendarClock,
  ClipboardCheck,
  GitBranch,
  LayoutDashboard,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/recruitment';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  organizationName: string;
  departmentName: string;
  counts: {
    candidates: number;
    interviews: number;
    evaluations: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'candidates', label: 'Candidates', icon: Users },
  { id: 'applications', label: 'Applications', icon: GitBranch },
  { id: 'interviews', label: 'Interview Scheduling', icon: CalendarClock },
  { id: 'evaluations', label: 'Interview Evaluation', icon: ClipboardCheck },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  organizationName,
  departmentName,
  counts,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const getCountForSection = (id: NavSection): number | null => {
    if (id === 'candidates') return counts.candidates;
    if (id === 'interviews') return counts.interviews;
    if (id === 'evaluations') return counts.evaluations;
    return null;
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0B2545] text-white w-64 select-none">
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-[#0D9488] text-white flex items-center justify-center font-semibold text-sm shrink-0">
            {organizationName.slice(0, 1).toUpperCase() || 'O'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight truncate">
              {organizationName} TalentDesk
            </div>
            <div className="text-[11px] text-slate-300 truncate">{departmentName}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Primary Recruitment Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const count = getCountForSection(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0D9488] text-white'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    active ? 'text-teal-50' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-white/10 text-xs text-slate-300">
        <div className="font-medium text-white">Orane Recruitment CRM</div>
        <div className="mt-0.5 text-[11px] text-slate-400">
          MBA Innovation &amp; Entrepreneurship
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 border-r border-slate-200">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
