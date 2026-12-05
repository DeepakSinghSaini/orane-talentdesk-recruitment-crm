import { Building2, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const WORKFLOW_HIGHLIGHTS = [
  'Candidate Registration & Resume Indexing',
  '8-Stage Recruitment Pipeline Tracking',
  'Structured Interview Scheduling & Panel Logistics',
  'Competency Scorecard Evaluation & Live Analytics',
];

export function AuthGate() {
  const { signInWithGoogle, signingIn, authError } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-md bg-[#0B2545] text-white flex items-center justify-center font-semibold text-sm">
              O
            </div>
            <span className="text-base font-semibold tracking-tight text-[#0B2545]">
              Orane TalentDesk
            </span>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
            Enterprise Recruitment Management System
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="lg:col-span-7 bg-[#0B2545] text-white p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-teal-300">
                <Building2 className="w-4 h-4" />
                <span>Orane People Operations</span>
              </div>
              <h1 className="mt-4 text-2xl sm:text-3xl font-semibold tracking-tight leading-snug text-balance">
                Centralized Recruitment Pipeline & Interview Intelligence
              </h1>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-xl">
                Modeled on enterprise CRM architecture to manage Orane talent acquisition end-to-end—from initial candidate registration and screening to structured panel evaluations and real-time hiring performance reports.
              </p>

              <ul className="mt-8 space-y-3 border-t border-white/10 pt-6">
                {WORKFLOW_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span>MBA Entrepreneurship & Innovation Project</span>
              <span aria-hidden="true">·</span>
              <span>Cloud Firestore Persistence</span>
              <span aria-hidden="true">·</span>
              <span>Verified Google Workspace Access</span>
            </div>
          </div>

          <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center bg-white">
            <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
              <ShieldCheck className="w-4 h-4" />
              <span>Secure Recruiter Access</span>
            </div>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              Sign in to TalentDesk
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Authenticate with your Google account to access your persistent Orane recruitment database, candidate profiles, and analytics workspace.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-5 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="mt-6 w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                />
              </svg>
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
              <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Candidate records, interview schedules, and evaluations are isolated to your authenticated workspace in Cloud Firestore.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
