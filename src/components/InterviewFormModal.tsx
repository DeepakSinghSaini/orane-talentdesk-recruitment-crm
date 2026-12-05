import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
  type Candidate,
  type Interview,
  type InterviewInput,
} from '../types/recruitment';
import {
  getTodayDateString,
  validateInterviewInput,
  type ValidationErrors,
} from '../utils/validation';

interface InterviewFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialInterview?: Interview | null;
  preselectedCandidate?: Candidate | null;
  candidates: Candidate[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (data: InterviewInput, candidate: Candidate) => Promise<void>;
}

const DEFAULT_INTERVIEWERS = [
  'Nandini Rajagopal',
  'Karthik Venkataraman',
  'Saurabh Khanna',
  'Dr. Rameshwar Gupta',
  'Pallavi Deshpande',
  'Vasudha Narayanan',
];

export function InterviewFormModal({
  open,
  mode,
  initialInterview,
  preselectedCandidate,
  candidates,
  submitting,
  onClose,
  onSubmit,
}: InterviewFormModalProps) {
  const [form, setForm] = useState<InterviewInput>({
    candidateDocId: '',
    candidateId: '',
    candidateName: '',
    appliedPosition: '',
    interviewerName: 'Nandini Rajagopal',
    interviewDate: getTodayDateString(),
    interviewTime: '10:30',
    interviewType: 'Technical Round',
    interviewStatus: 'Scheduled',
    meetingNotes: '',
  });
  const [errors, setErrors] = useState<ValidationErrors<keyof InterviewInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (mode === 'edit' && initialInterview) {
      setForm({
        candidateDocId: initialInterview.candidateDocId,
        candidateId: initialInterview.candidateId,
        candidateName: initialInterview.candidateName,
        appliedPosition: initialInterview.appliedPosition,
        interviewerName: initialInterview.interviewerName,
        interviewDate: initialInterview.interviewDate,
        interviewTime: initialInterview.interviewTime,
        interviewType: initialInterview.interviewType,
        interviewStatus: initialInterview.interviewStatus,
        meetingNotes: initialInterview.meetingNotes,
      });
    } else {
      const target =
        preselectedCandidate ??
        candidates.find((c) =>
          ['Shortlisted', 'Screening', 'New Application', 'Interview Scheduled'].includes(c.status)
        ) ??
        candidates[0];

      setForm({
        candidateDocId: target?.id ?? '',
        candidateId: target?.candidateId ?? '',
        candidateName: target?.fullName ?? '',
        appliedPosition: target?.appliedPosition ?? '',
        interviewerName: 'Nandini Rajagopal',
        interviewDate: getTodayDateString(),
        interviewTime: '11:00',
        interviewType: 'Technical Round',
        interviewStatus: 'Scheduled',
        meetingNotes: '',
      });
    }
  }, [open, mode, initialInterview, preselectedCandidate, candidates]);

  if (!open) return null;

  function handleCandidateSelect(docId: string) {
    const found = candidates.find((c) => c.id === docId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      candidateDocId: found.id,
      candidateId: found.candidateId,
      candidateName: found.fullName,
      appliedPosition: found.appliedPosition,
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationErrors = validateInterviewInput(form);
    const candidate = candidates.find((c) => c.id === form.candidateDocId);
    if (!candidate) {
      validationErrors.candidateDocId = 'Selected candidate record could not be found.';
    }
    if (Object.keys(validationErrors).length > 0 || !candidate) {
      setErrors(validationErrors);
      return;
    }
    await onSubmit(form, candidate);
  }

  const fieldClass = (hasErr: boolean) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 ${
      hasErr ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-[#0D9488]'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="interview-modal-title"
        className="bg-white border border-slate-200 rounded-lg max-w-xl w-full my-8 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 id="interview-modal-title" className="text-base font-semibold text-slate-900">
              {mode === 'create' ? 'Schedule Interview Session' : 'Edit Interview Schedule'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign an interviewer, time slot, and round for a registered candidate.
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

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div>
            <label htmlFor="int-candidate" className="block text-xs font-medium text-slate-700 mb-1">
              Candidate <span className="text-red-600">*</span>
            </label>
            <select
              id="int-candidate"
              value={form.candidateDocId}
              disabled={mode === 'edit'}
              onChange={(e) => handleCandidateSelect(e.target.value)}
              className={`${fieldClass(Boolean(errors.candidateDocId))} disabled:bg-slate-100`}
            >
              <option value="">Select a candidate...</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.candidateId} · {c.fullName} ({c.appliedPosition})
                </option>
              ))}
            </select>
            {errors.candidateDocId && (
              <p className="mt-1 text-xs text-red-600">{errors.candidateDocId}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-interviewer" className="block text-xs font-medium text-slate-700 mb-1">
                Interviewer Name <span className="text-red-600">*</span>
              </label>
              <input
                id="int-interviewer"
                type="text"
                list="orane-interviewers"
                value={form.interviewerName}
                onChange={(e) => setForm({ ...form, interviewerName: e.target.value })}
                placeholder="e.g., Nandini Rajagopal"
                className={fieldClass(Boolean(errors.interviewerName))}
              />
              <datalist id="orane-interviewers">
                {DEFAULT_INTERVIEWERS.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {errors.interviewerName && (
                <p className="mt-1 text-xs text-red-600">{errors.interviewerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="int-type" className="block text-xs font-medium text-slate-700 mb-1">
                Interview Type <span className="text-red-600">*</span>
              </label>
              <select
                id="int-type"
                value={form.interviewType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    interviewType: e.target.value as InterviewInput['interviewType'],
                  })
                }
                className={fieldClass(Boolean(errors.interviewType))}
              >
                {INTERVIEW_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.interviewType && (
                <p className="mt-1 text-xs text-red-600">{errors.interviewType}</p>
              )}
            </div>

            <div>
              <label htmlFor="int-date" className="block text-xs font-medium text-slate-700 mb-1">
                Interview Date <span className="text-red-600">*</span>
              </label>
              <input
                id="int-date"
                type="date"
                value={form.interviewDate}
                onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
                className={`${fieldClass(Boolean(errors.interviewDate))} tabular-nums`}
              />
              {errors.interviewDate && (
                <p className="mt-1 text-xs text-red-600">{errors.interviewDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="int-time" className="block text-xs font-medium text-slate-700 mb-1">
                Interview Time <span className="text-red-600">*</span>
              </label>
              <input
                id="int-time"
                type="time"
                value={form.interviewTime}
                onChange={(e) => setForm({ ...form, interviewTime: e.target.value })}
                className={`${fieldClass(Boolean(errors.interviewTime))} tabular-nums`}
              />
              {errors.interviewTime && (
                <p className="mt-1 text-xs text-red-600">{errors.interviewTime}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="int-status" className="block text-xs font-medium text-slate-700 mb-1">
              Interview Status <span className="text-red-600">*</span>
            </label>
            <select
              id="int-status"
              value={form.interviewStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  interviewStatus: e.target.value as InterviewInput['interviewStatus'],
                })
              }
              className={fieldClass(Boolean(errors.interviewStatus))}
            >
              {INTERVIEW_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.interviewStatus && (
              <p className="mt-1 text-xs text-red-600">{errors.interviewStatus}</p>
            )}
          </div>

          <div>
            <label htmlFor="int-notes" className="block text-xs font-medium text-slate-700 mb-1">
              Session Logistics / Notes
            </label>
            <textarea
              id="int-notes"
              rows={2}
              value={form.meetingNotes}
              onChange={(e) => setForm({ ...form, meetingNotes: e.target.value })}
              placeholder="Optional interview agenda, room, or panel link notes..."
              className={fieldClass(Boolean(errors.meetingNotes))}
            />
            {errors.meetingNotes && (
              <p className="mt-1 text-xs text-red-600">{errors.meetingNotes}</p>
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
                  ? 'Schedule Interview'
                  : 'Update Interview'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
