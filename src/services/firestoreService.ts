import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SAMPLE_CANDIDATES, SAMPLE_EVALUATIONS, SAMPLE_INTERVIEWS } from '../data/sampleData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ApplicationStage,
  Candidate,
  CandidateInput,
  Evaluation,
  EvaluationInput,
  Interview,
  InterviewInput,
  WorkspaceSettings,
} from '../types/recruitment';
import {
  sanitizeCandidateInput,
  sanitizeEvaluationInput,
  sanitizeInterviewInput,
  stripDemoLabel,
} from '../utils/validation';

export interface DemoCleanupResult {
  candidatesUpdated: number;
  interviewsUpdated: number;
  evaluationsUpdated: number;
}

export const DEFAULT_WORKSPACE_SETTINGS: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'> = {
  organizationName: 'Orane',
  departmentName: 'Talent Acquisition & People Operations',
  defaultInterviewDuration: 45,
  passingScoreThreshold: 7.0,
  autoSyncPipeline: true,
};

export async function ensureInitialWorkspaceSetup(uid: string): Promise<WorkspaceSettings> {
  const settingsRef = doc(db, 'workspaceSettings', uid);
  const seedRef = doc(db, 'seedStatus', uid);

  let existingSettings: WorkspaceSettings | null = null;
  try {
    const settingsSnap = await getDoc(settingsRef);
    if (settingsSnap.exists()) {
      existingSettings = settingsSnap.data() as WorkspaceSettings;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `workspaceSettings/${uid}`);
  }

  let alreadySeeded = false;
  try {
    const seedSnap = await getDoc(seedRef);
    alreadySeeded = seedSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `seedStatus/${uid}`);
  }

  if (!alreadySeeded || !existingSettings) {
    try {
      const batch = writeBatch(db);

      if (!existingSettings) {
        const settingsPayload = {
          ...DEFAULT_WORKSPACE_SETTINGS,
          ownerId: uid,
          updatedAt: serverTimestamp(),
        };
        batch.set(settingsRef, settingsPayload);
        existingSettings = {
          ...DEFAULT_WORKSPACE_SETTINGS,
          ownerId: uid,
          updatedAt: null,
        };
      }

      if (!alreadySeeded) {
        for (const c of SAMPLE_CANDIDATES) {
          const { docKey, ...fields } = c;
          batch.set(doc(db, 'candidates', `${uid.slice(0, 8)}_${docKey}`), {
            ...fields,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const i of SAMPLE_INTERVIEWS) {
          const { docKey, candidateDocId, ...fields } = i;
          batch.set(doc(db, 'interviews', `${uid.slice(0, 8)}_${docKey}`), {
            ...fields,
            candidateDocId: `${uid.slice(0, 8)}_${candidateDocId}`,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const e of SAMPLE_EVALUATIONS) {
          const { docKey, candidateDocId, interviewId, ...fields } = e;
          batch.set(doc(db, 'evaluations', `${uid.slice(0, 8)}_${docKey}`), {
            ...fields,
            candidateDocId: `${uid.slice(0, 8)}_${candidateDocId}`,
            interviewId: interviewId ? `${uid.slice(0, 8)}_${interviewId}` : '',
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        batch.set(seedRef, {
          seeded: true,
          ownerId: uid,
          seededAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'workspace-bootstrap');
    }
  }

  return (
    existingSettings ?? {
      ...DEFAULT_WORKSPACE_SETTINGS,
      ownerId: uid,
      updatedAt: null,
    }
  );
}

export async function resetSampleDataset(uid: string): Promise<void> {
  try {
    const [candSnap, intSnap, evalSnap] = await Promise.all([
      getDocs(query(collection(db, 'candidates'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'interviews'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'evaluations'), where('ownerId', '==', uid), limit(250))),
    ]);

    const deleteBatch = writeBatch(db);
    evalSnap.docs.forEach((d) => deleteBatch.delete(d.ref));
    intSnap.docs.forEach((d) => deleteBatch.delete(d.ref));
    candSnap.docs.forEach((d) => deleteBatch.delete(d.ref));
    await deleteBatch.commit();

    const createBatch = writeBatch(db);
    const prefix = uid.slice(0, 8);
    for (const c of SAMPLE_CANDIDATES) {
      const { docKey, ...fields } = c;
      createBatch.set(doc(db, 'candidates', `${prefix}_${docKey}`), {
        ...fields,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const i of SAMPLE_INTERVIEWS) {
      const { docKey, candidateDocId, ...fields } = i;
      createBatch.set(doc(db, 'interviews', `${prefix}_${docKey}`), {
        ...fields,
        candidateDocId: `${prefix}_${candidateDocId}`,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const e of SAMPLE_EVALUATIONS) {
      const { docKey, candidateDocId, interviewId, ...fields } = e;
      createBatch.set(doc(db, 'evaluations', `${prefix}_${docKey}`), {
        ...fields,
        candidateDocId: `${prefix}_${candidateDocId}`,
        interviewId: interviewId ? `${prefix}_${interviewId}` : '',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await createBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reset-sample-dataset');
  }
}

export async function cleanExistingDemoRecords(uid: string): Promise<DemoCleanupResult> {
  const result: DemoCleanupResult = {
    candidatesUpdated: 0,
    interviewsUpdated: 0,
    evaluationsUpdated: 0,
  };

  try {
    const [candSnap, intSnap, evalSnap] = await Promise.all([
      getDocs(query(collection(db, 'candidates'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'interviews'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'evaluations'), where('ownerId', '==', uid), limit(250))),
    ]);

    const pendingUpdates: Array<{
      ref: (typeof candSnap.docs)[number]['ref'];
      updates: Record<string, unknown>;
    }> = [];

    for (const d of candSnap.docs) {
      const data = d.data();
      const updates: Record<string, unknown> = {};
      if (typeof data.fullName === 'string') {
        const cleanedName = stripDemoLabel(data.fullName);
        if (cleanedName !== data.fullName) {
          updates.fullName = cleanedName;
        }
      }
      if (typeof data.resumeReference === 'string' && /\(demo\)/i.test(data.resumeReference)) {
        const cleanedRef = stripDemoLabel(data.resumeReference);
        if (cleanedRef !== data.resumeReference) {
          updates.resumeReference = cleanedRef;
        }
      }
      if (Object.keys(updates).length > 0) {
        pendingUpdates.push({ ref: d.ref, updates });
        result.candidatesUpdated += 1;
      }
    }

    for (const d of intSnap.docs) {
      const data = d.data();
      if (typeof data.candidateName === 'string') {
        const cleanedName = stripDemoLabel(data.candidateName);
        if (cleanedName !== data.candidateName) {
          pendingUpdates.push({
            ref: d.ref,
            updates: { candidateName: cleanedName },
          });
          result.interviewsUpdated += 1;
        }
      }
    }

    for (const d of evalSnap.docs) {
      const data = d.data();
      if (typeof data.candidateName === 'string') {
        const cleanedName = stripDemoLabel(data.candidateName);
        if (cleanedName !== data.candidateName) {
          pendingUpdates.push({
            ref: d.ref,
            updates: { candidateName: cleanedName },
          });
          result.evaluationsUpdated += 1;
        }
      }
    }

    const CHUNK_SIZE = 400;
    for (let i = 0; i < pendingUpdates.length; i += CHUNK_SIZE) {
      const chunk = pendingUpdates.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.update(item.ref, {
          ...item.updates,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clean-demo-labels');
  }
}

export async function createCandidateRecord(uid: string, rawInput: CandidateInput): Promise<string> {
  const input = sanitizeCandidateInput(rawInput);
  const newRef = doc(collection(db, 'candidates'));
  try {
    await setDoc(newRef, {
      ...input,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `candidates/${newRef.id}`);
  }
}

export async function updateCandidateRecord(
  docId: string,
  rawInput: CandidateInput,
  linkedInterviews: Interview[] = [],
  linkedEvaluations: Evaluation[] = []
): Promise<void> {
  const input = sanitizeCandidateInput(rawInput);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'candidates', docId), {
      ...input,
      updatedAt: serverTimestamp(),
    });

    for (const iv of linkedInterviews) {
      if (iv.candidateDocId === docId && iv.candidateName !== input.fullName) {
        batch.update(doc(db, 'interviews', iv.id), {
          candidateName: input.fullName,
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const ev of linkedEvaluations) {
      if (ev.candidateDocId === docId && ev.candidateName !== input.fullName) {
        batch.update(doc(db, 'evaluations', ev.id), {
          candidateName: input.fullName,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `candidates/${docId}`);
  }
}

export async function updateCandidateStatus(
  docId: string,
  status: ApplicationStage
): Promise<void> {
  try {
    await updateDoc(doc(db, 'candidates', docId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `candidates/${docId}`);
  }
}

export async function deleteCandidateRecord(
  uid: string,
  candidateDocId: string,
  linkedInterviews: Interview[],
  linkedEvaluations: Evaluation[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const ev of linkedEvaluations) {
      if (ev.candidateDocId === candidateDocId && ev.ownerId === uid) {
        batch.delete(doc(db, 'evaluations', ev.id));
      }
    }
    for (const iv of linkedInterviews) {
      if (iv.candidateDocId === candidateDocId && iv.ownerId === uid) {
        batch.delete(doc(db, 'interviews', iv.id));
      }
    }
    batch.delete(doc(db, 'candidates', candidateDocId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `candidates/${candidateDocId}`);
  }
}

export async function createInterviewRecord(
  uid: string,
  rawInput: InterviewInput,
  candidate: Candidate,
  autoSyncPipeline: boolean
): Promise<string> {
  const input = sanitizeInterviewInput(rawInput);
  const newRef = doc(collection(db, 'interviews'));
  try {
    const batch = writeBatch(db);
    batch.set(newRef, {
      ...input,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (
      autoSyncPipeline &&
      (input.interviewStatus === 'Scheduled' || input.interviewStatus === 'Rescheduled') &&
      ['New Application', 'Screening', 'Shortlisted', 'On Hold'].includes(candidate.status)
    ) {
      batch.update(doc(db, 'candidates', candidate.id), {
        status: 'Interview Scheduled',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `interviews/${newRef.id}`);
  }
}

export async function updateInterviewRecord(
  interviewId: string,
  rawInput: InterviewInput,
  candidate: Candidate | undefined,
  autoSyncPipeline: boolean
): Promise<void> {
  const input = sanitizeInterviewInput(rawInput);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'interviews', interviewId), {
      candidateName: input.candidateName,
      appliedPosition: input.appliedPosition,
      interviewerName: input.interviewerName,
      interviewDate: input.interviewDate,
      interviewTime: input.interviewTime,
      interviewType: input.interviewType,
      interviewStatus: input.interviewStatus,
      meetingNotes: input.meetingNotes,
      updatedAt: serverTimestamp(),
    });

    if (autoSyncPipeline && candidate) {
      if (
        input.interviewStatus === 'Completed' &&
        ['New Application', 'Screening', 'Shortlisted', 'Interview Scheduled'].includes(candidate.status)
      ) {
        batch.update(doc(db, 'candidates', candidate.id), {
          status: 'Interview Completed',
          updatedAt: serverTimestamp(),
        });
      } else if (
        (input.interviewStatus === 'Scheduled' || input.interviewStatus === 'Rescheduled') &&
        ['New Application', 'Screening', 'Shortlisted'].includes(candidate.status)
      ) {
        batch.update(doc(db, 'candidates', candidate.id), {
          status: 'Interview Scheduled',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `interviews/${interviewId}`);
  }
}

export async function cancelInterviewRecord(interviewId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'interviews', interviewId), {
      interviewStatus: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `interviews/${interviewId}`);
  }
}

export async function deleteInterviewRecord(interviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'interviews', interviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `interviews/${interviewId}`);
  }
}

export async function createEvaluationRecord(
  uid: string,
  rawInput: EvaluationInput,
  candidate: Candidate,
  linkedInterview: Interview | undefined,
  autoSyncPipeline: boolean
): Promise<string> {
  const input = sanitizeEvaluationInput(rawInput);
  const newRef = doc(collection(db, 'evaluations'));
  try {
    const batch = writeBatch(db);
    batch.set(newRef, {
      ...input,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (autoSyncPipeline) {
      let nextStage: ApplicationStage = candidate.status;
      if (input.recommendation === 'Selected') {
        nextStage = 'Selected';
      } else if (input.recommendation === 'Rejected') {
        nextStage = 'Rejected';
      } else if (input.recommendation === 'Further Evaluation') {
        nextStage = 'Interview Completed';
      }

      if (nextStage !== candidate.status) {
        batch.update(doc(db, 'candidates', candidate.id), {
          status: nextStage,
          updatedAt: serverTimestamp(),
        });
      }

      if (
        linkedInterview &&
        linkedInterview.interviewStatus !== 'Completed' &&
        linkedInterview.interviewStatus !== 'Cancelled'
      ) {
        batch.update(doc(db, 'interviews', linkedInterview.id), {
          interviewStatus: 'Completed',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `evaluations/${newRef.id}`);
  }
}

export async function updateEvaluationRecord(
  evaluationId: string,
  rawInput: EvaluationInput,
  candidate: Candidate | undefined,
  autoSyncPipeline: boolean
): Promise<void> {
  const input = sanitizeEvaluationInput(rawInput);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'evaluations', evaluationId), {
      interviewerName: input.interviewerName,
      communicationScore: input.communicationScore,
      technicalScore: input.technicalScore,
      problemSolvingScore: input.problemSolvingScore,
      overallScore: input.overallScore,
      writtenFeedback: input.writtenFeedback,
      recommendation: input.recommendation,
      evaluationDate: input.evaluationDate,
      updatedAt: serverTimestamp(),
    });

    if (autoSyncPipeline && candidate) {
      let nextStage: ApplicationStage = candidate.status;
      if (input.recommendation === 'Selected') nextStage = 'Selected';
      else if (input.recommendation === 'Rejected') nextStage = 'Rejected';
      else if (input.recommendation === 'Further Evaluation') nextStage = 'Interview Completed';

      if (nextStage !== candidate.status) {
        batch.update(doc(db, 'candidates', candidate.id), {
          status: nextStage,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `evaluations/${evaluationId}`);
  }
}

export async function deleteEvaluationRecord(evaluationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'evaluations', evaluationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `evaluations/${evaluationId}`);
  }
}

export async function saveWorkspaceSettings(
  uid: string,
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>
): Promise<void> {
  try {
    const ref = doc(db, 'workspaceSettings', uid);
    const snap = await getDoc(ref);
    const payload = {
      organizationName: settings.organizationName.trim().slice(0, 80),
      departmentName: settings.departmentName.trim().slice(0, 80),
      defaultInterviewDuration: Math.min(180, Math.max(15, Math.round(settings.defaultInterviewDuration))),
      passingScoreThreshold: Math.min(10, Math.max(1, Math.round(settings.passingScoreThreshold * 10) / 10)),
      autoSyncPipeline: Boolean(settings.autoSyncPipeline),
      ownerId: uid,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, {
        organizationName: payload.organizationName,
        departmentName: payload.departmentName,
        defaultInterviewDuration: payload.defaultInterviewDuration,
        passingScoreThreshold: payload.passingScoreThreshold,
        autoSyncPipeline: payload.autoSyncPipeline,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaceSettings/${uid}`);
  }
}
