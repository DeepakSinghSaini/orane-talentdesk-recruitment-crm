import type {
  ApplicationStage,
  InterviewStatus,
  Recommendation,
} from '../types/recruitment';

export function getCandidateStageStyle(stage: ApplicationStage): string {
  switch (stage) {
    case 'New Application':
      return 'text-slate-700 font-medium';
    case 'Screening':
      return 'text-[#13315C] font-medium';
    case 'Shortlisted':
      return 'text-[#0D9488] font-semibold';
    case 'Interview Scheduled':
      return 'text-sky-700 font-medium';
    case 'Interview Completed':
      return 'text-indigo-700 font-medium';
    case 'Selected':
      return 'text-emerald-700 font-semibold';
    case 'Rejected':
      return 'text-red-700 font-medium';
    case 'On Hold':
      return 'text-amber-700 font-medium';
    default:
      return 'text-slate-700 font-medium';
  }
}

export function getInterviewStatusStyle(status: InterviewStatus): string {
  switch (status) {
    case 'Scheduled':
      return 'text-sky-700 font-medium';
    case 'Rescheduled':
      return 'text-amber-700 font-medium';
    case 'Completed':
      return 'text-emerald-700 font-semibold';
    case 'Cancelled':
      return 'text-red-700 font-medium';
    default:
      return 'text-slate-700 font-medium';
  }
}

export function getRecommendationStyle(rec: Recommendation): string {
  switch (rec) {
    case 'Selected':
      return 'text-emerald-700 font-semibold';
    case 'Rejected':
      return 'text-red-700 font-semibold';
    case 'Further Evaluation':
      return 'text-amber-700 font-semibold';
    default:
      return 'text-slate-700 font-medium';
  }
}

export function getStageBarColor(stage: ApplicationStage): string {
  switch (stage) {
    case 'New Application':
      return '#64748B';
    case 'Screening':
      return '#1D4273';
    case 'Shortlisted':
      return '#0D9488';
    case 'Interview Scheduled':
      return '#0284C7';
    case 'Interview Completed':
      return '#4F46E5';
    case 'Selected':
      return '#16A34A';
    case 'Rejected':
      return '#DC2626';
    case 'On Hold':
      return '#D97706';
    default:
      return '#64748B';
  }
}
