import {
  ALL_STAGES,
  CANDIDATE_SOURCES,
  Candidate,
  CandidateSource,
  Interview,
  ORDERED_ACTIVE_STAGES,
  PipelineStage,
  Requisition,
  RequisitionPriority,
  RequisitionStatus,
  StageHistoryEntry,
  WeightedSkill,
} from '../types/ats';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// ---------------------------------------------------------------------------
// 1. SKILL-MATCH / FIT SCORE CALCULATION (0 - 100%)
// ---------------------------------------------------------------------------

export type FitScoreBand = 'green' | 'amber' | 'red';

export interface SkillBreakdownItem {
  name: string;
  weight: number;
  matched: boolean;
}

export interface FitScoreResult {
  totalScore: number; // 0 - 100 rounded integer
  skillScore: number; // 0 - 80 rounded to 1 decimal
  experienceScore: number; // 0 - 20 rounded to 1 decimal
  matchedWeight: number;
  totalRequiredWeight: number;
  matchedSkills: SkillBreakdownItem[];
  missingSkills: SkillBreakdownItem[];
  band: FitScoreBand;
  bandLabel: string;
}

/**
 * Calculates the Fit Score (0-100%) between a candidate and a requisition:
 *   Skill Component (up to 80 pts) = (sum of matched skill weights / sum of all required skill weights) * 80
 *   Experience Component (up to 20 pts) = 20 if yearsOfExperience >= minExperience,
 *                                         otherwise (yearsOfExperience / minExperience) * 20
 */
export function calculateFitScore(
  candidate: Pick<Candidate, 'skills' | 'yearsOfExperience'>,
  requisition?: Pick<Requisition, 'requiredSkills' | 'minExperience'>
): FitScoreResult {
  if (!requisition || requisition.requiredSkills.length === 0) {
    return {
      totalScore: 0,
      skillScore: 0,
      experienceScore: 0,
      matchedWeight: 0,
      totalRequiredWeight: 0,
      matchedSkills: [],
      missingSkills: [],
      band: 'red',
      bandLabel: 'No Requisition',
    };
  }

  const candidateSkillSet = new Set(
    candidate.skills.map((s) => s.trim().toLowerCase())
  );

  let totalRequiredWeight = 0;
  let matchedWeight = 0;
  const matchedSkills: SkillBreakdownItem[] = [];
  const missingSkills: SkillBreakdownItem[] = [];

  for (const reqSkill of requisition.requiredSkills) {
    const w = Math.max(1, Math.min(5, reqSkill.weight));
    totalRequiredWeight += w;
    const isMatched = candidateSkillSet.has(reqSkill.name.trim().toLowerCase());
    if (isMatched) {
      matchedWeight += w;
      matchedSkills.push({ name: reqSkill.name, weight: w, matched: true });
    } else {
      missingSkills.push({ name: reqSkill.name, weight: w, matched: false });
    }
  }

  const rawSkillScore =
    totalRequiredWeight > 0 ? (matchedWeight / totalRequiredWeight) * 80 : 0;

  let rawExpScore = 20;
  if (requisition.minExperience > 0) {
    rawExpScore =
      candidate.yearsOfExperience >= requisition.minExperience
        ? 20
        : Math.max(0, (candidate.yearsOfExperience / requisition.minExperience) * 20);
  }

  const totalScore = Math.max(
    0,
    Math.min(100, Math.round(rawSkillScore + rawExpScore))
  );

  let band: FitScoreBand = 'red';
  let bandLabel = 'Low Match';
  if (totalScore >= 75) {
    band = 'green';
    bandLabel = 'Strong Match';
  } else if (totalScore >= 50) {
    band = 'amber';
    bandLabel = 'Moderate Match';
  }

  return {
    totalScore,
    skillScore: Math.round(rawSkillScore * 10) / 10,
    experienceScore: Math.round(rawExpScore * 10) / 10,
    matchedWeight,
    totalRequiredWeight,
    matchedSkills,
    missingSkills,
    band,
    bandLabel,
  };
}

// ---------------------------------------------------------------------------
// 2. REQUISITION VALIDATION
// ---------------------------------------------------------------------------

