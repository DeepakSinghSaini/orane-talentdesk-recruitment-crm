import { useMemo, useState } from 'react';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  INTERVIEW_STATUSES,
  type Candidate,
  type Interview,
  type InterviewStatus,
} from '../types/recruitment';
import { getInterviewStatusStyle } from '../utils/statusStyles';

interface InterviewsViewProps {
  interviews: Interview[];
  candidates: Candidate[];
  loading: boolean;
  onOpenCreate: () => void;
  onOpenEdit: (interview: Interview) => void;
  onRequestCancel: (interview: Interview) => void;
  onRequestDelete: (interview: Interview) => void;
  onMarkCompleted: (interview: Interview) => Promise<void>;
  onEvaluateInterview: (interview: Interview) => void;
}

export function InterviewsView({
  interviews,
  candidates,
  loading,
  onOpenCreate,
  onOpenEdit,
  onRequestCancel,
  onRequestDelete,
  onMarkCompleted,
  onEvaluateInterview,
}: InterviewsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<InterviewStatus | 'All'>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return interviews.filter((iv) => {
      if (statusFilter !== 'All' && iv.interviewStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        iv.candidateName.toLowerCase().includes(q) ||
        iv.candidateId.toLowerCase().includes(q) ||
        iv.interviewerName.toLowerCase().includes(q) ||
        iv.appliedPosition.toLowerCase().includes(q) ||
        iv.interviewType.toLowerCase().includes(q)
      );
    });
  }, [interviews, searchQuery, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by candidate, interviewer, or round..."
              aria-label="Search interviews"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === 'All'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({interviews.length})
            </button>
            {INTERVIEW_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCreate}
          disabled={candidates.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B2545] hover:bg-[#13315C] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule Interview</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <CalendarClock className="w-9 h-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {interviews.length === 0
                ? 'No interviews scheduled yet'
                : 'No interviews match your filter'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {candidates.length === 0
                ? 'Register at least one candidate before scheduling an interview.'
                : 'Schedule a new interview session or clear your search criteria.'}
            </p>
            {candidates.length > 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Interview</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap">Candidate</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Interviewer</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Interview Type</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Notes</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filtered.map((iv) => {
                  const isCancelled = iv.interviewStatus === 'Cancelled';
                  return (
                    <tr key={iv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 min-w-[180px]">
                        <div className="font-medium text-slate-900">{iv.candidateName}</div>
                        <div className="text-[11px] text-slate-500">
                          <span className="font-mono tabular-nums">{iv.candidateId}</span> ·{' '}
                          {iv.appliedPosition}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-800 whitespace-nowrap">
                        {iv.interviewerName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        <div>{iv.interviewDate}</div>
                        <div className="text-[11px] text-slate-500">{iv.interviewTime}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-800 whitespace-nowrap">
                        {iv.interviewType}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={getInterviewStatusStyle(iv.interviewStatus)}>
                          {iv.interviewStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 max-w-[220px]">
                        <div
                          className="text-slate-500 truncate"
                          title={iv.meetingNotes || 'No notes'}
                        >
                          {iv.meetingNotes || '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {!isCancelled && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEvaluateInterview(iv)}
                                title="Evaluate candidate"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0D9488] hover:bg-teal-50 rounded cursor-pointer"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" />
                                <span>Evaluate</span>
                              </button>
                              {iv.interviewStatus !== 'Completed' && (
                                <button
                                  type="button"
                                  onClick={() => void onMarkCompleted(iv)}
                                  title="Mark interview completed"
                                  aria-label={`Mark interview with ${iv.candidateName} completed`}
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenEdit(iv)}
                                title="Edit / Reschedule interview"
                                aria-label={`Edit interview for ${iv.candidateName}`}
                                className="p-1.5 text-slate-500 hover:text-[#0B2545] hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestCancel(iv)}
                                title="Cancel interview"
                                aria-label={`Cancel interview for ${iv.candidateName}`}
                                className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onRequestDelete(iv)}
                            title="Delete schedule record"
                            aria-label={`Delete interview record for ${iv.candidateName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
