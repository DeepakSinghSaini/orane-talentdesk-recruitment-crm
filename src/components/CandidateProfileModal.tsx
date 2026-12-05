import { useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  ClipboardCheck,
  Edit3,
  FileText,
  GraduationCap,
  Mail,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import {
  APPLICATION_STAGES,
  type ApplicationStage,
  type Candidate,
  type Evaluation,
  type Interview,
} from '../types/recruitment';
import {
  getCandidateStageStyle,
  getInterviewStatusStyle,
  getRecommendationStyle,
} from '../utils/statusStyles';

interface CandidateProfileModalProps {
  candidate: Candidate | null;
  interviews: Interview[];
  evaluations: Evaluation[];
  onClose: () => void;
  onEdit: (candidate: Candidate) => void;
  onDelete: (candidate: Candidate) => void;
  onChangeStage: (candidate: Candidate, stage: ApplicationStage) => Promise<void>;
  onScheduleInterview: (candidate: Candidate) => void;
  onRecordEvaluation: (candidate: Candidate, interviewId?: string) => void;
}

export function CandidateProfileModal({
  candidate,
  interviews,
  evaluations,
  onClose,
  onEdit,
  onDelete,
  onChangeStage,
  onScheduleInterview,
  onRecordEvaluation,
}: CandidateProfileModalProps) {
  const [updatingStage, setUpdatingStage] = useState(false);

  if (!candidate) return null;

  const candidateInterviews = interviews.filter((i) => i.candidateDocId === candidate.id);
  const candidateEvaluations = evaluations.filter((e) => e.candidateDocId === candidate.id);

  async function handleStageSelect(nextStage: ApplicationStage) {
    if (!candidate || candidate.status === nextStage) return;
    setUpdatingStage(true);
    try {
      await onChangeStage(candidate, nextStage);
    } finally {
      setUpdatingStage(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-drawer-title"
        className="bg-white w-full max-w-2xl h-full border-l border-slate-200 flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 bg-[#0B2545] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-teal-300 font-mono tabular-nums">
              <span>{candidate.candidateId}</span>
              <span aria-hidden="true">·</span>
              <span>Applied {candidate.applicationDate}</span>
            </div>
            <h2 id="profile-drawer-title" className="mt-1 text-lg font-semibold truncate">
              {candidate.fullName}
            </h2>
            <p className="text-xs text-slate-300 truncate">{candidate.appliedPosition}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close candidate profile"
            className="p-1.5 text-slate-300 hover:text-white rounded-md hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor="profile-stage-select" className="text-xs font-medium text-slate-600">
              Pipeline Stage:
            </label>
            <select
              id="profile-stage-select"
              value={candidate.status}
              disabled={updatingStage}
              onChange={(e) => void handleStageSelect(e.target.value as ApplicationStage)}
              className={`px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488] disabled:opacity-60 ${getCandidateStageStyle(
                candidate.status
              )}`}
            >
              {APPLICATION_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onScheduleInterview(candidate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Schedule Interview</span>
            </button>
            <button
              type="button"
              onClick={() => onRecordEvaluation(candidate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Evaluate</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(candidate)}
              aria-label="Edit candidate"
              className="p-1.5 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(candidate)}
              aria-label="Delete candidate"
              className="p-1.5 text-red-600 bg-white border border-slate-200 hover:bg-red-50 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <section>
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Candidate Profile &amp; Contact Information
            </h3>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">Email</div>
                  <div className="text-slate-900 break-all">{candidate.email}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">Phone</div>
                  <div className="text-slate-900 tabular-nums">{candidate.phone}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <GraduationCap className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">Qualification</div>
                  <div className="text-slate-900">{candidate.qualification}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Briefcase className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">Work Experience</div>
                  <div className="text-slate-900">{candidate.workExperience}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">Resume Reference</div>
                  <div className="text-slate-900 font-mono text-xs break-all">
                    {candidate.resumeReference}
                  </div>
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-500">Core Skills</div>
                <div className="mt-1 text-sm text-slate-900 leading-relaxed">
                  {candidate.skills}
                </div>
              </div>
            </div>
          </section>

          <section className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
                Interview Schedule History ({candidateInterviews.length})
              </h3>
            </div>
            {candidateInterviews.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No interviews scheduled yet for this candidate.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md">
                {candidateInterviews.map((iv) => (
                  <div key={iv.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900">
                        {iv.interviewType} with {iv.interviewerName}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {iv.interviewDate} at {iv.interviewTime}
                        {iv.meetingNotes ? ` · ${iv.meetingNotes}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-xs ${getInterviewStatusStyle(iv.interviewStatus)}`}>
                        {iv.interviewStatus}
                      </span>
                      {iv.interviewStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => onRecordEvaluation(candidate, iv.id)}
                          className="text-xs font-medium text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
                        >
                          Evaluate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Interview Evaluations ({candidateEvaluations.length})
            </h3>
            {candidateEvaluations.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No evaluation scorecards recorded yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md">
                {candidateEvaluations.map((ev) => (
                  <div key={ev.id} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium text-slate-900">
                        Evaluated by {ev.interviewerName}
                      </div>
                      <span className={`text-xs ${getRecommendationStyle(ev.recommendation)}`}>
                        {ev.recommendation}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
                      <span>Overall: {ev.overallScore.toFixed(1)}/10</span>
                      <span aria-hidden="true">·</span>
                      <span>Comm: {ev.communicationScore}/10</span>
                      <span aria-hidden="true">·</span>
                      <span>Technical: {ev.technicalScore}/10</span>
                      <span aria-hidden="true">·</span>
                      <span>Problem-Solving: {ev.problemSolvingScore}/10</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.evaluationDate}</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{ev.writtenFeedback}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
