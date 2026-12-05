import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  RECOMMENDATIONS,
  type Candidate,
  type Evaluation,
  type EvaluationInput,
  type Interview,
} from '../types/recruitment';
import {
  computeOverallScore,
  getTodayDateString,
  validateEvaluationInput,
  type ValidationErrors,
} from '../utils/validation';

interface EvaluationFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialEvaluation?: Evaluation | null;
  preselectedCandidate?: Candidate | null;
  preselectedInterview?: Interview | null;
  candidates: Candidate[];
  interviews: Interview[];
  passingThreshold: number;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (
    data: EvaluationInput,
    candidate: Candidate,
    linkedInterview: Interview | undefined
  ) => Promise<void>;
}

export function EvaluationFormModal({
  open,
  mode,
  initialEvaluation,
  preselectedCandidate,
  preselectedInterview,
  candidates,
  interviews,
  passingThreshold,
  submitting,
  onClose,
  onSubmit,
}: EvaluationFormModalProps) {
  const [form, setForm] = useState<EvaluationInput>({
    candidateDocId: '',
    candidateId: '',
    interviewId: '',
    candidateName: '',
    appliedPosition: '',
    interviewerName: '',
    communicationScore: 8,
    technicalScore: 8,
    problemSolvingScore: 8,
    overallScore: 8.0,
    writtenFeedback: '',
    recommendation: 'Further Evaluation',
    evaluationDate: getTodayDateString(),
  });
  const [errors, setErrors] = useState<ValidationErrors<keyof EvaluationInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (mode === 'edit' && initialEvaluation) {
      setForm({
        candidateDocId: initialEvaluation.candidateDocId,
        candidateId: initialEvaluation.candidateId,
        interviewId: initialEvaluation.interviewId,
        candidateName: initialEvaluation.candidateName,
        appliedPosition: initialEvaluation.appliedPosition,
        interviewerName: initialEvaluation.interviewerName,
        communicationScore: initialEvaluation.communicationScore,
        technicalScore: initialEvaluation.technicalScore,
        problemSolvingScore: initialEvaluation.problemSolvingScore,
        overallScore: initialEvaluation.overallScore,
        writtenFeedback: initialEvaluation.writtenFeedback,
        recommendation: initialEvaluation.recommendation,
        evaluationDate: initialEvaluation.evaluationDate,
      });
    } else if (preselectedInterview) {
      setForm({
        candidateDocId: preselectedInterview.candidateDocId,
        candidateId: preselectedInterview.candidateId,
        interviewId: preselectedInterview.id,
        candidateName: preselectedInterview.candidateName,
        appliedPosition: preselectedInterview.appliedPosition,
        interviewerName: preselectedInterview.interviewerName,
        communicationScore: 8,
        technicalScore: 8,
        problemSolvingScore: 8,
        overallScore: 8.0,
        writtenFeedback: '',
        recommendation: 'Selected',
        evaluationDate: getTodayDateString(),
      });
    } else {
      const target =
        preselectedCandidate ??
        candidates.find((c) =>
          ['Interview Scheduled', 'Interview Completed', 'Shortlisted'].includes(c.status)
        ) ??
        candidates[0];

      const matchingInterview = target
        ? interviews.find(
            (iv) => iv.candidateDocId === target.id && iv.interviewStatus !== 'Cancelled'
          )
        : undefined;

      setForm({
        candidateDocId: target?.id ?? '',
        candidateId: target?.candidateId ?? '',
        interviewId: matchingInterview?.id ?? '',
        candidateName: target?.fullName ?? '',
        appliedPosition: target?.appliedPosition ?? '',
        interviewerName: matchingInterview?.interviewerName ?? 'Nandini Rajagopal',
        communicationScore: 8,
        technicalScore: 8,
        problemSolvingScore: 8,
        overallScore: 8.0,
        writtenFeedback: '',
        recommendation: 'Further Evaluation',
        evaluationDate: getTodayDateString(),
      });
    }
  }, [
    open,
    mode,
    initialEvaluation,
    preselectedCandidate,
    preselectedInterview,
    candidates,
    interviews,
  ]);

  if (!open) return null;

  const liveOverall = computeOverallScore(
    form.communicationScore,
    form.technicalScore,
    form.problemSolvingScore
  );

  function handleCandidateChange(docId: string) {
    const found = candidates.find((c) => c.id === docId);
    if (!found) return;
    const matchInt = interviews.find(
      (iv) => iv.candidateDocId === found.id && iv.interviewStatus !== 'Cancelled'
    );
    setForm((prev) => ({
      ...prev,
      candidateDocId: found.id,
      candidateId: found.candidateId,
      candidateName: found.fullName,
      appliedPosition: found.appliedPosition,
      interviewId: matchInt?.id ?? '',
      interviewerName: matchInt?.interviewerName ?? prev.interviewerName,
    }));
  }

  function handleInterviewLinkChange(intId: string) {
    const found = interviews.find((i) => i.id === intId);
    setForm((prev) => ({
      ...prev,
      interviewId: intId,
      interviewerName: found ? found.interviewerName : prev.interviewerName,
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const candidate = candidates.find((c) => c.id === form.candidateDocId);
    const payload: EvaluationInput = {
      ...form,
      overallScore: liveOverall,
    };
    const validationErrors = validateEvaluationInput(payload);
    if (!candidate) {
      validationErrors.candidateDocId = 'Select a valid candidate.';
    }
    if (Object.keys(validationErrors).length > 0 || !candidate) {
      setErrors(validationErrors);
      return;
    }
    const linkedInterview = interviews.find((i) => i.id === payload.interviewId);
    await onSubmit(payload, candidate, linkedInterview);
  }

  const candidateInterviews = interviews.filter(
    (iv) => iv.candidateDocId === form.candidateDocId && iv.interviewStatus !== 'Cancelled'
  );

  const fieldClass = (hasErr: boolean) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 ${
      hasErr ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-[#0D9488]'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="evaluation-modal-title"
        className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full my-8 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 id="evaluation-modal-title" className="text-base font-semibold text-slate-900">
              {mode === 'create' ? 'Record Interview Evaluation' : 'Edit Interview Evaluation'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Score competency dimensions (1–10) and submit final hiring recommendation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="eval-candidate" className="block text-xs font-medium text-slate-700 mb-1">
                Candidate <span className="text-red-600">*</span>
              </label>
              <select
                id="eval-candidate"
                value={form.candidateDocId}
                disabled={mode === 'edit'}
                onChange={(e) => handleCandidateChange(e.target.value)}
                className={`${fieldClass(Boolean(errors.candidateDocId))} disabled:bg-slate-100`}
              >
                <option value="">Select candidate...</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.candidateId} · {c.fullName}
                  </option>
                ))}
              </select>
              {errors.candidateDocId && (
                <p className="mt-1 text-xs text-red-600">{errors.candidateDocId}</p>
              )}
            </div>

            <div>
              <label htmlFor="eval-interview" className="block text-xs font-medium text-slate-700 mb-1">
                Linked Interview Session
              </label>
              <select
                id="eval-interview"
                value={form.interviewId}
                disabled={mode === 'edit'}
                onChange={(e) => handleInterviewLinkChange(e.target.value)}
                className={`${fieldClass(false)} disabled:bg-slate-100`}
              >
                <option value="">Direct / Unlinked Evaluation</option>
                {candidateInterviews.map((iv) => (
                  <option key={iv.id} value={iv.id}>
                    {iv.interviewDate} · {iv.interviewType} ({iv.interviewerName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eval-interviewer" className="block text-xs font-medium text-slate-700 mb-1">
                Interviewer Name <span className="text-red-600">*</span>
              </label>
              <input
                id="eval-interviewer"
                type="text"
                value={form.interviewerName}
                onChange={(e) => setForm({ ...form, interviewerName: e.target.value })}
                placeholder="Evaluating interviewer"
                className={fieldClass(Boolean(errors.interviewerName))}
              />
              {errors.interviewerName && (
                <p className="mt-1 text-xs text-red-600">{errors.interviewerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="eval-date" className="block text-xs font-medium text-slate-700 mb-1">
                Evaluation Date <span className="text-red-600">*</span>
              </label>
              <input
                id="eval-date"
                type="date"
                value={form.evaluationDate}
                onChange={(e) => setForm({ ...form, evaluationDate: e.target.value })}
                className={`${fieldClass(Boolean(errors.evaluationDate))} tabular-nums`}
              />
              {errors.evaluationDate && (
                <p className="mt-1 text-xs text-red-600">{errors.evaluationDate}</p>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700">
                Competency Scores (Scale 1–10)
              </span>
              <div className="text-xs tabular-nums">
                <span className="text-slate-500">Overall Score: </span>
                <span
                  className={`font-mono font-semibold ${
                    liveOverall >= passingThreshold ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {liveOverall.toFixed(1)} / 10
                </span>
                <span className="text-slate-400 ml-1.5">
                  (Benchmark {passingThreshold.toFixed(1)})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="eval-comm" className="block text-xs font-medium text-slate-700 mb-1">
                  Communication (1–10)
                </label>
                <input
                  id="eval-comm"
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  value={form.communicationScore}
                  onChange={(e) =>
                    setForm({ ...form, communicationScore: Number(e.target.value) })
                  }
                  className={`${fieldClass(Boolean(errors.communicationScore))} tabular-nums font-mono`}
                />
                {errors.communicationScore && (
                  <p className="mt-1 text-xs text-red-600">{errors.communicationScore}</p>
                )}
              </div>

              <div>
                <label htmlFor="eval-tech" className="block text-xs font-medium text-slate-700 mb-1">
                  Technical / Role (1–10)
                </label>
                <input
                  id="eval-tech"
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  value={form.technicalScore}
                  onChange={(e) => setForm({ ...form, technicalScore: Number(e.target.value) })}
                  className={`${fieldClass(Boolean(errors.technicalScore))} tabular-nums font-mono`}
                />
                {errors.technicalScore && (
                  <p className="mt-1 text-xs text-red-600">{errors.technicalScore}</p>
                )}
              </div>

              <div>
                <label htmlFor="eval-prob" className="block text-xs font-medium text-slate-700 mb-1">
                  Problem-Solving (1–10)
                </label>
                <input
                  id="eval-prob"
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  value={form.problemSolvingScore}
                  onChange={(e) =>
                    setForm({ ...form, problemSolvingScore: Number(e.target.value) })
                  }
                  className={`${fieldClass(Boolean(errors.problemSolvingScore))} tabular-nums font-mono`}
                />
                {errors.problemSolvingScore && (
                  <p className="mt-1 text-xs text-red-600">{errors.problemSolvingScore}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="eval-rec" className="block text-xs font-medium text-slate-700 mb-1">
              Hiring Recommendation <span className="text-red-600">*</span>
            </label>
            <select
              id="eval-rec"
              value={form.recommendation}
              onChange={(e) =>
                setForm({
                  ...form,
                  recommendation: e.target.value as EvaluationInput['recommendation'],
                })
              }
              className={fieldClass(Boolean(errors.recommendation))}
            >
              {RECOMMENDATIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {errors.recommendation && (
              <p className="mt-1 text-xs text-red-600">{errors.recommendation}</p>
            )}
          </div>

          <div>
            <label htmlFor="eval-feedback" className="block text-xs font-medium text-slate-700 mb-1">
              Written Feedback <span className="text-red-600">*</span>
            </label>
            <textarea
              id="eval-feedback"
              rows={3}
              value={form.writtenFeedback}
              onChange={(e) => setForm({ ...form, writtenFeedback: e.target.value })}
              placeholder="Summarize technical strengths, communication clarity, and hiring rationale..."
              className={fieldClass(Boolean(errors.writtenFeedback))}
            />
            {errors.writtenFeedback && (
              <p className="mt-1 text-xs text-red-600">{errors.writtenFeedback}</p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || candidates.length === 0}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Submit Evaluation'
                  : 'Update Evaluation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
