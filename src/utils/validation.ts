import {
  APPLICATION_STAGES,
  FIELD_LIMITS,
  INTERVIEW_STATUSES,
  INTERVIEW_TYPES,
  RECOMMENDATIONS,
  type Candidate,
  type CandidateInput,
  type EvaluationInput,
  type InterviewInput,
  type WorkspaceSettings,
} from '../types/recruitment';

export type ValidationErrors<T extends string> = Partial<Record<T, string>>;

function cleanString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function stripDemoLabel(value: string): string {
  const cleaned = value
    .replace(/\s*\(demo\)\s*/gi, ' ')
    .replace(/\s+demo$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned.length >= 2 ? cleaned : value.trim();
}

export function validateCandidateInput(input: CandidateInput): ValidationErrors<keyof CandidateInput> {
  const errors: ValidationErrors<keyof CandidateInput> = {};

  const cid = input.candidateId.trim();
  if (!cid) {
    errors.candidateId = 'Candidate ID is required.';
  } else if (
    cid.length < FIELD_LIMITS.candidateId.min ||
    cid.length > FIELD_LIMITS.candidateId.max ||
    !FIELD_LIMITS.candidateId.pattern.test(cid)
  ) {
    errors.candidateId = 'Use format ORN-YYYY-NNN (e.g., ORN-2026-023).';
  }

  const name = input.fullName.trim();
  if (name.length < FIELD_LIMITS.fullName.min || name.length > FIELD_LIMITS.fullName.max) {
    errors.fullName = `Full name must be between ${FIELD_LIMITS.fullName.min} and ${FIELD_LIMITS.fullName.max} characters.`;
  }

  const email = input.email.trim();
  if (
    email.length < FIELD_LIMITS.email.min ||
    email.length > FIELD_LIMITS.email.max ||
    !FIELD_LIMITS.email.pattern.test(email)
  ) {
    errors.email = 'Enter a valid email address.';
  }

  const phone = input.phone.trim();
  if (phone.length < FIELD_LIMITS.phone.min || phone.length > FIELD_LIMITS.phone.max) {
    errors.phone = `Phone number must be between ${FIELD_LIMITS.phone.min} and ${FIELD_LIMITS.phone.max} characters.`;
  }

  const qualification = input.qualification.trim();
  if (
    qualification.length < FIELD_LIMITS.qualification.min ||
    qualification.length > FIELD_LIMITS.qualification.max
  ) {
    errors.qualification = 'Qualification is required (2-120 characters).';
  }

  const skills = input.skills.trim();
  if (skills.length < FIELD_LIMITS.skills.min || skills.length > FIELD_LIMITS.skills.max) {
    errors.skills = 'List at least one skill (2-300 characters).';
  }

  const exp = input.workExperience.trim();
  if (exp.length < FIELD_LIMITS.workExperience.min || exp.length > FIELD_LIMITS.workExperience.max) {
    errors.workExperience = 'Work experience summary is required.';
  }

  const pos = input.appliedPosition.trim();
  if (pos.length < FIELD_LIMITS.appliedPosition.min || pos.length > FIELD_LIMITS.appliedPosition.max) {
    errors.appliedPosition = 'Applied position is required.';
  }

  const date = input.applicationDate.trim();
  if (!FIELD_LIMITS.dateString.pattern.test(date)) {
    errors.applicationDate = 'Application date must be in YYYY-MM-DD format.';
  }

  const resume = input.resumeReference.trim();
  if (resume.length < FIELD_LIMITS.resumeReference.min || resume.length > FIELD_LIMITS.resumeReference.max) {
    errors.resumeReference = 'Resume reference or filename is required (2-200 characters).';
  }

  if (!APPLICATION_STAGES.includes(input.status)) {
    errors.status = 'Select a valid application status.';
  }

  return errors;
}

export function sanitizeCandidateInput(input: CandidateInput): CandidateInput {
  return {
    candidateId: cleanString(input.candidateId, FIELD_LIMITS.candidateId.max),
    fullName: cleanString(input.fullName, FIELD_LIMITS.fullName.max),
    email: cleanString(input.email, FIELD_LIMITS.email.max),
    phone: cleanString(input.phone, FIELD_LIMITS.phone.max),
    qualification: cleanString(input.qualification, FIELD_LIMITS.qualification.max),
    skills: cleanString(input.skills, FIELD_LIMITS.skills.max),
    workExperience: cleanString(input.workExperience, FIELD_LIMITS.workExperience.max),
    appliedPosition: cleanString(input.appliedPosition, FIELD_LIMITS.appliedPosition.max),
    applicationDate: cleanString(input.applicationDate, FIELD_LIMITS.dateString.length),
    resumeReference: cleanString(input.resumeReference, FIELD_LIMITS.resumeReference.max),
    status: input.status,
  };
}

export function validateInterviewInput(input: InterviewInput): ValidationErrors<keyof InterviewInput> {
  const errors: ValidationErrors<keyof InterviewInput> = {};

  if (!input.candidateDocId.trim()) {
    errors.candidateDocId = 'Select a candidate to schedule.';
  }

  const interviewer = input.interviewerName.trim();
  if (
    interviewer.length < FIELD_LIMITS.interviewerName.min ||
    interviewer.length > FIELD_LIMITS.interviewerName.max
  ) {
    errors.interviewerName = 'Interviewer name is required (2-100 characters).';
  }

  if (!FIELD_LIMITS.dateString.pattern.test(input.interviewDate.trim())) {
    errors.interviewDate = 'Interview date is required (YYYY-MM-DD).';
  }

  const time = input.interviewTime.trim();
  if (time.length < FIELD_LIMITS.interviewTime.min || time.length > FIELD_LIMITS.interviewTime.max) {
    errors.interviewTime = 'Interview time is required.';
  }

  if (!INTERVIEW_TYPES.includes(input.interviewType)) {
    errors.interviewType = 'Select a valid interview type.';
  }

  if (!INTERVIEW_STATUSES.includes(input.interviewStatus)) {
    errors.interviewStatus = 'Select a valid interview status.';
  }

  if (input.meetingNotes.trim().length > FIELD_LIMITS.meetingNotes.max) {
    errors.meetingNotes = `Notes cannot exceed ${FIELD_LIMITS.meetingNotes.max} characters.`;
  }

  return errors;
}

export function sanitizeInterviewInput(input: InterviewInput): InterviewInput {
  return {
    candidateDocId: cleanString(input.candidateDocId, 128),
    candidateId: cleanString(input.candidateId, FIELD_LIMITS.candidateId.max),
    candidateName: cleanString(input.candidateName, FIELD_LIMITS.fullName.max),
    appliedPosition: cleanString(input.appliedPosition, FIELD_LIMITS.appliedPosition.max),
    interviewerName: cleanString(input.interviewerName, FIELD_LIMITS.interviewerName.max),
    interviewDate: cleanString(input.interviewDate, FIELD_LIMITS.dateString.length),
    interviewTime: cleanString(input.interviewTime, FIELD_LIMITS.interviewTime.max),
    interviewType: input.interviewType,
    interviewStatus: input.interviewStatus,
    meetingNotes: cleanString(input.meetingNotes, FIELD_LIMITS.meetingNotes.max),
  };
}

export function validateEvaluationInput(input: EvaluationInput): ValidationErrors<keyof EvaluationInput> {
  const errors: ValidationErrors<keyof EvaluationInput> = {};

  if (!input.candidateDocId.trim()) {
    errors.candidateDocId = 'Select a candidate to evaluate.';
  }

  const interviewer = input.interviewerName.trim();
  if (
    interviewer.length < FIELD_LIMITS.interviewerName.min ||
    interviewer.length > FIELD_LIMITS.interviewerName.max
  ) {
    errors.interviewerName = 'Interviewer name is required (2-100 characters).';
  }

  const checkScore = (val: number, label: string) => {
    if (Number.isNaN(val) || val < 1 || val > 10) {
      return `${label} must be between 1 and 10.`;
    }
    return undefined;
  };

  const cErr = checkScore(input.communicationScore, 'Communication score');
  if (cErr) errors.communicationScore = cErr;

  const tErr = checkScore(input.technicalScore, 'Technical score');
  if (tErr) errors.technicalScore = tErr;

  const pErr = checkScore(input.problemSolvingScore, 'Problem-solving score');
  if (pErr) errors.problemSolvingScore = pErr;

  const feedback = input.writtenFeedback.trim();
  if (
    feedback.length < FIELD_LIMITS.writtenFeedback.min ||
    feedback.length > FIELD_LIMITS.writtenFeedback.max
  ) {
    errors.writtenFeedback = `Written feedback must be between ${FIELD_LIMITS.writtenFeedback.min} and ${FIELD_LIMITS.writtenFeedback.max} characters.`;
  }

  if (!RECOMMENDATIONS.includes(input.recommendation)) {
    errors.recommendation = 'Select a valid recommendation.';
  }

  if (!FIELD_LIMITS.dateString.pattern.test(input.evaluationDate.trim())) {
    errors.evaluationDate = 'Evaluation date is required (YYYY-MM-DD).';
  }

  return errors;
}

export function computeOverallScore(comm: number, tech: number, prob: number): number {
  const avg = (comm + tech + prob) / 3;
  return Math.round(avg * 10) / 10;
}

export function sanitizeEvaluationInput(input: EvaluationInput): EvaluationInput {
  const comm = Math.min(10, Math.max(1, Number(input.communicationScore)));
  const tech = Math.min(10, Math.max(1, Number(input.technicalScore)));
  const prob = Math.min(10, Math.max(1, Number(input.problemSolvingScore)));
  return {
    candidateDocId: cleanString(input.candidateDocId, 128),
    candidateId: cleanString(input.candidateId, FIELD_LIMITS.candidateId.max),
    interviewId: cleanString(input.interviewId, 128),
    candidateName: cleanString(input.candidateName, FIELD_LIMITS.fullName.max),
    appliedPosition: cleanString(input.appliedPosition, FIELD_LIMITS.appliedPosition.max),
    interviewerName: cleanString(input.interviewerName, FIELD_LIMITS.interviewerName.max),
    communicationScore: comm,
    technicalScore: tech,
    problemSolvingScore: prob,
    overallScore: computeOverallScore(comm, tech, prob),
    writtenFeedback: cleanString(input.writtenFeedback, FIELD_LIMITS.writtenFeedback.max),
    recommendation: input.recommendation,
    evaluationDate: cleanString(input.evaluationDate, FIELD_LIMITS.dateString.length),
  };
}

export function validateWorkspaceSettings(
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>
): ValidationErrors<'organizationName' | 'departmentName' | 'defaultInterviewDuration' | 'passingScoreThreshold'> {
  const errors: ValidationErrors<
    'organizationName' | 'departmentName' | 'defaultInterviewDuration' | 'passingScoreThreshold'
  > = {};

  if (
    settings.organizationName.trim().length < FIELD_LIMITS.organizationName.min ||
    settings.organizationName.trim().length > FIELD_LIMITS.organizationName.max
  ) {
    errors.organizationName = 'Organization name must be 2-80 characters.';
  }

  if (
    settings.departmentName.trim().length < FIELD_LIMITS.departmentName.min ||
    settings.departmentName.trim().length > FIELD_LIMITS.departmentName.max
  ) {
    errors.departmentName = 'Department name must be 2-80 characters.';
  }

  if (settings.defaultInterviewDuration < 15 || settings.defaultInterviewDuration > 180) {
    errors.defaultInterviewDuration = 'Duration must be between 15 and 180 minutes.';
  }

  if (settings.passingScoreThreshold < 1 || settings.passingScoreThreshold > 10) {
    errors.passingScoreThreshold = 'Passing threshold must be between 1.0 and 10.0.';
  }

  return errors;
}

export function generateNextCandidateId(candidates: Candidate[]): string {
  const year = new Date().getFullYear();
  let maxNum = 0;
  for (const c of candidates) {
    const match = /^ORN-\d{4}-(\d{3,4})$/.exec(c.candidateId);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  const next = String(maxNum + 1).padStart(3, '0');
  return `ORN-${year}-${next}`;
}

export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}
