import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  type ApplicationStage,
  type Candidate,
  type Evaluation,
  type Interview,
  type NavSection,
} from '../types/recruitment';
import {
  computeDashboardKpis,
  computePipelineStageMetrics,
} from '../utils/recruitmentMetrics';
import {
  getInterviewStatusStyle,
  getRecommendationStyle,
  getStageBarColor,
} from '../utils/statusStyles';

interface DashboardViewProps {
  candidates: Candidate[];
  interviews: Interview[];
  evaluations: Evaluation[];
  loading: boolean;
  onNavigate: (section: NavSection, stageFilter?: ApplicationStage | 'All') => void;
  onOpenProfile: (candidate: Candidate) => void;
  onEvaluateInterview: (interview: Interview) => void;
}

export function DashboardView({
  candidates,
  interviews,
  evaluations,
  loading,
  onNavigate,
  onOpenProfile,
  onEvaluateInterview,
}: DashboardViewProps) {
  const {
    totalCandidates,
    underScreening,
    interviewsScheduled,
    interviewsCompleted,
    selectedCandidates,
    rejectedCandidates,
  } = computeDashboardKpis(candidates, interviews);

  const kpis = [
    {
      label: 'Total Candidates',
      value: totalCandidates,
      sublabel: 'Active talent pool',
      icon: Users,
      accent: 'text-[#0B2545]',
      onClick: () => onNavigate('candidates', 'All'),
    },
    {
      label: 'Under Screening',
      value: underScreening,
      sublabel: 'In initial review',
      icon: Clock,
      accent: 'text-[#13315C]',
      onClick: () => onNavigate('candidates', 'Screening'),
    },
    {
      label: 'Interviews Scheduled',
      value: interviewsScheduled,
      sublabel: 'Upcoming sessions',
      icon: CalendarClock,
      accent: 'text-[#0D9488]',
      onClick: () => onNavigate('interviews'),
    },
    {
      label: 'Interviews Completed',
      value: interviewsCompleted,
      sublabel: 'Sessions conducted',
      icon: CheckCircle2,
      accent: 'text-indigo-700',
      onClick: () => onNavigate('interviews'),
    },
    {
      label: 'Selected Candidates',
      value: selectedCandidates,
      sublabel: 'Approved for offer',
      icon: UserCheck,
      accent: 'text-emerald-700',
      onClick: () => onNavigate('candidates', 'Selected'),
    },
    {
      label: 'Rejected Candidates',
      value: rejectedCandidates,
      sublabel: 'Closed applications',
      icon: UserX,
      accent: 'text-red-700',
      onClick: () => onNavigate('candidates', 'Rejected'),
    },
  ];

  const stageCounts = computePipelineStageMetrics(candidates);

  const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const upcomingInterviews = interviews
    .filter((i) => i.interviewStatus === 'Scheduled' || i.interviewStatus === 'Rescheduled')
    .sort((a, b) => `${a.interviewDate} ${a.interviewTime}`.localeCompare(`${b.interviewDate} ${b.interviewTime}`))
    .slice(0, 5);

  const recentEvaluations = [...evaluations]
    .sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate))
    .slice(0, 5);

  const workflowSteps: { step: string; target: NavSection; metric: string }[] = [
    {
      step: '01. Registration',
      target: 'candidates',
      metric: `${totalCandidates} Profiles`,
    },
    {
      step: '02. Screening',
      target: 'applications',
      metric: `${candidates.filter((c) => ['New Application', 'Screening', 'Shortlisted'].includes(c.status)).length} Active`,
    },
    {
      step: '03. Scheduling',
      target: 'interviews',
      metric: `${interviewsScheduled} Upcoming`,
    },
    {
      step: '04. Evaluation',
      target: 'evaluations',
      metric: `${evaluations.length} Scorecards`,
    },
    {
      step: '05. Final Decision',
      target: 'applications',
      metric: `${selectedCandidates + rejectedCandidates} Decided`,
    },
    {
      step: '06. Reports',
      target: 'reports',
      metric: 'Live Analytics',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-24 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-slate-100 rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section aria-label="Recruitment Key Metrics" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="bg-white border border-slate-200 hover:border-[#0D9488] rounded-lg p-4 text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 truncate">{kpi.label}</span>
                <Icon className={`w-4 h-4 shrink-0 ${kpi.accent}`} />
              </div>
              <div className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${kpi.accent}`}>
                {kpi.value}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 truncate">{kpi.sublabel}</div>
            </button>
          );
        })}
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Orane End-to-End Recruitment Workflow
            </h2>
            <p className="text-xs text-slate-500">
              Navigate directly to any operational stage across the recruitment lifecycle.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Open Executive Reports</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {workflowSteps.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="p-3 bg-slate-50 hover:bg-teal-50/50 border border-slate-200 hover:border-[#0D9488] rounded-md text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-[#0B2545] truncate">{item.step}</div>
              <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-600 truncate">
                {item.metric}
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pipeline Distribution by Stage
              </h2>
              <p className="text-xs text-slate-500">
                Real-time distribution across all 8 recruitment stages
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('applications')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
            >
              <span>Manage Pipeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {stageCounts.map(({ stage, count }) => {
              const pct = totalCandidates > 0 ? Math.round((count / totalCandidates) * 100) : 0;
              const widthPct = Math.round((count / maxStageCount) * 100);
              return (
                <div key={stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate('candidates', stage)}
                      className="font-medium text-slate-700 hover:text-[#0D9488] cursor-pointer"
                    >
                      {stage}
                    </button>
                    <span className="font-mono tabular-nums text-slate-600">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full rounded-sm transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: getStageBarColor(stage),
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming Scheduled Interviews
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('interviews')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
              >
                <span>All Schedules</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingInterviews.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No upcoming interviews currently scheduled.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {upcomingInterviews.map((iv) => {
                  const cand = candidates.find((c) => c.id === iv.candidateDocId);
                  return (
                    <div key={iv.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {cand ? (
                            <button
                              type="button"
                              onClick={() => onOpenProfile(cand)}
                              className="text-xs font-semibold text-slate-900 hover:text-[#0D9488] truncate cursor-pointer"
                            >
                              {iv.candidateName}
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {iv.candidateName}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">·</span>
                          <span className="text-[11px] text-slate-600 truncate">
                            {iv.interviewType}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {iv.interviewDate} at {iv.interviewTime} · Panel: {iv.interviewerName}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`text-[11px] ${getInterviewStatusStyle(iv.interviewStatus)}`}>
                          {iv.interviewStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => onEvaluateInterview(iv)}
                          className="text-xs font-medium text-[#0D9488] hover:text-[#0F766E] cursor-pointer"
                        >
                          Evaluate
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Interview Evaluations
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('evaluations')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
              >
                <span>All Scorecards</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentEvaluations.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No interview evaluations submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentEvaluations.map((ev) => (
                  <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {ev.candidateName} ·{' '}
                        <span className="font-normal text-slate-600">{ev.appliedPosition}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Reviewer: {ev.interviewerName} · {ev.evaluationDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
                        {ev.overallScore.toFixed(1)}/10
                      </span>
                      <span className={`text-[11px] ${getRecommendationStyle(ev.recommendation)}`}>
                        {ev.recommendation}
                      </span>
                    </div>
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
