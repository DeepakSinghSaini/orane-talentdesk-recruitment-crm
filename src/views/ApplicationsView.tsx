import { useMemo, useState } from 'react';
import { Columns3, GitBranch, Search, Table2 } from 'lucide-react';
import {
  APPLICATION_STAGES,
  type ApplicationStage,
  type Candidate,
} from '../types/recruitment';
import { getCandidateStageStyle, getStageBarColor } from '../utils/statusStyles';

interface ApplicationsViewProps {
  candidates: Candidate[];
  loading: boolean;
  onUpdateStage: (candidate: Candidate, newStage: ApplicationStage) => Promise<void>;
  onOpenProfile: (candidate: Candidate) => void;
  onOpenCreate: () => void;
}

export function ApplicationsView({
  candidates,
  loading,
  onUpdateStage,
  onOpenProfile,
  onOpenCreate,
}: ApplicationsViewProps) {
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState<string>('All');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const duplicateCandidateIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of candidates) {
      const key = c.candidateId.trim().toUpperCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([id]) => id);
  }, [candidates]);

  const positions = useMemo(() => {
    return Array.from(new Set(candidates.map((c) => c.appliedPosition))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [candidates]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter((c) => {
      if (positionFilter !== 'All' && c.appliedPosition !== positionFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.candidateId.toLowerCase().includes(q) ||
        c.appliedPosition.toLowerCase().includes(q)
      );
    });
  }, [candidates, searchQuery, positionFilter]);

  async function handleStageChange(candidate: Candidate, stage: ApplicationStage) {
    if (candidate.status === stage) return;
    setUpdatingId(candidate.id);
    try {
      await onUpdateStage(candidate, stage);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {duplicateCandidateIds.length > 0 && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-900"
        >
          Duplicate Candidate ID detected in Firestore ({duplicateCandidateIds.join(', ')}). Multiple records with the same Candidate ID can show different stages across views; review or remove the duplicate record manually.
        </div>
      )}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter pipeline by candidate or ID..."
              aria-label="Filter pipeline"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <select
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            aria-label="Filter pipeline by position"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
          >
            <option value="All">All Positions</option>
            {positions.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'board'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Pipeline Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Stage List</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-64 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg py-14 px-6 text-center">
          <GitBranch className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Recruitment pipeline is empty
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Register a candidate to move applications across the 8 Orane hiring stages.
          </p>
          <button
            type="button"
            onClick={onOpenCreate}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md cursor-pointer"
          >
            Register First Candidate
          </button>
        </div>
      ) : viewMode === 'board' ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-w-0">
            {APPLICATION_STAGES.map((stage) => {
              const stageCandidates = filtered.filter((c) => c.status === stage);
              const accentColor = getStageBarColor(stage);

              return (
                <div
                  key={stage}
                  className="bg-slate-50 border border-slate-200 rounded-lg flex flex-col min-h-[260px]"
                >
                  <div className="px-3.5 py-3 bg-white border-b border-slate-200 rounded-t-lg flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: accentColor }}
                        aria-hidden="true"
                      />
                      <h3 className="text-xs font-semibold text-slate-900 truncate">{stage}</h3>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {stageCandidates.length}
                    </span>
                  </div>

                  <div className="p-2.5 space-y-2.5 flex-1">
                    {stageCandidates.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No candidates in stage
                      </div>
                    ) : (
                      stageCandidates.map((c) => (
                        <div
                          key={c.id}
                          className="bg-white border border-slate-200 rounded-md p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenProfile(c)}
                                className="text-xs font-semibold text-slate-900 hover:text-[#0D9488] text-left truncate block w-full cursor-pointer"
                              >
                                {c.fullName}
                              </button>
                              <div className="text-[11px] text-slate-500 truncate">
                                {c.appliedPosition}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                              {c.candidateId}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
                            <span>{c.workExperience}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{c.applicationDate}</span>
                          </div>

                          <div className="pt-2 border-t border-slate-100">
                            <label className="sr-only" htmlFor={`stage-select-${c.id}`}>
                              Move {c.fullName} to stage
                            </label>
                            <select
                              id={`stage-select-${c.id}`}
                              value={c.status}
                              disabled={updatingId === c.id}
                              onChange={(e) =>
                                void handleStageChange(c, e.target.value as ApplicationStage)
                              }
                              className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-800 focus:outline-none focus:border-[#0D9488] disabled:opacity-50"
                            >
                              {APPLICATION_STAGES.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap">Candidate ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Candidate</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Applied Position</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Application Date</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Current Stage</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Update Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {c.candidateId}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(c)}
                        className="font-medium text-slate-900 hover:text-[#0D9488] cursor-pointer"
                      >
                        {c.fullName}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {c.appliedPosition}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      {c.applicationDate}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={getCandidateStageStyle(c.status)}>{c.status}</span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <select
                        value={c.status}
                        disabled={updatingId === c.id}
                        aria-label={`Update stage for ${c.fullName}`}
                        onChange={(e) =>
                          void handleStageChange(c, e.target.value as ApplicationStage)
                        }
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-[#0D9488]"
                      >
                        {APPLICATION_STAGES.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
