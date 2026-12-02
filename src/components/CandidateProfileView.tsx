import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  Mail,
  Phone,
  XCircle,
} from 'lucide-react';
import {
  Candidate,
  Interview,
  Interviewer,
  PipelineStage,
  REJECTION_REASONS,
  Requisition,
} from '../types/ats';
import {
  calculateFitScore,
  formatDateTime,
  formatShortDate,
  getDaysInCurrentStage,
  getNextStage,
} from '../utils/atsEngine';

interface CandidateProfileViewProps {
  candidate: Candidate;
  requisition?: Requisition;
  interviews: Interview[];
  interviewers: Interviewer[];
  onBack: () => void;
  onMoveStage: (
    candidateId: string,
    targetStage: PipelineStage,
    rejectionReason?: string
  ) => { ok: true } | { ok: false; error: string };
  onGoToInterviews: () => void;
}

export function CandidateProfileView({
  candidate,
  requisition,
  interviews,
  interviewers,
  onBack,
  onMoveStage,
  onGoToInterviews,
}: CandidateProfileViewProps) {
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState<string>(REJECTION_REASONS[0]);
  const [stageError, setStageError] = useState<string | null>(null);

  const fit = calculateFitScore(candidate, requisition);
  const nextStage = getNextStage(candidate.stage);
  const daysInStage = getDaysInCurrentStage(candidate);
  const candInterviews = interviews.filter((i) => i.candidateId === candidate.id);
  const interviewerMap = new Map(interviewers.map((i) => [i.id, i]));

  const scoreColor =
    fit.band === 'green'
      ? 'text-[#107E3E] dark:text-emerald-400'
      : fit.band === 'amber'
        ? 'text-[#B45309] dark:text-amber-400'
        : 'text-[#BB0000] dark:text-red-400';

  const barBg =
    fit.band === 'green'
      ? 'bg-[#16A34A]'
      : fit.band === 'amber'
        ? 'bg-[#D97706]'
        : 'bg-[#DC2626]';

  const handleAdvance = () => {
    if (!nextStage) return;
    setStageError(null);
    const res = onMoveStage(candidate.id, nextStage);
    if (!res.ok) {
      setStageError(res.error);
    }
  };

  const handleConfirmReject = () => {
    setStageError(null);
    const res = onMoveStage(candidate.id, 'Rejected', rejectionReason);
    if (!res.ok) {
      setStageError(res.error);
    } else {
      setRejectModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Back Action */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Candidates</span>
          </button>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            {candidate.fullName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#556B82] dark:text-slate-400">
            <span className="font-mono">{candidate.id}</span>
            <span aria-hidden="true">·</span>
            <span>Applied for {requisition?.title || candidate.requisitionId}</span>
            <span aria-hidden="true">·</span>
            <span>Source: {candidate.source}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Current Stage:{' '}
              <strong className="text-[#1D2D3E] dark:text-slate-100">
                {candidate.stage}
              </strong>{' '}
              ({daysInStage}d)
            </span>
          </div>
        </div>

        {/* Stage Action Controls */}
        {candidate.stage !== 'Joined' && candidate.stage !== 'Rejected' && (
          <div className="flex flex-wrap items-center gap-2.5">
            {nextStage && (
              <button
                type="button"
                onClick={handleAdvance}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF] whitespace-nowrap shrink-0"
              >
                <span>Move to {nextStage}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setRejectModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DC2626]/40 bg-white px-3.5 py-2 text-sm font-medium text-[#BB0000] hover:bg-red-50 dark:border-red-500/40 dark:bg-[#16202A] dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
            >
              <XCircle className="h-4 w-4" />
              <span>Reject</span>
            </button>
          </div>
        )}
      </div>

      {stageError && (
        <div
          role="alert"
          className="rounded-md border border-[#DC2626] bg-red-50 px-4 py-3 text-sm text-[#991B1B] dark:border-red-500/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <strong className="font-semibold">Stage transition blocked:</strong> {stageError}
        </div>
      )}

      {/* Candidate Summary + Skill-Match Fit Score Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Details */}
        <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]">
          <h2 className="border-b border-[#D9E0E6] pb-3 text-base font-semibold text-[#1D2D3E] dark:border-slate-800 dark:text-slate-100">
            Candidate Details
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-2.5 text-[#1D2D3E] dark:text-slate-200">
              <Mail className="h-4 w-4 shrink-0 text-[#556B82] dark:text-slate-400" />
              <span className="truncate">{candidate.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#1D2D3E] dark:text-slate-200">
              <Phone className="h-4 w-4 shrink-0 text-[#556B82] dark:text-slate-400" />
              <span className="font-mono text-xs">{candidate.phone}</span>
            </div>
            <div className="border-t border-[#D9E0E6] pt-3 dark:border-slate-800">
              <dt className="text-xs font-medium text-[#556B82] dark:text-slate-400">
                Experience
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1D2D3E] dark:text-slate-100">
                {candidate.yearsOfExperience} years
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#556B82] dark:text-slate-400">
                Applied Date
              </dt>
              <dd className="mt-0.5 text-sm text-[#1D2D3E] dark:text-slate-200">
                {formatShortDate(candidate.appliedDate)}
              </dd>
            </div>
            {candidate.rejectionReason && (
              <div>
                <dt className="text-xs font-medium text-[#BB0000] dark:text-red-400">
                  Rejection Reason
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-[#1D2D3E] dark:text-slate-200">
                  {candidate.rejectionReason}
                </dd>
              </div>
            )}
            <div>
              <dt className="mb-1.5 text-xs font-medium text-[#556B82] dark:text-slate-400">
                Declared Skills
              </dt>
              <dd className="flex flex-wrap gap-1.5">
                {candidate.skills.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-[#D9E0E6] bg-[#F5F6F7] px-2 py-0.5 text-xs text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200"
                  >
                    {s}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </section>

        {/* Skill-Match Fit Score Breakdown */}
        <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A] lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D9E0E6] pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
                Skill-Match Fit Score Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                Evaluated against {requisition?.title || candidate.requisitionId} ({requisition?.minExperience ?? 0} yrs min experience)
              </p>
            </div>
            <div className="text-right">
              <div className={`font-mono text-3xl font-bold tabular-nums ${scoreColor}`}>
                {fit.totalScore}%
              </div>
              <div className={`text-xs font-semibold ${scoreColor}`}>{fit.bandLabel}</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="h-2.5 w-full overflow-hidden rounded-sm bg-[#E5E7EB] dark:bg-slate-800">
              <div
                className={`h-full transition-all ${barBg}`}
                style={{ width: `${fit.totalScore}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-[#556B82] dark:text-slate-400">
              <span>Red (&lt;50%)</span>
              <span>Amber (50–74%)</span>
              <span>Green (≥75%)</span>
            </div>
          </div>

          {/* Formula Explanation */}
          <div className="mt-4 rounded-md border border-[#D9E0E6] bg-[#F5F6F7] p-3.5 text-xs text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200">
            <p className="font-semibold text-[#1D2D3E] dark:text-slate-100">
              Scoring Formula
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#556B82] dark:text-slate-400">
              Fit Score = (Matched Skill Weights / Total Required Skill Weights) × 80 + Experience Score (max 20 pts)
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded border border-[#D9E0E6] bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#16202A]">
                <span className="text-[#556B82] dark:text-slate-400">
                  Skill Component:{' '}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#1D2D3E] dark:text-slate-100">
                  ({fit.matchedWeight} / {fit.totalRequiredWeight}) × 80 = {fit.skillScore} pts
                </span>
              </div>
              <div className="rounded border border-[#D9E0E6] bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#16202A]">
                <span className="text-[#556B82] dark:text-slate-400">
                  Experience Component:{' '}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#1D2D3E] dark:text-slate-100">
                  {candidate.yearsOfExperience} / {requisition?.minExperience ?? 0} yrs = {fit.experienceScore} pts
                </span>
              </div>
            </div>
          </div>

          {/* Matched vs Missing Skills */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold text-[#107E3E] dark:text-emerald-400">
                Matched Required Skills ({fit.matchedSkills.length})
              </h3>
              {fit.matchedSkills.length === 0 ? (
                <p className="mt-2 text-xs text-[#556B82] dark:text-slate-400">
                  No required skills matched.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {fit.matchedSkills.map((s) => (
                    <li
                      key={s.name}
                      className="flex items-center justify-between rounded border border-[#16A34A]/30 bg-emerald-50/50 px-2.5 py-1.5 text-xs dark:border-emerald-500/30 dark:bg-emerald-950/30"
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1D2D3E] dark:text-slate-100">
                        <Check className="h-3.5 w-3.5 text-[#107E3E] dark:text-emerald-400" />
                        {s.name}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#107E3E] dark:text-emerald-400">
                        weight {s.weight}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#BB0000] dark:text-red-400">
                Missing Required Skills ({fit.missingSkills.length})
              </h3>
              {fit.missingSkills.length === 0 ? (
                <p className="mt-2 text-xs text-[#107E3E] dark:text-emerald-400">
                  All required requisition skills matched.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {fit.missingSkills.map((s) => (
                    <li
                      key={s.name}
                      className="flex items-center justify-between rounded border border-[#DC2626]/25 bg-red-50/40 px-2.5 py-1.5 text-xs dark:border-red-500/30 dark:bg-red-950/30"
                    >
                      <span className="font-medium text-[#1D2D3E] dark:text-slate-100">
                        {s.name}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#BB0000] dark:text-red-400">
                        missed w{s.weight}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Interviews & Activity Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Candidate Interviews */}
        <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]">
          <div className="flex items-center justify-between border-b border-[#D9E0E6] pb-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
              Interview History & Feedback
            </h2>
            <button
              type="button"
              onClick={onGoToInterviews}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Manage Interviews</span>
            </button>
          </div>

          {candInterviews.length === 0 ? (
            <p className="py-6 text-sm text-[#556B82] dark:text-slate-400">
              No interviews scheduled or recorded for this candidate yet.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {candInterviews.map((iv) => {
                const interviewer = interviewerMap.get(iv.interviewerId);
                return (
                  <div
                    key={iv.id}
                    className="rounded-md border border-[#D9E0E6] bg-[#F5F6F7]/50 p-3.5 text-xs dark:border-slate-700 dark:bg-[#0E151D]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1D2D3E] dark:text-slate-100">
                        {interviewer?.name || iv.interviewerId} · {iv.mode}
                      </span>
                      <span
                        className={`font-semibold ${
                          iv.status === 'Completed'
                            ? 'text-[#107E3E] dark:text-emerald-400'
                            : 'text-[#0A6ED1] dark:text-blue-400'
                        }`}
                      >
                        {iv.status}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#556B82] dark:text-slate-400">
                      {formatShortDate(iv.date)} at {iv.time}
                    </p>
                    {iv.feedback && (
                      <div className="mt-2.5 border-t border-[#D9E0E6] pt-2 dark:border-slate-800">
                        <div className="flex items-center justify-between font-semibold text-[#1D2D3E] dark:text-slate-100">
                          <span>Rating: {iv.feedback.rating} / 5</span>
                          <span>Recommendation: {iv.feedback.recommendation}</span>
                        </div>
                        <p className="mt-1 text-[#556B82] dark:text-slate-300">
                          {iv.feedback.comments}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Activity Log Panel */}
        <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]">
          <div className="border-b border-[#D9E0E6] pb-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
              Activity Log
            </h2>
            <p className="text-xs text-[#556B82] dark:text-slate-400">
              Timestamped audit trail of every action taken on this candidate
            </p>
          </div>

          <ol className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
            {candidate.activityLog.map((entry) => (
              <li
                key={entry.id}
                className="border-b border-[#D9E0E6] pb-3 last:border-none last:pb-0 dark:border-slate-800"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1D2D3E] dark:text-slate-100">
                    {entry.action}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#556B82] dark:text-slate-400 shrink-0">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(entry.timestamp)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#556B82] dark:text-slate-300">
                  {entry.details}
                </p>
                <p className="mt-0.5 text-[11px] text-[#556B82]/80 dark:text-slate-500">
                  By: {entry.actor}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Reject Reason Modal */}
      {rejectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-reject-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[#D9E0E6] bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#16202A]">
            <h2 id="profile-reject-title" className="text-base font-bold text-[#1D2D3E] dark:text-slate-100">
              Reject Candidate: {candidate.fullName}
            </h2>
            <p className="mt-1 text-xs text-[#556B82] dark:text-slate-400">
              Select a mandatory rejection reason before moving this candidate to Rejected.
            </p>

            <div className="mt-4">
              <label
                htmlFor="profile-reject-reason"
                className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
              >
                Rejection Reason *
              </label>
              <select
                id="profile-reject-reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
              >
                {REJECTION_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="rounded-md border border-[#D9E0E6] bg-white px-4 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="rounded-md bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
