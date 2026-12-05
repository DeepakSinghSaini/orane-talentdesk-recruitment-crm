import { useCallback, useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { AuthGate } from './components/AuthGate';
import { CandidateFormModal } from './components/CandidateFormModal';
import { CandidateProfileModal } from './components/CandidateProfileModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EvaluationFormModal } from './components/EvaluationFormModal';
import { InterviewFormModal } from './components/InterviewFormModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  cancelInterviewRecord,
  cleanExistingDemoRecords,
  createCandidateRecord,
  createEvaluationRecord,
  createInterviewRecord,
  DEFAULT_WORKSPACE_SETTINGS,
  deleteCandidateRecord,
  deleteEvaluationRecord,
  deleteInterviewRecord,
  ensureInitialWorkspaceSetup,
  resetSampleDataset,
  saveWorkspaceSettings,
  updateCandidateRecord,
  updateCandidateStatus,
  updateEvaluationRecord,
  updateInterviewRecord,
} from './services/firestoreService';
import type {
  ApplicationStage,
  Candidate,
  CandidateInput,
  Evaluation,
  EvaluationInput,
  Interview,
  InterviewInput,
  NavSection,
  ToastMessage,
  WorkspaceSettings,
} from './types/recruitment';
import { normalizeCandidateStatus } from './utils/recruitmentMetrics';
import { ApplicationsView } from './views/ApplicationsView';
import { CandidatesView } from './views/CandidatesView';
import { DashboardView } from './views/DashboardView';
import { EvaluationsView } from './views/EvaluationsView';
import { InterviewsView } from './views/InterviewsView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';

