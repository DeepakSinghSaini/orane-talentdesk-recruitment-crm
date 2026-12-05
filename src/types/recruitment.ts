import type { Timestamp } from 'firebase/firestore';

export const APPLICATION_STAGES = [
  'New Application',
  'Screening',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Rejected',
  'On Hold',
] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const INTERVIEW_TYPES = [
  'HR Screening',
  'Technical Round',
  'Case Study',
  'Panel Interview',
  'Final Executive',
] as const;

export type InterviewType = (typeof INTERVIEW_TYPES)[number];

export const INTERVIEW_STATUSES = [
  'Scheduled',
  'Rescheduled',
  'Completed',
  'Cancelled',
] as const;

export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export const RECOMMENDATIONS = [
  'Selected',
  'Rejected',
  'Further Evaluation',
] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number];

export type NavSection =
  | 'dashboard'
  | 'candidates'
  | 'applications'
  | 'interviews'
  | 'evaluations'
  | 'reports'
  | 'settings';

export const FIELD_LIMITS = {
  candidateId: { min: 3, max: 24, pattern: /^ORN-[0-9]{4}-[0-9]{3,4}$/ },
  fullName: { min: 2, max: 100 },
  email: { min: 5, max: 120, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { min: 7, max: 25 },
  qualification: { min: 2, max: 120 },
  skills: { min: 2, max: 300 },
  workExperience: { min: 1, max: 60 },
  appliedPosition: { min: 2, max: 100 },
  dateString: { length: 10, pattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/ },
  resumeReference: { min: 2, max: 200 },
  interviewerName: { min: 2, max: 100 },
  interviewTime: { min: 4, max: 10 },
  meetingNotes: { min: 0, max: 500 },
  writtenFeedback: { min: 5, max: 1000 },
  organizationName: { min: 2, max: 80 },
  departmentName: { min: 2, max: 80 },
} as const;

export interface Candidate {
  id: string;
  candidateId: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  skills: string;
  workExperience: string;
  appliedPosition: string;
  applicationDate: string;
  resumeReference: string;
  status: ApplicationStage;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type CandidateInput = Omit<Candidate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface Interview {
  id: string;
  candidateDocId: string;
  candidateId: string;
  candidateName: string;
  appliedPosition: string;
  interviewerName: string;
  interviewDate: string;
  interviewTime: string;
  interviewType: InterviewType;
  interviewStatus: InterviewStatus;
  meetingNotes: string;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type InterviewInput = Omit<Interview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface Evaluation {
  id: string;
  candidateDocId: string;
  candidateId: string;
  interviewId: string;
  candidateName: string;
  appliedPosition: string;
  interviewerName: string;
  communicationScore: number;
  technicalScore: number;
  problemSolvingScore: number;
  overallScore: number;
  writtenFeedback: string;
  recommendation: Recommendation;
  evaluationDate: string;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type EvaluationInput = Omit<Evaluation, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface WorkspaceSettings {
  organizationName: string;
  departmentName: string;
  defaultInterviewDuration: number;
  passingScoreThreshold: number;
  autoSyncPipeline: boolean;
  ownerId: string;
  updatedAt?: Timestamp | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