export interface RequisitionFormInput {
  title: string;
  department: string;
  location: string;
  openings: number;
  priority: RequisitionPriority;
  minExperience: number;
  status: RequisitionStatus;
  hiringManager: string;
  requiredSkills: WeightedSkill[];
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates mandatory requisition fields:
 * - title, department, location, hiringManager non-empty
 * - openings > 0
 * - minExperience >= 0
 * - at least 1 required skill with weight 1-5
 */
export function validateRequisitionInput(
  input: RequisitionFormInput
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.title || !input.title.trim()) {
    errors.title = 'Job title is required.';
  }
  if (!input.department || !input.department.trim()) {
    errors.department = 'Department is required.';
  }
  if (!input.location || !input.location.trim()) {
    errors.location = 'Location is required.';
  }
  if (!input.hiringManager || !input.hiringManager.trim()) {
    errors.hiringManager = 'Hiring manager name is required.';
  }
  if (!Number.isFinite(input.openings) || input.openings <= 0) {
    errors.openings = 'Openings must be greater than 0.';
  }
  if (!Number.isFinite(input.minExperience) || input.minExperience < 0) {
    errors.minExperience = 'Minimum experience cannot be negative.';
  }
  if (!input.requiredSkills || input.requiredSkills.length === 0) {
    errors.requiredSkills = 'Add at least one required skill with a weight (1–5).';
  } else {
    const invalidSkill = input.requiredSkills.find(
      (s) => !s.name.trim() || s.weight < 1 || s.weight > 5
    );
    if (invalidSkill) {
      errors.requiredSkills =
        'Every required skill must have a name and a weight between 1 and 5.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

// ---------------------------------------------------------------------------
// 3. CANDIDATE VALIDATION
// ---------------------------------------------------------------------------

export interface CandidateFormInput {
  fullName: string;
  email: string;
  phone: string;
  skills: string[];
  yearsOfExperience: number;
  source: CandidateSource;
  requisitionId: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validates candidate intake fields and enforces unique email addresses.
 */
export function validateCandidateInput(
  input: CandidateFormInput,
  existingCandidates: Candidate[],
  editingCandidateId?: string
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.fullName || !input.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  }

  const trimmedEmail = (input.email || '').trim();
  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address (e.g. name@example.com).';
  } else {
    const duplicate = existingCandidates.find(
      (c) =>
        c.id !== editingCandidateId &&
        c.email.trim().toLowerCase() === trimmedEmail.toLowerCase()
    );
    if (duplicate) {
      errors.email = `Duplicate email rejected: ${trimmedEmail} is already registered to ${duplicate.fullName}.`;
    }
  }

  if (!input.phone || input.phone.trim().length < 7) {
    errors.phone = 'Valid phone number is required (at least 7 digits/characters).';
  }

  if (!input.requisitionId) {
    errors.requisitionId = 'Please select an applied requisition.';
  }

  if (!Number.isFinite(input.yearsOfExperience) || input.yearsOfExperience < 0) {
    errors.yearsOfExperience = 'Years of experience must be 0 or greater.';
  }

  if (!input.skills || input.skills.length === 0) {
    errors.skills = 'Select at least one candidate skill.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

// ---------------------------------------------------------------------------
// 4. PIPELINE STAGE TRANSITION RULES
// ---------------------------------------------------------------------------

export interface StageTransitionValidation {
  allowed: boolean;
  reason?: string;
}

/** Returns the single valid forward next stage, or null if terminal (Joined/Rejected). */
export function getNextStage(currentStage: PipelineStage): PipelineStage | null {
  const idx = ORDERED_ACTIVE_STAGES.indexOf(currentStage);
  if (idx === -1 || idx >= ORDERED_ACTIVE_STAGES.length - 1) {
    return null;
  }
  return ORDERED_ACTIVE_STAGES[idx + 1];
}

/**
 * Enforces all pipeline business rules:
 * 1. Cannot move out of terminal stages (Joined, Rejected) or to the same stage.
 * 2. Moving to Rejected is allowed from Applied, Screened, Interview, or Offer,
 *    and requires a non-empty rejection reason.
 * 3. Forward progression cannot skip stages (e.g. Screened -> Offer is blocked).
 * 4. Backward progression is blocked.
 * 5. Moving from Interview -> Offer requires at least one completed interview
 *    with a feedback rating >= 3.
 */
export function validateStageTransition(
  candidate: Candidate,
  targetStage: PipelineStage,
  interviews: Interview[],
  rejectionReason?: string
): StageTransitionValidation {
  const currentStage = candidate.stage;

  if (currentStage === targetStage) {
    return {
      allowed: false,
      reason: `Candidate is already in the ${currentStage} stage.`,
    };
  }

  if (currentStage === 'Joined' || currentStage === 'Rejected') {
    return {
      allowed: false,
      reason: `Cannot move candidate out of terminal stage "${currentStage}".`,
    };
  }

  if (targetStage === 'Rejected') {
    if (!rejectionReason || !rejectionReason.trim()) {
      return {
        allowed: false,
        reason: 'Rejecting a candidate requires selecting a rejection reason.',
      };
    }
    return { allowed: true };
  }

  const currentIdx = ORDERED_ACTIVE_STAGES.indexOf(currentStage);
  const targetIdx = ORDERED_ACTIVE_STAGES.indexOf(targetStage);

  if (targetIdx < currentIdx) {
    return {
      allowed: false,
      reason: `Cannot move backwards from ${currentStage} to ${targetStage}.`,
    };
  }

  if (targetIdx > currentIdx + 1) {
    const expectedNext = ORDERED_ACTIVE_STAGES[currentIdx + 1];
    return {
      allowed: false,
      reason: `Stage skipping blocked: cannot move directly from ${currentStage} to ${targetStage}. Candidate must pass through ${expectedNext} first.`,
    };
  }

  // Gate: Interview -> Offer requires at least one interview feedback rating >= 3
  if (currentStage === 'Interview' && targetStage === 'Offer') {
    const candidateInterviews = interviews.filter(
      (iv) => iv.candidateId === candidate.id
    );
    const hasQualifyingFeedback = candidateInterviews.some(
      (iv) =>
        iv.status === 'Completed' &&
        iv.feedback !== undefined &&
        iv.feedback.rating >= 3
    );

    if (!hasQualifyingFeedback) {
      return {
        allowed: false,
        reason:
          'Offer blocked: moving to Offer requires at least one completed interview feedback with a rating of 3 or above.',
      };
    }
  }

  return { allowed: true };
}

/**
 * Executes a validated stage transition, updating stageHistory timestamps and activityLog.
 */
export function transitionCandidateStage(
  candidate: Candidate,
  targetStage: PipelineStage,
  interviews: Interview[],
  options?: {
    rejectionReason?: string;
    actor?: string;
    timestampIso?: string;
  }
): { ok: true; candidate: Candidate } | { ok: false; error: string } {
  const validation = validateStageTransition(
    candidate,
    targetStage,
    interviews,
    options?.rejectionReason
  );

  if (!validation.allowed) {
    return { ok: false, error: validation.reason || 'Transition blocked.' };
  }

  const nowIso = options?.timestampIso || new Date().toISOString();
  const actor = options?.actor || 'Priya Nair (Lead Recruiter)';

  // Close the currently open stageHistory entry
  const updatedHistory: StageHistoryEntry[] = candidate.stageHistory.map(
    (entry, index) => {
      if (index === candidate.stageHistory.length - 1 && !entry.exitedAt) {
        return { ...entry, exitedAt: nowIso };
      }
      return entry;
    }
  );

  updatedHistory.push({
    stage: targetStage,
    enteredAt: nowIso,
    note:
      targetStage === 'Rejected' && options?.rejectionReason
        ? `Reason: ${options.rejectionReason}`
        : undefined,
  });

  const actionLabel =
    targetStage === 'Rejected'
      ? 'Candidate Rejected'
      : `Moved to ${targetStage}`;
  const detailsText =
    targetStage === 'Rejected'
      ? `Stage changed from ${candidate.stage} to Rejected. Reason: ${options?.rejectionReason}.`
      : `Stage progressed from ${candidate.stage} to ${targetStage}.`;

  const updatedCandidate: Candidate = {
    ...candidate,
    stage: targetStage,
    rejectionReason:
      targetStage === 'Rejected'
        ? options?.rejectionReason
        : candidate.rejectionReason,
    stageHistory: updatedHistory,
    activityLog: [
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowIso,
        action: actionLabel,
        details: detailsText,
        actor,
      },
      ...candidate.activityLog,
    ],
  };

  return { ok: true, candidate: updatedCandidate };
}

// ---------------------------------------------------------------------------
// 5. INTERVIEW DOUBLE-BOOKING CHECK
// ---------------------------------------------------------------------------

/**
 * Checks whether an interviewer already has an interview at the exact same date and time.
 */
export function checkInterviewerConflict(
  interviewerId: string,
  date: string,
  time: string,
  interviews: Interview[],
  excludeInterviewId?: string
): Interview | undefined {
  return interviews.find(
    (iv) =>
      iv.id !== excludeInterviewId &&
      iv.interviewerId === interviewerId &&
      iv.date === date &&
      iv.time === time
  );
}

/**
 * Counts interviews scheduled within the current calendar week (Monday - Sunday).
 */
export function countInterviewsThisWeek(
  interviews: Interview[],
  now = new Date()
): number {
  const day = now.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMon = day === 0 ? -6 : 1 - day;
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(now.getDate() + diffToMon);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  return interviews.filter((iv) => {
    const [y, m, d] = iv.date.split('-').map(Number);
    if (!y || !m || !d) return false;
    const ivDate = new Date(y, m - 1, d, 12, 0, 0);
    return ivDate >= startOfWeek && ivDate <= endOfWeek;
  }).length;
}

// ---------------------------------------------------------------------------
// 6. DURATION & DYNAMIC REPORTS ENGINE
// ---------------------------------------------------------------------------

export function getStageDurationDays(
  entry: StageHistoryEntry,
  nowMs = Date.now()
): number {
  const startMs = new Date(entry.enteredAt).getTime();
  const endMs = entry.exitedAt ? new Date(entry.exitedAt).getTime() : nowMs;
  return Math.max(0, (endMs - startMs) / MS_PER_DAY);
}

export function getDaysInCurrentStage(
  candidate: Candidate,
  nowMs = Date.now()
): number {
  const lastEntry = candidate.stageHistory[candidate.stageHistory.length - 1];
  if (!lastEntry) {
    return Math.max(
      0,
      Math.round((nowMs - new Date(candidate.appliedDate).getTime()) / MS_PER_DAY)
    );
  }
  return Math.max(0, Math.round(getStageDurationDays(lastEntry, nowMs)));
}

export interface FunnelStageRow {
  stage: PipelineStage;
  currentCount: number;
  visitCount: number; // total stage visits used to compute average latency
  avgDays: number;
  isSlowest: boolean;
}

export interface FunnelReportResult {
  totalCandidates: number;
  rows: FunnelStageRow[];
  slowestStage: PipelineStage | null;
  slowestAvgDays: number;
  insight: string;
}

/**
 * REPORT 1: Pipeline Funnel and Bottleneck Report
 * Computes live candidate counts per stage and average days spent in each stage
 * from stageHistory (closed transitions + active waiting times).
 */
export function computeFunnelReport(
  candidates: Candidate[],
  filterRequisitionId: string | 'ALL',
  nowMs = Date.now()
): FunnelReportResult {
  const filtered =
    filterRequisitionId === 'ALL'
      ? candidates
      : candidates.filter((c) => c.requisitionId === filterRequisitionId);

  // Track current count & cumulative stage visit durations
  const stageMap = new Map<
    PipelineStage,
    { currentCount: number; totalDays: number; visitCount: number }
  >();

  for (const stage of ALL_STAGES) {
    stageMap.set(stage, { currentCount: 0, totalDays: 0, visitCount: 0 });
  }

  for (const c of filtered) {
    const currentBucket = stageMap.get(c.stage);
    if (currentBucket) {
      currentBucket.currentCount += 1;
    }

    for (const entry of c.stageHistory) {
      const bucket = stageMap.get(entry.stage);
      if (bucket) {
        bucket.totalDays += getStageDurationDays(entry, nowMs);
        bucket.visitCount += 1;
      }
    }
  }

  // Determine slowest bottleneck stage among stages with visits (excluding terminal Joined/Rejected
  // when active stages exist, or across all stages with >0 visits — note Interview is typically slowest)
  const activeStageSet = new Set<PipelineStage>([
    'Applied',
    'Screened',
    'Interview',
    'Offer',
  ]);

  let slowestStage: PipelineStage | null = null;
  let slowestAvgDays = -1;

  for (const stage of ALL_STAGES) {
    const bucket = stageMap.get(stage)!;
    if (bucket.visitCount > 0 && activeStageSet.has(stage)) {
      const avg = bucket.totalDays / bucket.visitCount;
      if (avg > slowestAvgDays) {
        slowestAvgDays = avg;
        slowestStage = stage;
      }
    }
  }

  // Fallback if no active-stage visits exist yet
  if (!slowestStage) {
    for (const stage of ALL_STAGES) {
      const bucket = stageMap.get(stage)!;
      if (bucket.visitCount > 0) {
        const avg = bucket.totalDays / bucket.visitCount;
        if (avg > slowestAvgDays) {
          slowestAvgDays = avg;
          slowestStage = stage;
        }
      }
    }
  }

  const rows: FunnelStageRow[] = ALL_STAGES.map((stage) => {
    const bucket = stageMap.get(stage)!;
    const avg =
      bucket.visitCount > 0
        ? Math.round((bucket.totalDays / bucket.visitCount) * 10) / 10
        : 0;
    return {
      stage,
      currentCount: bucket.currentCount,
      visitCount: bucket.visitCount,
      avgDays: avg,
      isSlowest: slowestStage === stage && bucket.visitCount > 0,
    };
  });

  const roundedSlowest =
    slowestAvgDays >= 0 ? Math.round(slowestAvgDays * 10) / 10 : 0;

  const insight =
    filtered.length === 0
      ? 'No candidates match the selected requisition filter.'
      : slowestStage
        ? `Bottleneck: ${slowestStage} stage averages ${roundedSlowest.toFixed(1)} days across ${
            stageMap.get(slowestStage)?.visitCount ?? 0
          } candidate record(s).`
        : 'Insufficient stage history to identify a bottleneck.';

  return {
    totalCandidates: filtered.length,
    rows,
    slowestStage,
    slowestAvgDays: roundedSlowest,
    insight,
  };
}

export interface SourceReportRow {
  source: CandidateSource;
  candidates: number;
  hires: number;
  conversionRate: number; // 0 - 100
  avgTimeToHireDays: number | null; // null when hires === 0
}

export interface SourceReportResult {
  totalCandidates: number;
  totalHires: number;
  rows: SourceReportRow[];
  bestSource: CandidateSource | null;
  insight: string;
}

/**
 * REPORT 2: Source Effectiveness and Time-to-Hire Report
 * Calculates per-source volume, Joined hires, conversion rate %, and average time-to-hire.
 */
export function computeSourceReport(candidates: Candidate[]): SourceReportResult {
  const rows: SourceReportRow[] = CANDIDATE_SOURCES.map((source) => {
    const fromSource = candidates.filter((c) => c.source === source);
    const hired = fromSource.filter((c) => c.stage === 'Joined');

    let totalHireDays = 0;
    let countedHires = 0;
    for (const c of hired) {
      const joinedEntry = [...c.stageHistory]
        .reverse()
        .find((entry) => entry.stage === 'Joined');
      if (joinedEntry) {
        const days =
          (new Date(joinedEntry.enteredAt).getTime() -
            new Date(c.appliedDate).getTime()) /
          MS_PER_DAY;
        totalHireDays += Math.max(1, days);
        countedHires += 1;
      }
    }

    const conversionRate =
      fromSource.length > 0
        ? Math.round((hired.length / fromSource.length) * 1000) / 10
        : 0;

    const avgTimeToHireDays =
      countedHires > 0
        ? Math.round((totalHireDays / countedHires) * 10) / 10
        : null;

    return {
      source,
      candidates: fromSource.length,
      hires: hired.length,
      conversionRate,
      avgTimeToHireDays,
    };
  });

  // Identify best-performing source: highest conversion rate (tie-breaker: fastest time-to-hire, then hires)
  const sourcesWithHires = rows.filter((r) => r.hires > 0);
  let bestRow: SourceReportRow | null = null;
  if (sourcesWithHires.length > 0) {
    bestRow = [...sourcesWithHires].sort((a, b) => {
      if (b.conversionRate !== a.conversionRate) {
        return b.conversionRate - a.conversionRate;
      }
      const aTime = a.avgTimeToHireDays ?? Infinity;
      const bTime = b.avgTimeToHireDays ?? Infinity;
      if (aTime !== bTime) {
        return aTime - bTime;
      }
      return b.hires - a.hires;
    })[0];
  }

  const totalHires = rows.reduce((sum, r) => sum + r.hires, 0);

  const insight = bestRow
    ? `Best-performing source: ${bestRow.source} leads with a ${bestRow.conversionRate.toFixed(1)}% hire conversion rate (${bestRow.hires} of ${bestRow.candidates} candidates) and ${bestRow.avgTimeToHireDays?.toFixed(1) ?? '—'} days average time-to-hire.`
    : 'No hires (Joined candidates) recorded yet to rank source effectiveness.';

  return {
    totalCandidates: candidates.length,
    totalHires,
    rows,
    bestSource: bestRow?.source ?? null,
    insight,
  };
}

// ---------------------------------------------------------------------------
// 7. CSV EXPORT & FORMATTING HELPERS
// ---------------------------------------------------------------------------

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const escapeCell = (val: string | number | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatShortDate(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
