import { useMemo, useState } from 'react';
import { ClipboardCheck, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import {
  RECOMMENDATIONS,
  type Candidate,
  type Evaluation,
  type Recommendation,
} from '../types/recruitment';
import { getRecommendationStyle } from '../utils/statusStyles';

interface EvaluationsViewProps {
  evaluations: Evaluation[];
  candidates: Candidate[];
  passingThreshold: number;
  loading: boolean;
  onOpenCreate: () => void;
  onOpenEdit: (evaluation: Evaluation) => void;
  onRequestDelete: (evaluation: Evaluation) => void;
}

export function EvaluationsView({
  evaluations,
  candidates,
  passingThreshold,
  loading,
  onOpenCreate,
  onOpenEdit,
  onRequestDelete,
}: EvaluationsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [recFilter, setRecFilter] = useState<Recommendation | 'All'>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluations.filter((ev) => {
      if (recFilter !== 'All' && ev.recommendation !== recFilter) return false;
      if (!q) return true;
      return (
        ev.candidateName.toLowerCase().includes(q) ||
        ev.candidateId.toLowerCase().includes(q) ||
        ev.interviewerName.toLowerCase().includes(q) ||
        ev.appliedPosition.toLowerCase().includes(q) ||
        ev.writtenFeedback.toLowerCase().includes(q)
      );
    });
  }, [evaluations, searchQuery, recFilter]);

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
              placeholder="Search evaluations by candidate, interviewer, or feedback..."
              aria-label="Search evaluations"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
            <button
              type="button"
              onClick={() => setRecFilter('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                recFilter === 'All'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({evaluations.length})
            </button>
            {RECOMMENDATIONS.map((rec) => (
              <button
                key={rec}
                type="button"
                onClick={() => setRecFilter(rec)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  recFilter === rec
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rec}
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
          <span>New Evaluation</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <ClipboardCheck className="w-9 h-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {evaluations.length === 0
                ? 'No interview evaluations recorded yet'
                : 'No evaluations match your filter'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Record structured competency scores and hiring recommendations after interviews are conducted.
            </p>
            {candidates.length > 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Evaluation</span>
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
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Comm.</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Tech.</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Problem</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Overall</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Written Feedback</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Recommendation</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 min-w-[180px]">
                      <div className="font-medium text-slate-900">{ev.candidateName}</div>
                      <div className="text-[11px] text-slate-500">
                        <span className="font-mono tabular-nums">{ev.candidateId}</span> ·{' '}
                        {ev.appliedPosition}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-slate-800">{ev.interviewerName}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {ev.evaluationDate}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {ev.communicationScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {ev.technicalScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {ev.problemSolvingScore}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                        ev.overallScore >= passingThreshold
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {ev.overallScore.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <p className="text-slate-600 line-clamp-2" title={ev.writtenFeedback}>
                        {ev.writtenFeedback}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={getRecommendationStyle(ev.recommendation)}>
                        {ev.recommendation}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(ev)}
                          title="Edit evaluation"
                          aria-label={`Edit evaluation for ${ev.candidateName}`}
                          className="p-1.5 text-slate-500 hover:text-[#0D9488] hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(ev)}
                          title="Delete evaluation"
                          aria-label={`Delete evaluation for ${ev.candidateName}`}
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
