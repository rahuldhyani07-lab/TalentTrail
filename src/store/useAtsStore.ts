import { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedDataset } from '../data/seedData';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  Candidate,
  Interview,
  InterviewFeedback,
  InterviewMode,
  Interviewer,
  PipelineStage,
  Requisition,
  ToastMessage,
} from '../types/ats';
import {
  CandidateFormInput,
  RequisitionFormInput,
  checkInterviewerConflict,
  transitionCandidateStage,
  validateCandidateInput,
  validateRequisitionInput,
} from '../utils/atsEngine';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function sanitizeCandidateForWrite(cand: Candidate, ownerId: string) {
  const base: Record<string, unknown> = {
    id: cand.id,
    ownerId,
    fullName: cand.fullName.slice(0, 120),
    email: cand.email.slice(0, 160),
    phone: cand.phone.slice(0, 40),
    skills: cand.skills.slice(0, 30),
    yearsOfExperience: cand.yearsOfExperience,
    source: cand.source,
    requisitionId: cand.requisitionId,
    stage: cand.stage,
    appliedDate: cand.appliedDate,
    stageHistory: cand.stageHistory.slice(0, 10).map((entry) => stripUndefined({ ...entry })),
    activityLog: cand.activityLog.slice(0, 50).map((entry) => stripUndefined({ ...entry })),
  };
  if (cand.rejectionReason) {
    base.rejectionReason = cand.rejectionReason.slice(0, 120);
  }
  return base;
}

function sanitizeInterviewForWrite(iv: Interview, ownerId: string) {
  const base: Record<string, unknown> = {
    id: iv.id,
    ownerId,
    candidateId: iv.candidateId,
    requisitionId: iv.requisitionId,
    interviewerId: iv.interviewerId,
    date: iv.date,
    time: iv.time,
    mode: iv.mode,
    status: iv.status,
  };
  if (iv.feedback) {
    base.feedback = {
      rating: iv.feedback.rating,
      recommendation: iv.feedback.recommendation,
      comments: iv.feedback.comments.slice(0, 1000),
      submittedAt: iv.feedback.submittedAt,
    };
  }
  return base;
}

