import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  APPLICATION_STAGES,
  type Candidate,
  type CandidateInput,
} from '../types/recruitment';
import {
  generateNextCandidateId,
  getTodayDateString,
  validateCandidateInput,
  type ValidationErrors,
} from '../utils/validation';

interface CandidateFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialCandidate?: Candidate | null;
  existingCandidates: Candidate[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (data: CandidateInput) => Promise<void>;
}

const SUGGESTED_POSITIONS = [
  'Business Strategy Analyst',
  'Full-Stack Software Engineer',
  'Enterprise Account Executive',
  'Data & BI Specialist',
  'Salesforce CRM Consultant',
  'Talent Acquisition Partner',
  'Cloud Solutions Architect',
  'Associate Product Manager',
];

export function CandidateFormModal({
  open,
  mode,
  initialCandidate,
  existingCandidates,
  submitting,
  onClose,
  onSubmit,
}: CandidateFormModalProps) {
  const [form, setForm] = useState<CandidateInput>({
    candidateId: '',
    fullName: '',
    email: '',
    phone: '',
    qualification: '',
    skills: '',
    workExperience: '',
    appliedPosition: '',
    applicationDate: getTodayDateString(),
    resumeReference: '',
    status: 'New Application',
  });
  const [errors, setErrors] = useState<ValidationErrors<keyof CandidateInput>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (mode === 'edit' && initialCandidate) {
      setForm({
        candidateId: initialCandidate.candidateId,
        fullName: initialCandidate.fullName,
        email: initialCandidate.email,
        phone: initialCandidate.phone,
        qualification: initialCandidate.qualification,
        skills: initialCandidate.skills,
        workExperience: initialCandidate.workExperience,
        appliedPosition: initialCandidate.appliedPosition,
        applicationDate: initialCandidate.applicationDate,
        resumeReference: initialCandidate.resumeReference,
        status: initialCandidate.status,
      });
    } else {
      const nextId = generateNextCandidateId(existingCandidates);
      setForm({
        candidateId: nextId,
        fullName: '',
        email: '',
        phone: '',
        qualification: '',
        skills: '',
        workExperience: '',
        appliedPosition: 'Business Strategy Analyst',
        applicationDate: getTodayDateString(),
        resumeReference: `${nextId}-Resume.pdf`,
        status: 'New Application',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, initialCandidate?.id]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationErrors = validateCandidateInput(form);

    // Check duplicate Candidate ID on create or if changed on edit
    const duplicate = existingCandidates.find(
      (c) =>
        c.candidateId.toLowerCase() === form.candidateId.trim().toLowerCase() &&
        c.id !== initialCandidate?.id
    );
    if (duplicate) {
      validationErrors.candidateId = `Candidate ID ${form.candidateId} is already assigned to ${duplicate.fullName}.`;
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    await onSubmit(form);
  }

  const fieldClass = (hasErr: boolean) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 ${
      hasErr ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-[#0D9488]'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidate-modal-title"
        className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full my-8 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 id="candidate-modal-title" className="text-base font-semibold text-slate-900">
              {mode === 'create' ? 'Register New Candidate' : 'Edit Candidate Record'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All fields synchronize immediately with Firestore and recruitment reports.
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
              <label htmlFor="cand-id" className="block text-xs font-medium text-slate-700 mb-1">
                Candidate ID <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-id"
                type="text"
                value={form.candidateId}
                onChange={(e) => setForm({ ...form, candidateId: e.target.value.toUpperCase() })}
                placeholder="ORN-2026-023"
                className={`${fieldClass(Boolean(errors.candidateId))} font-mono`}
              />
              {errors.candidateId && (
                <p className="mt-1 text-xs text-red-600">{errors.candidateId}</p>
              )}
            </div>

            <div>
              <label htmlFor="cand-status" className="block text-xs font-medium text-slate-700 mb-1">
                Application Status <span className="text-red-600">*</span>
              </label>
              <select
                id="cand-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as CandidateInput['status'] })
                }
                className={fieldClass(Boolean(errors.status))}
              >
                {APPLICATION_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
              {errors.status && <p className="mt-1 text-xs text-red-600">{errors.status}</p>}
            </div>

            <div>
              <label htmlFor="cand-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g., Priya Nair"
                className={fieldClass(Boolean(errors.fullName))}
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="cand-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="candidate@orane-talent.test"
                className={fieldClass(Boolean(errors.email))}
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="cand-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91-90000-00123"
                className={fieldClass(Boolean(errors.phone))}
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="cand-date" className="block text-xs font-medium text-slate-700 mb-1">
                Application Date <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-date"
                type="date"
                value={form.applicationDate}
                onChange={(e) => setForm({ ...form, applicationDate: e.target.value })}
                className={`${fieldClass(Boolean(errors.applicationDate))} tabular-nums`}
              />
              {errors.applicationDate && (
                <p className="mt-1 text-xs text-red-600">{errors.applicationDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="cand-qual" className="block text-xs font-medium text-slate-700 mb-1">
                Qualification <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-qual"
                type="text"
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                placeholder="e.g., MBA Strategy / B.Tech CSE"
                className={fieldClass(Boolean(errors.qualification))}
              />
              {errors.qualification && (
                <p className="mt-1 text-xs text-red-600">{errors.qualification}</p>
              )}
            </div>

            <div>
              <label htmlFor="cand-exp" className="block text-xs font-medium text-slate-700 mb-1">
                Work Experience <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-exp"
                type="text"
                value={form.workExperience}
                onChange={(e) => setForm({ ...form, workExperience: e.target.value })}
                placeholder="e.g., 3.5 Years or Fresher (0-1 Yr)"
                className={fieldClass(Boolean(errors.workExperience))}
              />
              {errors.workExperience && (
                <p className="mt-1 text-xs text-red-600">{errors.workExperience}</p>
              )}
            </div>

            <div>
              <label htmlFor="cand-pos" className="block text-xs font-medium text-slate-700 mb-1">
                Applied Position <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-pos"
                type="text"
                list="orane-positions"
                value={form.appliedPosition}
                onChange={(e) => setForm({ ...form, appliedPosition: e.target.value })}
                placeholder="Select or type position"
                className={fieldClass(Boolean(errors.appliedPosition))}
              />
              <datalist id="orane-positions">
                {SUGGESTED_POSITIONS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
              {errors.appliedPosition && (
                <p className="mt-1 text-xs text-red-600">{errors.appliedPosition}</p>
              )}
            </div>

            <div>
              <label htmlFor="cand-resume" className="block text-xs font-medium text-slate-700 mb-1">
                Resume Reference <span className="text-red-600">*</span>
              </label>
              <input
                id="cand-resume"
                type="text"
                value={form.resumeReference}
                onChange={(e) => setForm({ ...form, resumeReference: e.target.value })}
                placeholder="e.g., ORN-RES-023-Candidate.pdf"
                className={fieldClass(Boolean(errors.resumeReference))}
              />
              {errors.resumeReference && (
                <p className="mt-1 text-xs text-red-600">{errors.resumeReference}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="cand-skills" className="block text-xs font-medium text-slate-700 mb-1">
              Skills <span className="text-red-600">*</span>
            </label>
            <textarea
              id="cand-skills"
              rows={2}
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              placeholder="Comma-separated competencies (e.g., React, TypeScript, Financial Modeling)"
              className={fieldClass(Boolean(errors.skills))}
            />
            {errors.skills && <p className="mt-1 text-xs text-red-600">{errors.skills}</p>}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Register Candidate'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
