import { useEffect, useState, type FormEvent } from 'react';
import { Database, RotateCcw, Save } from 'lucide-react';
import type { WorkspaceSettings } from '../types/recruitment';
import { validateWorkspaceSettings, type ValidationErrors } from '../utils/validation';

interface SettingsViewProps {
  settings: WorkspaceSettings;
  counts: {
    candidates: number;
    interviews: number;
    evaluations: number;
  };
  saving: boolean;
  onSaveSettings: (
    updated: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>
  ) => Promise<void>;
  onRequestResetSampleData: () => void;
}

export function SettingsView({
  settings,
  counts,
  saving,
  onSaveSettings,
  onRequestResetSampleData,
}: SettingsViewProps) {
  const [form, setForm] = useState({
    organizationName: settings.organizationName,
    departmentName: settings.departmentName,
    defaultInterviewDuration: settings.defaultInterviewDuration,
    passingScoreThreshold: settings.passingScoreThreshold,
    autoSyncPipeline: settings.autoSyncPipeline,
  });
  const [errors, setErrors] = useState<
    ValidationErrors<
      'organizationName' | 'departmentName' | 'defaultInterviewDuration' | 'passingScoreThreshold'
    >
  >({});

  useEffect(() => {
    setForm({
      organizationName: settings.organizationName,
      departmentName: settings.departmentName,
      defaultInterviewDuration: settings.defaultInterviewDuration,
      passingScoreThreshold: settings.passingScoreThreshold,
      autoSyncPipeline: settings.autoSyncPipeline,
    });
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationErrors = validateWorkspaceSettings(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    await onSaveSettings(form);
  }

  return (
    <div className="max-w-4xl space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 className="text-base font-semibold text-slate-900">
            Workspace &amp; Recruitment Policy Settings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configuration stored persistently in Firestore for your Orane TalentDesk workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-org" className="block text-xs font-medium text-slate-700 mb-1">
                Organization Name
              </label>
              <input
                id="set-org"
                type="text"
                value={form.organizationName}
                onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
              />
              {errors.organizationName && (
                <p className="mt-1 text-xs text-red-600">{errors.organizationName}</p>
              )}
            </div>

            <div>
              <label htmlFor="set-dept" className="block text-xs font-medium text-slate-700 mb-1">
                Department / Team Label
              </label>
              <input
                id="set-dept"
                type="text"
                value={form.departmentName}
                onChange={(e) => setForm({ ...form, departmentName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0D9488]"
              />
              {errors.departmentName && (
                <p className="mt-1 text-xs text-red-600">{errors.departmentName}</p>
              )}
            </div>

            <div>
              <label htmlFor="set-duration" className="block text-xs font-medium text-slate-700 mb-1">
                Default Interview Duration (Minutes)
              </label>
              <input
                id="set-duration"
                type="number"
                min={15}
                max={180}
                value={form.defaultInterviewDuration}
                onChange={(e) =>
                  setForm({ ...form, defaultInterviewDuration: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md font-mono tabular-nums focus:outline-none focus:border-[#0D9488]"
              />
              {errors.defaultInterviewDuration && (
                <p className="mt-1 text-xs text-red-600">{errors.defaultInterviewDuration}</p>
              )}
            </div>

            <div>
              <label htmlFor="set-threshold" className="block text-xs font-medium text-slate-700 mb-1">
                Evaluation Passing Score Benchmark (1–10)
              </label>
              <input
                id="set-threshold"
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={form.passingScoreThreshold}
                onChange={(e) =>
                  setForm({ ...form, passingScoreThreshold: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md font-mono tabular-nums focus:outline-none focus:border-[#0D9488]"
              />
              {errors.passingScoreThreshold && (
                <p className="mt-1 text-xs text-red-600">{errors.passingScoreThreshold}</p>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-start gap-3">
            <input
              id="set-autosync"
              type="checkbox"
              checked={form.autoSyncPipeline}
              onChange={(e) => setForm({ ...form, autoSyncPipeline: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
            />
            <div>
              <label htmlFor="set-autosync" className="text-sm font-medium text-slate-900">
                Automatically synchronize candidate pipeline stage
              </label>
              <p className="text-xs text-slate-500 mt-0.5">
                When enabled, scheduling an interview updates the candidate stage to &ldquo;Interview Scheduled&rdquo;, and submitting an evaluation updates the stage based on the hiring recommendation.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <Database className="w-4 h-4 text-[#0B2545]" />
          <h2 className="text-base font-semibold text-slate-900">
            Firestore Dataset &amp; Sample Simulation Records
          </h2>
        </div>
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-medium text-slate-900">
              Current Persistent Workspace Records
            </div>
            <div className="text-xs text-slate-600 font-mono tabular-nums">
              {counts.candidates} Candidates · {counts.interviews} Interviews ·{' '}
              {counts.evaluations} Evaluations
            </div>
            <p className="text-xs text-slate-500 max-w-xl pt-1">
              Restore the standardized 22 fictional Orane synthetic candidates, 13 interview schedules, and 8 evaluations in Firestore for clean recruitment workflow reviews.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestResetSampleData}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0B2545] bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Dataset</span>
          </button>
        </div>
      </section>
    </div>
  );
}