function TalentDeskWorkspace() {
  const { user, authReady, signOutUser } = useAuth();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [candidatesStageFilter, setCandidatesStageFilter] = useState<ApplicationStage | 'All'>('All');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings>({
    ...DEFAULT_WORKSPACE_SETTINGS,
    ownerId: '',
  });

  const [dataLoading, setDataLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Candidate modals
  const [candidateModal, setCandidateModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    candidateId: string | null;
  }>({ open: false, mode: 'create', candidateId: null });
  const [profileCandidateId, setProfileCandidateId] = useState<string | null>(null);
  const [deleteCandidateTarget, setDeleteCandidateTarget] = useState<Candidate | null>(null);

  // Interview modals
  const [interviewModal, setInterviewModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    interview: Interview | null;
    preselectedCandidate: Candidate | null;
  }>({ open: false, mode: 'create', interview: null, preselectedCandidate: null });
  const [cancelInterviewTarget, setCancelInterviewTarget] = useState<Interview | null>(null);
  const [deleteInterviewTarget, setDeleteInterviewTarget] = useState<Interview | null>(null);

  // Evaluation modals
  const [evaluationModal, setEvaluationModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    evaluation: Evaluation | null;
    preselectedCandidate: Candidate | null;
    preselectedInterview: Interview | null;
  }>({
    open: false,
    mode: 'create',
    evaluation: null,
    preselectedCandidate: null,
    preselectedInterview: null,
  });
  const [deleteEvaluationTarget, setDeleteEvaluationTarget] = useState<Evaluation | null>(null);

  // Sample dataset reset confirmation
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const uid = user?.uid ?? '';

  useEffect(() => {
    if (!authReady || !uid) return;

    let active = true;
    setDataLoading(true);

    let unsubCandidates: (() => void) | undefined;
    let unsubInterviews: (() => void) | undefined;
    let unsubEvaluations: (() => void) | undefined;

    async function initWorkspace() {
      try {
        const loadedSettings = await ensureInitialWorkspaceSetup(uid);
        const cleanupResult = await cleanExistingDemoRecords(uid);
        if (!active) return;
        setSettings(loadedSettings);
        const linkedCleaned = cleanupResult.interviewsUpdated + cleanupResult.evaluationsUpdated;
        if (cleanupResult.candidatesUpdated > 0 || linkedCleaned > 0) {
          pushToast(
            'success',
            'Candidate records updated',
            `Standardized ${cleanupResult.candidatesUpdated} candidate profiles and ${linkedCleaned} linked records in Firestore.`
          );
        }

        const candQuery = query(
          collection(db, 'candidates'),
          where('ownerId', '==', uid),
          limit(200)
        );
        const intQuery = query(
          collection(db, 'interviews'),
          where('ownerId', '==', uid),
          limit(200)
        );
        const evalQuery = query(
          collection(db, 'evaluations'),
          where('ownerId', '==', uid),
          limit(200)
        );

        let candLoaded = false;
        let intLoaded = false;
        let evalLoaded = false;
        const markReady = () => {
          if (candLoaded && intLoaded && evalLoaded && active) {
            setDataLoading(false);
          }
        };

        unsubCandidates = onSnapshot(
          candQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => {
                const raw = d.data() as Omit<Candidate, 'id'>;
                return {
                  id: d.id,
                  ...raw,
                  status: normalizeCandidateStatus(raw.status),
                };
              })
              .sort((a, b) => a.candidateId.localeCompare(b.candidateId));
            setCandidates(list);
            candLoaded = true;
            markReady();
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'candidates');
          }
        );

        unsubInterviews = onSnapshot(
          intQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Interview, 'id'>) }))
              .sort((a, b) => b.interviewDate.localeCompare(a.interviewDate));
            setInterviews(list);
            intLoaded = true;
            markReady();
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'interviews');
          }
        );

        unsubEvaluations = onSnapshot(
          evalQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Evaluation, 'id'>) }))
              .sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
            setEvaluations(list);
            evalLoaded = true;
            markReady();
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'evaluations');
          }
        );
      } catch (error) {
        if (active) {
          setDataLoading(false);
          pushToast(
            'error',
            'Failed to load workspace data',
            error instanceof Error ? error.message : 'Please refresh to retry.'
          );
        }
      }
    }

    void initWorkspace();

    return () => {
      active = false;
      unsubCandidates?.();
      unsubInterviews?.();
      unsubEvaluations?.();
    };
  }, [authReady, uid, pushToast]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-md bg-[#0B2545] text-white flex items-center justify-center font-semibold text-sm mx-auto">
            O
          </div>
          <p className="text-xs text-slate-500">Initializing Orane TalentDesk...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const profileCandidate = profileCandidateId
    ? candidates.find((c) => c.id === profileCandidateId) ?? null
    : null;

  const editingCandidate = candidateModal.candidateId
    ? candidates.find((c) => c.id === candidateModal.candidateId) ?? null
    : null;

  function handleNavigate(section: NavSection, stageFilter?: ApplicationStage | 'All') {
    if (stageFilter !== undefined) {
      setCandidatesStageFilter(stageFilter);
    } else if (section === 'candidates') {
      setCandidatesStageFilter('All');
    }
    setActiveSection(section);
  }

  function handleTopBarPrimaryAction() {
    if (activeSection === 'interviews') {
      setInterviewModal({
        open: true,
        mode: 'create',
        interview: null,
        preselectedCandidate: null,
      });
    } else if (activeSection === 'evaluations') {
      setEvaluationModal({
        open: true,
        mode: 'create',
        evaluation: null,
        preselectedCandidate: null,
        preselectedInterview: null,
      });
    } else {
      setCandidateModal({ open: true, mode: 'create', candidateId: null });
    }
  }

  // Handlers
  async function handleSaveCandidate(input: CandidateInput) {
    setSubmitting(true);
    const snapshotCandidate = editingCandidate;
    try {
      if (candidateModal.mode === 'create') {
        await createCandidateRecord(uid, input);
        pushToast('success', 'Candidate registered', `${input.fullName} (${input.candidateId}) added.`);
      } else if (snapshotCandidate) {
        setCandidates((prev) =>
          prev.map((c) => (c.id === snapshotCandidate.id ? { ...c, ...input } : c))
        );
        await updateCandidateRecord(snapshotCandidate.id, input, interviews, evaluations);
        pushToast('success', 'Candidate updated', `${input.fullName} record saved.`);
      }
      setCandidateModal({ open: false, mode: 'create', candidateId: null });
    } catch (error) {
      if (candidateModal.mode === 'edit' && snapshotCandidate) {
        setCandidates((prev) =>
          prev.map((c) => (c.id === snapshotCandidate.id ? snapshotCandidate : c))
        );
      }
      pushToast(
        'error',
        'Unable to save candidate',
        error instanceof Error ? error.message : 'Please check your input and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStageChange(candidate: Candidate, stage: ApplicationStage) {
    const previousStatus = candidate.status;
    if (previousStatus === stage) return;

    // Optimistically sync single shared candidates state so all views update immediately
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidate.id ? { ...c, status: stage } : c))
    );

    try {
      await updateCandidateStatus(candidate.id, stage);
      pushToast('success', 'Pipeline stage updated', `${candidate.fullName} moved to ${stage}.`);
    } catch (error) {
      // Rollback optimistic update if Firestore write fails
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidate.id ? { ...c, status: previousStatus } : c))
      );
      pushToast(
        'error',
        'Stage update failed',
        error instanceof Error ? error.message : 'Could not update stage.'
      );
    }
  }

  async function handleConfirmDeleteCandidate() {
    if (!deleteCandidateTarget) return;
    setSubmitting(true);
    try {
      await deleteCandidateRecord(uid, deleteCandidateTarget.id, interviews, evaluations);
      if (profileCandidateId === deleteCandidateTarget.id) {
        setProfileCandidateId(null);
      }
      pushToast(
        'success',
        'Candidate deleted',
        `${deleteCandidateTarget.fullName} and linked records removed.`
      );
      setDeleteCandidateTarget(null);
    } catch (error) {
      pushToast(
        'error',
        'Delete failed',
        error instanceof Error ? error.message : 'Could not delete candidate.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveInterview(input: InterviewInput, candidate: Candidate) {
    setSubmitting(true);
    try {
      if (interviewModal.mode === 'create') {
        await createInterviewRecord(uid, input, candidate, settings.autoSyncPipeline);
        pushToast(
          'success',
          'Interview scheduled',
          `${input.interviewType} for ${candidate.fullName} on ${input.interviewDate}.`
        );
      } else if (interviewModal.interview) {
        await updateInterviewRecord(
          interviewModal.interview.id,
          input,
          candidate,
          settings.autoSyncPipeline
        );
        pushToast('success', 'Interview updated', `Schedule updated for ${candidate.fullName}.`);
      }
      setInterviewModal({
        open: false,
        mode: 'create',
        interview: null,
        preselectedCandidate: null,
      });
    } catch (error) {
      pushToast(
        'error',
        'Unable to save interview',
        error instanceof Error ? error.message : 'Please verify details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmCancelInterview() {
    if (!cancelInterviewTarget) return;
    setSubmitting(true);
    try {
      await cancelInterviewRecord(cancelInterviewTarget.id);
      pushToast(
        'info',
        'Interview cancelled',
        `Session for ${cancelInterviewTarget.candidateName} marked as Cancelled.`
      );
      setCancelInterviewTarget(null);
    } catch (error) {
      pushToast(
        'error',
        'Cancellation failed',
        error instanceof Error ? error.message : 'Could not cancel interview.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkInterviewCompleted(interview: Interview) {
    try {
      const candidate = candidates.find((c) => c.id === interview.candidateDocId);
      await updateInterviewRecord(
        interview.id,
        {
          candidateDocId: interview.candidateDocId,
          candidateId: interview.candidateId,
          candidateName: interview.candidateName,
          appliedPosition: interview.appliedPosition,
          interviewerName: interview.interviewerName,
          interviewDate: interview.interviewDate,
          interviewTime: interview.interviewTime,
          interviewType: interview.interviewType,
          interviewStatus: 'Completed',
          meetingNotes: interview.meetingNotes,
        },
        candidate,
        settings.autoSyncPipeline
      );
      pushToast(
        'success',
        'Interview completed',
        `${interview.candidateName} interview marked Completed.`
      );
    } catch (error) {
      pushToast(
        'error',
        'Update failed',
        error instanceof Error ? error.message : 'Could not mark interview completed.'
      );
    }
  }

  async function handleConfirmDeleteInterview() {
    if (!deleteInterviewTarget) return;
    setSubmitting(true);
    try {
      await deleteInterviewRecord(deleteInterviewTarget.id);
      pushToast(
        'success',
        'Schedule removed',
        `Interview record for ${deleteInterviewTarget.candidateName} deleted.`
      );
      setDeleteInterviewTarget(null);
    } catch (error) {
      pushToast(
        'error',
        'Delete failed',
        error instanceof Error ? error.message : 'Could not delete interview.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEvaluation(
    input: EvaluationInput,
    candidate: Candidate,
    linkedInterview: Interview | undefined
  ) {
    setSubmitting(true);
    try {
      if (evaluationModal.mode === 'create') {
        await createEvaluationRecord(
          uid,
          input,
          candidate,
          linkedInterview,
          settings.autoSyncPipeline
        );
        pushToast(
          'success',
          'Evaluation submitted',
          `${candidate.fullName} scored ${input.overallScore.toFixed(1)}/10 (${input.recommendation}).`
        );
      } else if (evaluationModal.evaluation) {
        await updateEvaluationRecord(
          evaluationModal.evaluation.id,
          input,
          candidate,
          settings.autoSyncPipeline
        );
        pushToast('success', 'Evaluation updated', `Scorecard for ${candidate.fullName} updated.`);
      }
      setEvaluationModal({
        open: false,
        mode: 'create',
        evaluation: null,
        preselectedCandidate: null,
        preselectedInterview: null,
      });
    } catch (error) {
      pushToast(
        'error',
        'Unable to save evaluation',
        error instanceof Error ? error.message : 'Please check all fields and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDeleteEvaluation() {
    if (!deleteEvaluationTarget) return;
    setSubmitting(true);
    try {
      await deleteEvaluationRecord(deleteEvaluationTarget.id);
      pushToast(
        'success',
        'Evaluation deleted',
        `Scorecard for ${deleteEvaluationTarget.candidateName} removed.`
      );
      setDeleteEvaluationTarget(null);
    } catch (error) {
      pushToast(
        'error',
        'Delete failed',
        error instanceof Error ? error.message : 'Could not delete evaluation.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveSettings(updated: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>) {
    setSubmitting(true);
    try {
      await saveWorkspaceSettings(uid, updated);
      setSettings((prev) => ({ ...prev, ...updated }));
      pushToast('success', 'Settings saved', 'Workspace configuration updated in Firestore.');
    } catch (error) {
      pushToast(
        'error',
        'Settings update failed',
        error instanceof Error ? error.message : 'Could not save settings.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmResetSampleData() {
    setSubmitting(true);
    try {
      await resetSampleDataset(uid);
      setResetConfirmOpen(false);
      pushToast(
        'success',
        'Sample dataset restored',
        '22 synthetic candidates, 13 interviews, and 8 evaluations loaded.'
      );
    } catch (error) {
      pushToast(
        'error',
        'Reset failed',
        error instanceof Error ? error.message : 'Could not reset sample data.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={(sec) => handleNavigate(sec)}
        organizationName={settings.organizationName}
        departmentName={settings.departmentName}
        counts={{
          candidates: candidates.length,
          interviews: interviews.length,
          evaluations: evaluations.length,
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          organizationName={settings.organizationName}
          user={user}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={handleTopBarPrimaryAction}
          onSignOut={() => void signOutUser()}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              candidates={candidates}
              interviews={interviews}
              evaluations={evaluations}
              loading={dataLoading}
              onNavigate={handleNavigate}
              onOpenProfile={(c) => setProfileCandidateId(c.id)}
              onEvaluateInterview={(iv) => {
                setEvaluationModal({
                  open: true,
                  mode: 'create',
                  evaluation: null,
                  preselectedCandidate: null,
                  preselectedInterview: iv,
                });
              }}
            />
          )}

          {activeSection === 'candidates' && (
            <CandidatesView
              key={candidatesStageFilter}
              candidates={candidates}
              loading={dataLoading}
              initialStageFilter={candidatesStageFilter}
              onOpenCreate={() =>
                setCandidateModal({ open: true, mode: 'create', candidateId: null })
              }
              onOpenEdit={(c) =>
                setCandidateModal({ open: true, mode: 'edit', candidateId: c.id })
              }
              onOpenProfile={(c) => setProfileCandidateId(c.id)}
              onRequestDelete={(c) => setDeleteCandidateTarget(c)}
              onUpdateStage={handleStageChange}
            />
          )}

          {activeSection === 'applications' && (
            <ApplicationsView
              candidates={candidates}
              loading={dataLoading}
              onUpdateStage={handleStageChange}
              onOpenProfile={(c) => setProfileCandidateId(c.id)}
              onOpenCreate={() =>
                setCandidateModal({ open: true, mode: 'create', candidateId: null })
              }
            />
          )}

          {activeSection === 'interviews' && (
            <InterviewsView
              interviews={interviews}
              candidates={candidates}
              loading={dataLoading}
              onOpenCreate={() =>
                setInterviewModal({
                  open: true,
                  mode: 'create',
                  interview: null,
                  preselectedCandidate: null,
                })
              }
              onOpenEdit={(iv) =>
                setInterviewModal({
                  open: true,
                  mode: 'edit',
                  interview: iv,
                  preselectedCandidate: null,
                })
              }
              onRequestCancel={(iv) => setCancelInterviewTarget(iv)}
              onRequestDelete={(iv) => setDeleteInterviewTarget(iv)}
              onMarkCompleted={handleMarkInterviewCompleted}
              onEvaluateInterview={(iv) =>
                setEvaluationModal({
                  open: true,
                  mode: 'create',
                  evaluation: null,
                  preselectedCandidate: null,
                  preselectedInterview: iv,
                })
              }
            />
          )}

          {activeSection === 'evaluations' && (
            <EvaluationsView
              evaluations={evaluations}
              candidates={candidates}
              passingThreshold={settings.passingScoreThreshold}
              loading={dataLoading}
              onOpenCreate={() =>
                setEvaluationModal({
                  open: true,
                  mode: 'create',
                  evaluation: null,
                  preselectedCandidate: null,
                  preselectedInterview: null,
                })
              }
              onOpenEdit={(ev) =>
                setEvaluationModal({
                  open: true,
                  mode: 'edit',
                  evaluation: ev,
                  preselectedCandidate: null,
                  preselectedInterview: null,
                })
              }
              onRequestDelete={(ev) => setDeleteEvaluationTarget(ev)}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              candidates={candidates}
              interviews={interviews}
              evaluations={evaluations}
              loading={dataLoading}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              counts={{
                candidates: candidates.length,
                interviews: interviews.length,
                evaluations: evaluations.length,
              }}
              saving={submitting}
              onSaveSettings={handleSaveSettings}
              onRequestResetSampleData={() => setResetConfirmOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <CandidateFormModal
        open={candidateModal.open}
        mode={candidateModal.mode}
        initialCandidate={editingCandidate}
        existingCandidates={candidates}
        submitting={submitting}
        onClose={() => setCandidateModal({ open: false, mode: 'create', candidateId: null })}
        onSubmit={handleSaveCandidate}
      />

      <CandidateProfileModal
        candidate={profileCandidate}
        interviews={interviews}
        evaluations={evaluations}
        onClose={() => setProfileCandidateId(null)}
        onEdit={(c) => setCandidateModal({ open: true, mode: 'edit', candidateId: c.id })}
        onDelete={(c) => setDeleteCandidateTarget(c)}
        onChangeStage={handleStageChange}
        onScheduleInterview={(c) => {
          setProfileCandidateId(null);
          setInterviewModal({
            open: true,
            mode: 'create',
            interview: null,
            preselectedCandidate: c,
          });
        }}
        onRecordEvaluation={(c, interviewId) => {
          setProfileCandidateId(null);
          const matchedInt = interviewId
            ? interviews.find((i) => i.id === interviewId) ?? null
            : null;
          setEvaluationModal({
            open: true,
            mode: 'create',
            evaluation: null,
            preselectedCandidate: c,
            preselectedInterview: matchedInt,
          });
        }}
      />

      <InterviewFormModal
        open={interviewModal.open}
        mode={interviewModal.mode}
        initialInterview={interviewModal.interview}
        preselectedCandidate={interviewModal.preselectedCandidate}
        candidates={candidates}
        submitting={submitting}
        onClose={() =>
          setInterviewModal({
            open: false,
            mode: 'create',
            interview: null,
            preselectedCandidate: null,
          })
        }
        onSubmit={handleSaveInterview}
      />

      <EvaluationFormModal
        open={evaluationModal.open}
        mode={evaluationModal.mode}
        initialEvaluation={evaluationModal.evaluation}
        preselectedCandidate={evaluationModal.preselectedCandidate}
        preselectedInterview={evaluationModal.preselectedInterview}
        candidates={candidates}
        interviews={interviews}
        passingThreshold={settings.passingScoreThreshold}
        submitting={submitting}
        onClose={() =>
          setEvaluationModal({
            open: false,
            mode: 'create',
            evaluation: null,
            preselectedCandidate: null,
            preselectedInterview: null,
          })
        }
        onSubmit={handleSaveEvaluation}
      />

      {/* Confirmations */}
      <ConfirmDialog
        open={Boolean(deleteCandidateTarget)}
        title="Delete Candidate Record"
        description={
          deleteCandidateTarget
            ? `Are you sure you want to permanently delete ${deleteCandidateTarget.fullName} (${deleteCandidateTarget.candidateId})? Any linked interview schedules and evaluations will also be removed.`
            : ''
        }
        confirmLabel="Delete Candidate"
        destructive
        loading={submitting}
        onConfirm={() => void handleConfirmDeleteCandidate()}
        onCancel={() => setDeleteCandidateTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelInterviewTarget)}
        title="Cancel Interview Session"
        description={
          cancelInterviewTarget
            ? `Cancel the ${cancelInterviewTarget.interviewType} for ${cancelInterviewTarget.candidateName} scheduled on ${cancelInterviewTarget.interviewDate} at ${cancelInterviewTarget.interviewTime}? Cancelled sessions cannot be reopened.`
            : ''
        }
        confirmLabel="Cancel Interview"
        destructive
        loading={submitting}
        onConfirm={() => void handleConfirmCancelInterview()}
        onCancel={() => setCancelInterviewTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteInterviewTarget)}
        title="Delete Interview Record"
        description={
          deleteInterviewTarget
            ? `Remove the interview record for ${deleteInterviewTarget.candidateName} (${deleteInterviewTarget.interviewDate}) from Firestore?`
            : ''
        }
        confirmLabel="Delete Record"
        destructive
        loading={submitting}
        onConfirm={() => void handleConfirmDeleteInterview()}
        onCancel={() => setDeleteInterviewTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteEvaluationTarget)}
        title="Delete Evaluation Scorecard"
        description={
          deleteEvaluationTarget
            ? `Permanently delete the evaluation scorecard for ${deleteEvaluationTarget.candidateName} by ${deleteEvaluationTarget.interviewerName}?`
            : ''
        }
        confirmLabel="Delete Scorecard"
        destructive
        loading={submitting}
        onConfirm={() => void handleConfirmDeleteEvaluation()}
        onCancel={() => setDeleteEvaluationTarget(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Sample Recruitment Dataset"
        description="This will replace all current candidates, interview schedules, and evaluations in your workspace with the 22 standardized fictional Orane sample records."
        confirmLabel="Reset & Load Sample Data"
        loading={submitting}
        onConfirm={() => void handleConfirmResetSampleData()}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <TalentDeskWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
