import { useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  APPLICATION_STAGES,
  type ApplicationStage,
  type Candidate,
} from '../types/recruitment';
import { getCandidateStageStyle } from '../utils/statusStyles';

interface CandidatesViewProps {
  candidates: Candidate[];
  loading: boolean;
  initialStageFilter?: ApplicationStage | 'All';
  onOpenCreate: () => void;
  onOpenEdit: (candidate: Candidate) => void;
  onOpenProfile: (candidate: Candidate) => void;
  onRequestDelete: (candidate: Candidate) => void;
  onUpdateStage: (candidate: Candidate, newStage: ApplicationStage) => Promise<void>;
}

export function CandidatesView({
  candidates,
  loading,
  initialStageFilter = 'All',
  onOpenCreate,
  onOpenEdit,
  onOpenProfile,
  onRequestDelete,
  onUpdateStage,
}: CandidatesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStage | 'All'>(initialStageFilter);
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

  const uniquePositions = useMemo(() => {
    const set = new Set(candidates.map((c) => c.appliedPosition));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (positionFilter !== 'All' && c.appliedPosition !== positionFilter) return false;
      if (!q) return true;
      return (
        c.candidateId.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.skills.toLowerCase().includes(q) ||
        c.appliedPosition.toLowerCase().includes(q) ||
        c.qualification.toLowerCase().includes(q)
      );
    });
  }, [candidates, searchQuery, statusFilter, positionFilter]);

  async function handleInlineStageChange(candidate: Candidate, stage: ApplicationStage) {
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
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, name, email, skills, or role..."
              aria-label="Search candidates"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ApplicationStage | 'All')}
            aria-label="Filter by application status"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
          >
            <option value="All">All Stages ({candidates.length})</option>
            {APPLICATION_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>

          <select
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            aria-label="Filter by applied position"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
          >
            <option value="All">All Positions</option>
            {uniquePositions.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            Showing {filteredCandidates.length} of {candidates.length} candidates
          </span>
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B2545] hover:bg-[#13315C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Candidate</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Users className="w-9 h-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {candidates.length === 0
                ? 'No candidates registered yet'
                : 'No matching candidates found'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {candidates.length === 0
                ? 'Register your first candidate to start tracking applications, scheduling interviews, and generating pipeline reports.'
                : 'Try adjusting your search keywords, stage filter, or position filter.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {candidates.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('All');
                    setPositionFilter('All');
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Candidate</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 tracking-wide">
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Candidate ID</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Full Name &amp; Contact</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Applied Position</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Qualification &amp; Exp.</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Skills</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">App. Date</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Resume Ref.</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredCandidates.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3.5 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(c)}
                        className="hover:text-[#0D9488] hover:underline cursor-pointer"
                      >
                        {c.candidateId}
                      </button>
                    </td>
                    <td className="py-2.5 px-3.5 min-w-[190px]">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(c)}
                        className="font-medium text-slate-900 hover:text-[#0D9488] text-left cursor-pointer"
                      >
                        {c.fullName}
                      </button>
                      <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                        {c.email} · <span className="tabular-nums">{c.phone}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-slate-800 whitespace-nowrap">
                      {c.appliedPosition}
                    </td>
                    <td className="py-2.5 px-3.5 min-w-[170px]">
                      <div className="text-slate-800 truncate max-w-[200px]">
                        {c.qualification}
                      </div>
                      <div className="text-[11px] text-slate-500">{c.workExperience}</div>
                    </td>
                    <td className="py-2.5 px-3.5 max-w-[210px]">
                      <div className="text-slate-600 truncate" title={c.skills}>
                        {c.skills}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap tabular-nums">
                      {c.applicationDate}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-600 max-w-[150px] truncate">
                      {c.resumeReference}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <select
                        value={c.status}
                        disabled={updatingId === c.id}
                        aria-label={`Application status for ${c.fullName}`}
                        onChange={(e) =>
                          void handleInlineStageChange(c, e.target.value as ApplicationStage)
                        }
                        className={`px-2 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-[#0D9488] disabled:opacity-50 ${getCandidateStageStyle(
                          c.status
                        )}`}
                      >
                        {APPLICATION_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(c)}
                          title="View profile"
                          aria-label={`View profile of ${c.fullName}`}
                          className="p-1.5 text-slate-500 hover:text-[#0B2545] hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(c)}
                          title="Edit candidate"
                          aria-label={`Edit ${c.fullName}`}
                          className="p-1.5 text-slate-500 hover:text-[#0D9488] hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(c)}
                          title="Delete candidate"
                          aria-label={`Delete ${c.fullName}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
