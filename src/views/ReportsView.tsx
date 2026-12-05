import { Download, FileBarChart2, TrendingUp } from 'lucide-react';
import type { Candidate, Evaluation, Interview } from '../types/recruitment';
import {
  computePerformanceReport,
  computePipelineStageMetrics,
  computePositionBreakdown,
} from '../utils/recruitmentMetrics';
import { getStageBarColor } from '../utils/statusStyles';

interface ReportsViewProps {
  candidates: Candidate[];
  interviews: Interview[];
  evaluations: Evaluation[];
  loading: boolean;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsView({
  candidates,
  interviews,
  evaluations,
  loading,
}: ReportsViewProps) {
  const totalCandidates = candidates.length;

  // Report 1 calculations: Pipeline Report by Stage & by Position
  const pipelineRows = computePipelineStageMetrics(candidates);
  const maxPipelineCount = Math.max(1, ...pipelineRows.map((r) => r.count));
  const positionBreakdown = computePositionBreakdown(candidates);

  // Report 2 calculations: Recruitment Performance Report
  const {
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
  } = computePerformanceReport(candidates, interviews, evaluations);

  function handleExportPipelineCsv() {
    downloadCsv(
      'orane-recruitment-pipeline-report.csv',
      ['Recruitment Stage', 'Candidate Count', 'Share (%)'],
      pipelineRows.map((r) => [r.stage, r.count, r.sharePct.toFixed(1)])
    );
  }

  function handleExportPerformanceCsv() {
    downloadCsv(
      'orane-recruitment-performance-report.csv',
      ['Metric', 'Value'],
      [
        ['Total Candidates', totalCandidates],
        ['Total Interviews', totalInterviews],
        ['Scheduled / Rescheduled Interviews', scheduledCount],
        ['Completed Interviews', completedCount],
        ['Cancelled Interviews', cancelledCount],
        ['Interview Completion Rate (%)', interviewCompletionRate.toFixed(1)],
        ['Total Evaluations', totalEvaluations],
        ['Average Communication Score (/10)', avgComm.toFixed(2)],
        ['Average Technical Score (/10)', avgTech.toFixed(2)],
        ['Average Problem-Solving Score (/10)', avgProblem.toFixed(2)],
        ['Average Overall Score (/10)', avgOverall.toFixed(2)],
        ['Selected Candidates', selectedCandidatesCount],
        ['Rejected Candidates', rejectedCandidatesCount],
        ['On Hold Candidates', onHoldCandidatesCount],
        ['Overall Selection Rate (% of Total)', overallSelectionRate.toFixed(1)],
        ['Decided Selection Rate (% of Selected+Rejected)', decidedSelectionRate.toFixed(1)],
      ]
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-80 bg-slate-100 rounded-lg animate-pulse" />
        <div className="h-80 bg-slate-100 rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* REPORT 1: RECRUITMENT PIPELINE REPORT */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <FileBarChart2 className="w-5 h-5 text-[#0B2545] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Report 1: Recruitment Pipeline Report
              </h2>
              <p className="text-xs text-slate-500">
                Live candidate counts and distribution across all 8 Orane hiring stages (computed from {totalCandidates} active records).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportPipelineCsv}
            disabled={totalCandidates === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B2545] bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6">
            <h3 className="text-xs font-semibold text-slate-600 mb-3">
              Stage Volume Visualization
            </h3>
            <div className="border border-slate-200 rounded-md p-4 bg-white">
              <svg
                viewBox="0 0 520 260"
                className="w-full h-auto"
                role="img"
                aria-label="Recruitment Pipeline Stage Bar Chart"
              >
                {pipelineRows.map((row, idx) => {
                  const y = idx * 31 + 10;
                  const barWidth = Math.round((row.count / maxPipelineCount) * 260);
                  return (
                    <g key={row.stage}>
                      <text
                        x="0"
                        y={y + 14}
                        fill="#334155"
                        fontSize="11"
                        fontWeight="500"
                      >
                        {row.stage}
                      </text>
                      <rect
                        x="150"
                        y={y + 3}
                        width="260"
                        height="14"
                        rx="2"
                        fill="#F1F5F9"
                      />
                      <rect
                        x="150"
                        y={y + 3}
                        width={Math.max(row.count > 0 ? 4 : 0, barWidth)}
                        height="14"
                        rx="2"
                        fill={getStageBarColor(row.stage)}
                      />
                      <text
                        x="422"
                        y={y + 14}
                        fill="#0F172A"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {row.count} ({row.sharePct.toFixed(0)}%)
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-6">
            <h3 className="text-xs font-semibold text-slate-600 mb-3">
              Candidate Counts by Stage
            </h3>
            <div className="border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-2 px-3.5">Pipeline Stage</th>
                    <th className="py-2 px-3.5 text-right">Candidates</th>
                    <th className="py-2 px-3.5 text-right">Share (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {pipelineRows.map((row) => (
                    <tr key={row.stage}>
                      <td className="py-2 px-3.5 font-medium text-slate-800">{row.stage}</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                        {row.count}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-600">
                        {row.sharePct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold">
                    <td className="py-2 px-3.5 text-slate-900">Total Pipeline</td>
                    <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                      {totalCandidates}
                    </td>
                    <td className="py-2 px-3.5 text-right font-mono tabular-nums text-slate-900">
                      {totalCandidates > 0 ? '100.0%' : '0.0%'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* REPORT 2: RECRUITMENT PERFORMANCE REPORT */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <TrendingUp className="w-5 h-5 text-[#0D9488] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Report 2: Recruitment Performance Report
              </h2>
              <p className="text-xs text-slate-500">
                Interview completion progress, evaluation competency averages, selection outcomes, and conversion rates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportPerformanceCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B2545] bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 border border-slate-200 rounded-md">
              <div className="text-xs text-slate-500">Overall Selection Rate</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
                {overallSelectionRate.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {selectedCandidatesCount} selected of {totalCandidates} applicants
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-md">
              <div className="text-xs text-slate-500">Decided Offer Conversion</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#0B2545]">
                {decidedSelectionRate.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {selectedCandidatesCount} selected / {decidedTotal} decided
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-md">
              <div className="text-xs text-slate-500">Interview Completion Rate</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#0D9488]">
                {interviewCompletionRate.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {completedCount} completed / {totalInterviews - cancelledCount} active
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-md">
              <div className="text-xs text-slate-500">Mean Evaluation Score</div>
              <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-indigo-700">
                {avgOverall.toFixed(1)} / 10
              </div>
              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Across {totalEvaluations} evaluated sessions
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 border border-slate-200 rounded-md p-4">
              <h3 className="text-xs font-semibold text-slate-700 mb-3">
                Interview Progress &amp; Evaluation Outcomes
              </h3>
              <div className="space-y-4 text-xs">
                <div>
                  <div className="font-medium text-slate-800 mb-2">Interview Session Breakdown</div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Completed Interviews</span>
                      <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                        {completedCount}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Scheduled / Rescheduled</span>
                      <span className="font-mono tabular-nums text-sky-700 font-semibold">
                        {scheduledCount}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Cancelled Interviews</span>
                      <span className="font-mono tabular-nums text-red-700 font-semibold">
                        {cancelledCount}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <div className="font-medium text-slate-800 mb-2">
                    Panel Competency Score Averages
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'Communication', val: avgComm, color: '#0D9488' },
                      { label: 'Technical / Role', val: avgTech, color: '#13315C' },
                      { label: 'Problem-Solving', val: avgProblem, color: '#4F46E5' },
                    ].map((item) => (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between text-slate-600">
                          <span>{item.label}</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {item.val.toFixed(1)} / 10
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full rounded-sm"
                            style={{
                              width: `${(item.val / 10) * 100}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <div className="font-medium text-slate-800 mb-2">
                    Interviewer Recommendations ({totalEvaluations})
                  </div>
                  <div className="space-y-1.5">
                    {recommendationCounts.map((r) => (
                      <div key={r.recommendation} className="flex justify-between text-slate-600">
                        <span>{r.recommendation}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {r.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 border border-slate-200 rounded-md overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                <h3 className="text-xs font-semibold text-slate-700">
                  Selection Performance by Applied Position
                </h3>
              </div>
              {positionBreakdown.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No candidate records available for position breakdown.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <th className="py-2.5 px-4">Position</th>
                        <th className="py-2.5 px-3 text-right">Applicants</th>
                        <th className="py-2.5 px-3 text-right">In Progress</th>
                        <th className="py-2.5 px-3 text-right">Selected</th>
                        <th className="py-2.5 px-3 text-right">Rejected</th>
                        <th className="py-2.5 px-4 text-right">Selection Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {positionBreakdown.map((row) => (
                        <tr key={row.position} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {row.position}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {row.total}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {row.active}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                            {row.selected}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700">
                            {row.rejected}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {row.selRate.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
