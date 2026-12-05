import { LogOut, Menu, Plus } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { NavSection } from '../types/recruitment';

interface TopBarProps {
  activeSection: NavSection;
  organizationName: string;
  user: User;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  onSignOut: () => void;
}

const SECTION_META: Record<NavSection, { title: string; primaryActionLabel: string }> = {
  dashboard: { title: 'Dashboard', primaryActionLabel: 'Register Candidate' },
  candidates: { title: 'Candidates', primaryActionLabel: 'Register Candidate' },
  applications: { title: 'Applications Pipeline', primaryActionLabel: 'Register Candidate' },
  interviews: { title: 'Interview Scheduling', primaryActionLabel: 'Schedule Interview' },
  evaluations: { title: 'Interview Evaluation', primaryActionLabel: 'Record Evaluation' },
  reports: { title: 'Reports & Analytics', primaryActionLabel: 'Register Candidate' },
  settings: { title: 'Settings', primaryActionLabel: 'Register Candidate' },
};

export function TopBar({
  activeSection,
  organizationName,
  user,
  onOpenMobileMenu,
  onPrimaryAction,
  onSignOut,
}: TopBarProps) {
  const meta = SECTION_META[activeSection];

  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
            {organizationName} TalentDesk
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="text-base font-semibold text-slate-900 truncate">{meta.title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{meta.primaryActionLabel}</span>
        </button>

        <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200">
          <div className="text-right min-w-0">
            <div className="text-xs font-medium text-slate-900 truncate max-w-[160px]">
              {user.displayName || 'Recruiter'}
            </div>
            <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
              {user.email}
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          aria-label="Sign out"
          className="md:hidden p-2 text-slate-600 border border-slate-200 rounded-md hover:bg-slate-50 shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