async function seedWorkspaceInFirestore(user: User, isReset = false): Promise<void> {
  const uid = user.uid;
  const seed = createSeedDataset();

  const batch = writeBatch(db);

  const userRef = doc(db, 'users', uid);
  const workspacePayload: Record<string, unknown> = {
    uid,
    displayName: (user.displayName || user.email || 'Orane Recruiter').slice(0, 120),
    seeded: true,
    updatedAt: serverTimestamp(),
  };

  if (isReset) {
    batch.update(userRef, workspacePayload);
  } else {
    batch.set(userRef, {
      ...workspacePayload,
      createdAt: serverTimestamp(),
    });
  }

  for (const req of seed.requisitions) {
    const ref = doc(db, 'users', uid, 'requisitions', req.id);
    batch.set(ref, {
      id: req.id,
      ownerId: uid,
      title: req.title.slice(0, 120),
      department: req.department.slice(0, 100),
      location: req.location.slice(0, 100),
      openings: req.openings,
      priority: req.priority,
      requiredSkills: req.requiredSkills.slice(0, 15),
      minExperience: req.minExperience,
      status: req.status,
      hiringManager: req.hiringManager.slice(0, 120),
      createdDate: req.createdDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const interviewer of seed.interviewers) {
    const ref = doc(db, 'users', uid, 'interviewers', interviewer.id);
    batch.set(ref, {
      id: interviewer.id,
      ownerId: uid,
      name: interviewer.name.slice(0, 120),
      department: interviewer.department.slice(0, 100),
      role: interviewer.role.slice(0, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const cand of seed.candidates) {
    const ref = doc(db, 'users', uid, 'candidates', cand.id);
    batch.set(ref, {
      ...sanitizeCandidateForWrite(cand, uid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const iv of seed.interviews) {
    const ref = doc(db, 'users', uid, 'interviews', iv.id);
    batch.set(ref, {
      ...sanitizeInterviewForWrite(iv, uid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export function useAtsStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  // Auth listener + Firestore workspace bootstrap & real-time subscriptions
  useEffect(() => {
    let unsubReqs: (() => void) | undefined;
    let unsubCands: (() => void) | undefined;
    let unsubIvs: (() => void) | undefined;
    let unsubInts: (() => void) | undefined;

    const cleanupListeners = () => {
      unsubReqs?.();
      unsubCands?.();
      unsubIvs?.();
      unsubInts?.();
      unsubReqs = undefined;
      unsubCands = undefined;
      unsubIvs = undefined;
      unsubInts = undefined;
    };

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      cleanupListeners();

      if (!firebaseUser) {
        setUser(null);
        setRequisitions([]);
        setCandidates([]);
        setInterviews([]);
        setInterviewers([]);
        setAuthLoading(false);
        setDataLoading(false);
        return;
      }

      setUser(firebaseUser);
      setAuthLoading(false);
      setDataLoading(true);

      const uid = firebaseUser.uid;
      const userDocPath = `users/${uid}`;

      try {
        const userSnap = await getDoc(doc(db, 'users', uid));
        if (!userSnap.exists() || !userSnap.data()?.seeded) {
          await seedWorkspaceInFirestore(firebaseUser, userSnap.exists());
        }
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.GET, userDocPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          setDataLoading(false);
          return;
        }
      }

      const readyFlags = {
        reqs: false,
        cands: false,
        ivs: false,
        ints: false,
      };
      const markReady = (key: keyof typeof readyFlags) => {
        readyFlags[key] = true;
        if (readyFlags.reqs && readyFlags.cands && readyFlags.ivs && readyFlags.ints) {
          setDataLoading(false);
        }
      };

      const reqPath = `users/${uid}/requisitions`;
      unsubReqs = onSnapshot(
        query(collection(db, 'users', uid, 'requisitions'), where('ownerId', '==', uid)),
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as Requisition)
            .sort((a, b) => b.createdDate.localeCompare(a.createdDate));
          setRequisitions(rows);
          markReady('reqs');
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, reqPath);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      );

      const candPath = `users/${uid}/candidates`;
      unsubCands = onSnapshot(
        query(collection(db, 'users', uid, 'candidates'), where('ownerId', '==', uid)),
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as Candidate)
            .sort((a, b) => a.id.localeCompare(b.id));
          setCandidates(rows);
          markReady('cands');
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, candPath);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      );

      const intPath = `users/${uid}/interviewers`;
      unsubInts = onSnapshot(
        query(collection(db, 'users', uid, 'interviewers'), where('ownerId', '==', uid)),
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as Interviewer)
            .sort((a, b) => a.id.localeCompare(b.id));
          setInterviewers(rows);
          markReady('ints');
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, intPath);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      );

      const ivPath = `users/${uid}/interviews`;
      unsubIvs = onSnapshot(
        query(collection(db, 'users', uid, 'interviews'), where('ownerId', '==', uid)),
        (snap) => {
          const rows = snap.docs
            .map((d) => d.data() as Interview)
            .sort((a, b) => b.id.localeCompare(a.id));
          setInterviews(rows);
          markReady('ivs');
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, ivPath);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      );
    });

    return () => {
      cleanupListeners();
      unsubAuth();
    };
  }, []);

  // 1. Requisition Management
  const saveRequisition = useCallback(
    (
      input: RequisitionFormInput,
      editingId?: string
    ): { ok: true; requisition: Requisition } | { ok: false; errors: Record<string, string> } => {
      if (!user) {
        return { ok: false, errors: { title: 'Sign in required.' } };
      }
      const validation = validateRequisitionInput(input);
      if (!validation.valid) {
        addToast({
          type: 'error',
          title: 'Requisition validation failed',
          message: Object.values(validation.errors)[0],
        });
        return { ok: false, errors: validation.errors };
      }

      const uid = user.uid;

      if (editingId) {
        const existingReq = requisitions.find((r) => r.id === editingId);
        const updatedReq: Requisition = {
          id: editingId,
          title: input.title.trim().slice(0, 120),
          department: input.department.trim().slice(0, 100),
          location: input.location.trim().slice(0, 100),
          openings: Number(input.openings),
          priority: input.priority,
          minExperience: Number(input.minExperience),
          status: input.status,
          hiringManager: input.hiringManager.trim().slice(0, 120),
          requiredSkills: input.requiredSkills.slice(0, 15),
          createdDate: existingReq?.createdDate || new Date().toISOString(),
        };

        const docPath = `users/${uid}/requisitions/${editingId}`;
        void updateDoc(doc(db, 'users', uid, 'requisitions', editingId), {
          title: updatedReq.title,
          department: updatedReq.department,
          location: updatedReq.location,
          openings: updatedReq.openings,
          priority: updatedReq.priority,
          requiredSkills: updatedReq.requiredSkills,
          minExperience: updatedReq.minExperience,
          status: updatedReq.status,
          hiringManager: updatedReq.hiringManager,
          updatedAt: serverTimestamp(),
        }).catch((error) => {
          try {
            handleFirestoreError(error, OperationType.UPDATE, docPath);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        });

        addToast({
          type: 'success',
          title: 'Requisition updated',
          message: `${updatedReq.title} (${editingId}) has been saved.`,
        });
        return { ok: true, requisition: updatedReq };
      }

      const nextNum =
        requisitions.reduce((max, r) => {
          const n = parseInt(r.id.replace(/\D/g, ''), 10);
          return Number.isFinite(n) && n > max ? n : max;
        }, 100) + 1;

      const newReq: Requisition = {
        id: `REQ-${nextNum}`,
        title: input.title.trim().slice(0, 120),
        department: input.department.trim().slice(0, 100),
        location: input.location.trim().slice(0, 100),
        openings: Number(input.openings),
        priority: input.priority,
        minExperience: Number(input.minExperience),
        status: input.status,
        hiringManager: input.hiringManager.trim().slice(0, 120),
        requiredSkills: input.requiredSkills.slice(0, 15),
        createdDate: new Date().toISOString(),
      };

      const docPath = `users/${uid}/requisitions/${newReq.id}`;
      void setDoc(doc(db, 'users', uid, 'requisitions', newReq.id), {
        ...newReq,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.CREATE, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });

      addToast({
        type: 'success',
        title: 'Requisition created',
        message: `${newReq.title} (${newReq.id}) is now ${newReq.status}.`,
      });
      return { ok: true, requisition: newReq };
    },
    [addToast, requisitions, user]
  );

  const toggleRequisitionStatus = useCallback(
    (requisitionId: string) => {
      if (!user) return;
      const target = requisitions.find((r) => r.id === requisitionId);
      if (!target) return;
      const nextStatus = target.status === 'Open' ? 'Closed' : 'Open';
      const docPath = `users/${user.uid}/requisitions/${requisitionId}`;

      void updateDoc(doc(db, 'users', user.uid, 'requisitions', requisitionId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.UPDATE, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });

      addToast({
        type: 'success',
        title: `Requisition ${nextStatus}`,
        message: `${target.title} (${target.id}) marked as ${nextStatus}.`,
      });
    },
    [addToast, requisitions, user]
  );

  // 2. Candidate Management
  const addCandidate = useCallback(
    (
      input: CandidateFormInput
    ): { ok: true; candidate: Candidate } | { ok: false; errors: Record<string, string> } => {
      if (!user) {
        return { ok: false, errors: { fullName: 'Sign in required.' } };
      }
      const validation = validateCandidateInput(input, candidates);
      if (!validation.valid) {
        addToast({
          type: 'error',
          title: 'Cannot add candidate',
          message: Object.values(validation.errors)[0],
        });
        return { ok: false, errors: validation.errors };
      }

      const uid = user.uid;
      const nextNum =
        candidates.reduce((max, c) => {
          const n = parseInt(c.id.replace(/\D/g, ''), 10);
          return Number.isFinite(n) && n > max ? n : max;
        }, 0) + 1;

      const nowIso = new Date().toISOString();
      const reqTitle =
        requisitions.find((r) => r.id === input.requisitionId)?.title ||
        input.requisitionId;
      const actorName = user.displayName || user.email || 'Orane Recruiter';

      const newCandidate: Candidate = {
        id: `CAN-${String(nextNum).padStart(3, '0')}`,
        fullName: input.fullName.trim().slice(0, 120),
        email: input.email.trim().slice(0, 160),
        phone: input.phone.trim().slice(0, 40),
        skills: input.skills.slice(0, 30),
        yearsOfExperience: Number(input.yearsOfExperience),
        source: input.source,
        requisitionId: input.requisitionId,
        stage: 'Applied',
        appliedDate: nowIso,
        stageHistory: [{ stage: 'Applied', enteredAt: nowIso }],
        activityLog: [
          {
            id: `act-${Date.now()}`,
            timestamp: nowIso,
            action: 'Application Received',
            details: `${input.fullName.trim()} added via ${input.source} for ${reqTitle}.`,
            actor: actorName,
          },
        ],
      };

      const docPath = `users/${uid}/candidates/${newCandidate.id}`;
      void setDoc(doc(db, 'users', uid, 'candidates', newCandidate.id), {
        ...sanitizeCandidateForWrite(newCandidate, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.CREATE, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });

      addToast({
        type: 'success',
        title: 'Candidate added',
        message: `${newCandidate.fullName} added to Applied stage for ${reqTitle}.`,
      });
      return { ok: true, candidate: newCandidate };
    },
    [addToast, candidates, requisitions, user]
  );

  // 3. Pipeline Stage Transitions
  const moveCandidateStage = useCallback(
    (
      candidateId: string,
      targetStage: PipelineStage,
      rejectionReason?: string
    ): { ok: true } | { ok: false; error: string } => {
      if (!user) return { ok: false, error: 'Sign in required.' };

      const candidate = candidates.find((c) => c.id === candidateId);
      if (!candidate) {
        return { ok: false, error: 'Candidate not found.' };
      }

      const actorName = user.displayName || user.email || 'Orane Recruiter';
      const result = transitionCandidateStage(candidate, targetStage, interviews, {
        rejectionReason,
        actor: actorName,
      });

      if (!result.ok) {
        addToast({
          type: 'error',
          title: 'Action blocked',
          message: result.error,
        });
        return { ok: false, error: result.error };
      }

      const updated = result.candidate;
      const uid = user.uid;
      const docPath = `users/${uid}/candidates/${candidateId}`;

      const updatePayload: Record<string, unknown> = {
        stage: updated.stage,
        stageHistory: updated.stageHistory
          .slice(0, 10)
          .map((e) => stripUndefined({ ...e })),
        activityLog: updated.activityLog
          .slice(0, 50)
          .map((e) => stripUndefined({ ...e })),
        updatedAt: serverTimestamp(),
      };
      if (targetStage === 'Rejected' && updated.rejectionReason) {
        updatePayload.rejectionReason = updated.rejectionReason.slice(0, 120);
      }

      void updateDoc(
        doc(db, 'users', uid, 'candidates', candidateId),
        updatePayload
      ).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.UPDATE, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });

      addToast({
        type: 'success',
        title:
          targetStage === 'Rejected'
            ? `${candidate.fullName} rejected`
            : `Moved to ${targetStage}`,
        message:
          targetStage === 'Rejected'
            ? `Reason: ${rejectionReason}`
            : `${candidate.fullName} progressed from ${candidate.stage} to ${targetStage}.`,
      });
      return { ok: true };
    },
    [addToast, candidates, interviews, user]
  );

  // 4. Interview Scheduling & Feedback
  const scheduleInterview = useCallback(
    (params: {
      candidateId: string;
      interviewerId: string;
      date: string;
      time: string;
      mode: InterviewMode;
    }): { ok: true; interview: Interview } | { ok: false; error: string } => {
      if (!user) return { ok: false, error: 'Sign in required.' };

      const candidate = candidates.find((c) => c.id === params.candidateId);
      if (!candidate) {
        return { ok: false, error: 'Select a valid candidate.' };
      }
      if (candidate.stage !== 'Interview') {
        const err = `Interviews can only be scheduled for candidates in the Interview stage (currently ${candidate.stage}).`;
        addToast({ type: 'error', title: 'Scheduling blocked', message: err });
        return { ok: false, error: err };
      }
      if (!params.interviewerId || !params.date || !params.time) {
        const err = 'Interviewer, date, and time are all required.';
        addToast({ type: 'error', title: 'Missing fields', message: err });
        return { ok: false, error: err };
      }

      const conflict = checkInterviewerConflict(
        params.interviewerId,
        params.date,
        params.time,
        interviews
      );
      if (conflict) {
        const interviewer = interviewers.find((i) => i.id === params.interviewerId);
        const conflictingCandidate = candidates.find(
          (c) => c.id === conflict.candidateId
        );
        const err = `Double-booking prevented: ${interviewer?.name || 'Interviewer'} already has an interview with ${
          conflictingCandidate?.fullName || 'another candidate'
        } on ${params.date} at ${params.time}.`;
        addToast({ type: 'error', title: 'Interviewer conflict', message: err });
        return { ok: false, error: err };
      }

      const nextNum =
        interviews.reduce((max, iv) => {
          const n = parseInt(iv.id.replace(/\D/g, ''), 10);
          return Number.isFinite(n) && n > max ? n : max;
        }, 200) + 1;

      const newInterview: Interview = {
        id: `IV-${nextNum}`,
        candidateId: candidate.id,
        requisitionId: candidate.requisitionId,
        interviewerId: params.interviewerId,
        date: params.date,
        time: params.time,
        mode: params.mode,
        status: 'Scheduled',
      };

      const uid = user.uid;
      const interviewerName =
        interviewers.find((i) => i.id === params.interviewerId)?.name || 'Interviewer';
      const actorName = user.displayName || user.email || 'Orane Recruiter';
      const nowIso = new Date().toISOString();

      const updatedLog = [
        {
          id: `act-${Date.now()}`,
          timestamp: nowIso,
          action: 'Interview Scheduled',
          details: `${params.mode} interview with ${interviewerName} on ${params.date} at ${params.time}.`,
          actor: actorName,
        },
        ...candidate.activityLog,
      ].slice(0, 50);

      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'interviews', newInterview.id), {
        ...sanitizeInterviewForWrite(newInterview, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid, 'candidates', candidate.id), {
        activityLog: updatedLog.map((e) => stripUndefined({ ...e })),
        updatedAt: serverTimestamp(),
      });

      const docPath = `users/${uid}/interviews/${newInterview.id}`;
      void batch.commit().catch((error) => {
        try {
          handleFirestoreError(error, OperationType.WRITE, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });

      addToast({
        type: 'success',
        title: 'Interview scheduled',
        message: `${candidate.fullName} with ${interviewerName} on ${params.date} at ${params.time}.`,
      });
      return { ok: true, interview: newInterview };
    },
    [addToast, candidates, interviewers, interviews, user]
  );

  const recordInterviewFeedback = useCallback(
    (
      interviewId: string,
      feedbackInput: Omit<InterviewFeedback, 'submittedAt'>
    ): { ok: true } | { ok: false; error: string } => {
      if (!user) return { ok: false, error: 'Sign in required.' };

      const iv = interviews.find((i) => i.id === interviewId);
      if (!iv) return { ok: false, error: 'Interview not found.' };
      if (feedbackInput.rating < 1 || feedbackInput.rating > 5) {
        return { ok: false, error: 'Rating must be between 1 and 5.' };
      }
      if (!feedbackInput.comments.trim()) {
        return { ok: false, error: 'Feedback comments are required.' };
      }

      const uid = user.uid;
      const nowIso = new Date().toISOString();
      const interviewerName =
        interviewers.find((i) => i.id === iv.interviewerId)?.name || 'Interviewer';
      const candidate = candidates.find((c) => c.id === iv.candidateId);

      const fullFeedback: InterviewFeedback = {
        rating: feedbackInput.rating,
        recommendation: feedbackInput.recommendation,
        comments: feedbackInput.comments.trim().slice(0, 1000),
        submittedAt: nowIso,
      };

      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'interviews', interviewId), {
        status: 'Completed',
        feedback: fullFeedback,
        updatedAt: serverTimestamp(),
      });

      if (candidate && candidate.stage !== 'Joined' && candidate.stage !== 'Rejected') {
        const updatedLog = [
          {
            id: `act-${Date.now()}`,
            timestamp: nowIso,
            action: 'Interview Feedback Recorded',
            details: `Rated ${fullFeedback.rating}/5 (${fullFeedback.recommendation}) by ${interviewerName}: "${fullFeedback.comments}"`,
            actor: interviewerName,
          },
          ...candidate.activityLog,
        ].slice(0, 50);

        batch.update(doc(db, 'users', uid, 'candidates', candidate.id), {
          activityLog: updatedLog.map((e) => stripUndefined({ ...e })),
          updatedAt: serverTimestamp(),
        });
      }

      const docPath = `users/${uid}/interviews/${interviewId}`;
      void batch.commit().catch((error) => {
        try {
          handleFirestoreError(error, OperationType.UPDATE, docPath);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });

      addToast({
        type: 'success',
        title: 'Feedback saved',
        message: `${candidate?.fullName || 'Candidate'} rated ${fullFeedback.rating}/5 (${fullFeedback.recommendation}).`,
      });
      return { ok: true };
    },
    [addToast, candidates, interviewers, interviews, user]
  );

  // 5. Reset Demo Data in Firestore
  const resetDemoData = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    setDataLoading(true);
    try {
      const subcollections = [
        'interviews',
        'candidates',
        'interviewers',
        'requisitions',
      ] as const;

      const deleteBatch = writeBatch(db);
      for (const sub of subcollections) {
        const snap = await getDocs(
          query(collection(db, 'users', uid, sub), where('ownerId', '==', uid))
        );
        snap.docs.forEach((d) => deleteBatch.delete(d.ref));
      }
      await deleteBatch.commit();
      await seedWorkspaceInFirestore(user, true);

      addToast({
        type: 'info',
        title: 'Demo data reset',
        message:
          'Restored 5 requisitions, 25 synthetic candidates, and interview records in Firestore.',
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    } finally {
      setDataLoading(false);
    }
  }, [addToast, user]);

  return {
    user,
    authLoading,
    dataLoading,
    fatalError,
    requisitions,
    candidates,
    interviews,
    interviewers,
    toasts,
    dismissToast,
    addToast,
    signInWithGoogle,
    signOutUser,
    saveRequisition,
    toggleRequisitionStatus,
    addCandidate,
    moveCandidateStage,
    scheduleInterview,
    recordInterviewFeedback,
    resetDemoData,
  };
}
