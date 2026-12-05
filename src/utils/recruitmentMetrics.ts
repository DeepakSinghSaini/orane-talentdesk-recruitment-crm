import {
  APPLICATION_STAGES,
  RECOMMENDATIONS,
  type ApplicationStage,
  type Candidate,
  type Evaluation,
  type Interview,
} from '../types/recruitment';

export interface DashboardKpiSummary {
  totalCandidates: number;
  underScreening: number;
  interviewsScheduled: number;
  interviewsCompleted: number;
  selectedCandidates: number;
  rejectedCandidates: number;
}

export interface PipelineStageMetric {
  stage: ApplicationStage;
  count: number;
  sharePct: number;
}

export interface PositionBreakdownMetric {
  position: string;
  total: number;
  active: number;
  selected: number;
  rejected: number;
  selRate: number;
}

export interface PerformanceReportSummary {
  totalCandidates: number;
  totalInterviews: number;
  scheduledCount: number;
  completedCount: number;
  cancelledCount: number;
  interviewCompletionRate: number;
  selectedCandidatesCount: number;
  rejectedCandidatesCount: number;
  onHoldCandidatesCount: number;
  overallSelectionRate: number;
  decidedTotal: number;
  decidedSelectionRate: number;
  totalEvaluations: number;
  avgComm: number;
  avgTech: number;
  avgProblem: number;
  avgOverall: number;
  recommendationCounts: { recommendation: (typeof RECOMMENDATIONS)[number]; count: number }[];
}

export function normalizeCandidateStatus(rawStatus: unknown): ApplicationStage {
  if (typeof rawStatus === 'string') {
    const trimmed = rawStatus.trim();
    const matched = APPLICATION_STAGES.find(
      (stage) => stage.toLowerCase() === trimmed.toLowerCase()
    );
    if (matched) return matched;
  }
  return 'New Application';
}

export function computeDashboardKpis(
  candidates: Candidate[],
  interviews: Interview[]
): DashboardKpiSummary {
  return {
    totalCandidates: candidates.length,
    underScreening: candidates.filter((c) => c.status === 'Screening').length,
    interviewsScheduled: interviews.filter(
      (i) => i.interviewStatus === 'Scheduled' || i.interviewStatus === 'Rescheduled'
    ).length,
    interviewsCompleted: interviews.filter((i) => i.interviewStatus === 'Completed').length,
    selectedCandidates: candidates.filter((c) => c.status === 'Selected').length,
    rejectedCandidates: candidates.filter((c) => c.status === 'Rejected').length,
  };
}

export function computePipelineStageMetrics(candidates: Candidate[]): PipelineStageMetric[] {
  const total = candidates.length;
  return APPLICATION_STAGES.map((stage) => {
    const count = candidates.filter((c) => c.status === stage).length;
    const sharePct = total > 0 ? (count / total) * 100 : 0;
    return { stage, count, sharePct };
  });
}

export function computePositionBreakdown(candidates: Candidate[]): PositionBreakdownMetric[] {
  const positions = Array.from(new Set(candidates.map((c) => c.appliedPosition))).sort((a, b) =>
    a.localeCompare(b)
  );
  return positions.map((pos) => {
    const list = candidates.filter((c) => c.appliedPosition === pos);
    const selected = list.filter((c) => c.status === 'Selected').length;
    const rejected = list.filter((c) => c.status === 'Rejected').length;
    const active = list.length - selected - rejected;
    const selRate = list.length > 0 ? (selected / list.length) * 100 : 0;
    return {
      position: pos,
      total: list.length,
      active,
      selected,
      rejected,
      selRate,
    };
  });
}

export function computePerformanceReport(
  candidates: Candidate[],
  interviews: Interview[],
  evaluations: Evaluation[]
): PerformanceReportSummary {
  const totalCandidates = candidates.length;
  const totalInterviews = interviews.length;
  const scheduledCount = interviews.filter(
    (i) => i.interviewStatus === 'Scheduled' || i.interviewStatus === 'Rescheduled'
  ).length;
  const completedCount = interviews.filter((i) => i.interviewStatus === 'Completed').length;
  const cancelledCount = interviews.filter((i) => i.interviewStatus === 'Cancelled').length;
  const interviewCompletionRate =
    totalInterviews - cancelledCount > 0
      ? (completedCount / (totalInterviews - cancelledCount)) * 100
      : 0;

  const selectedCandidatesCount = candidates.filter((c) => c.status === 'Selected').length;
  const rejectedCandidatesCount = candidates.filter((c) => c.status === 'Rejected').length;
  const onHoldCandidatesCount = candidates.filter((c) => c.status === 'On Hold').length;

  const overallSelectionRate =
    totalCandidates > 0 ? (selectedCandidatesCount / totalCandidates) * 100 : 0;
  const decidedTotal = selectedCandidatesCount + rejectedCandidatesCount;
  const decidedSelectionRate =
    decidedTotal > 0 ? (selectedCandidatesCount / decidedTotal) * 100 : 0;

  const totalEvaluations = evaluations.length;
  const avgComm =
    totalEvaluations > 0
      ? evaluations.reduce((acc, e) => acc + e.communicationScore, 0) / totalEvaluations
      : 0;
  const avgTech =
    totalEvaluations > 0
      ? evaluations.reduce((acc, e) => acc + e.technicalScore, 0) / totalEvaluations
      : 0;
  const avgProblem =
    totalEvaluations > 0
      ? evaluations.reduce((acc, e) => acc + e.problemSolvingScore, 0) / totalEvaluations
      : 0;
  const avgOverall =
    totalEvaluations > 0
      ? evaluations.reduce((acc, e) => acc + e.overallScore, 0) / totalEvaluations
      : 0;

  const recommendationCounts = RECOMMENDATIONS.map((rec) => ({
    recommendation: rec,
    count: evaluations.filter((e) => e.recommendation === rec).length,
  }));

  return {
    totalCandidates,
    totalInterviews,
    scheduledCount,
    completedCount,
    cancelledCount,
    interviewCompletionRate,
    selectedCandidatesCount,
    rejectedCandidatesCount,
    onHoldCandidatesCount,
    overallSelectionRate,
    decidedTotal,
    decidedSelectionRate,
    totalEvaluations,
    avgComm,
    avgTech,
    avgProblem,
    avgOverall,
    recommendationCounts,
  };
}
