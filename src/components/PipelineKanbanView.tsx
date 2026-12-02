import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  GripVertical,
  XCircle,
} from 'lucide-react';
import {
  ALL_STAGES,
  Candidate,
  PipelineStage,
  REJECTION_REASONS,
  Requisition,
} from '../types/ats';
import {
  calculateFitScore,
  getDaysInCurrentStage,
  getNextStage,
} from '../utils/atsEngine';

interface PipelineKanbanViewProps {
  candidates: Candidate[];
  requisitions: Requisition[];
  onMoveStage: (
    candidateId: string,
    targetStage: PipelineStage,
    rejectionReason?: string
  ) => { ok: true } | { ok: false; error: string };
  onSelectCandidate: (candidateId: string) => void;
}

export function PipelineKanbanView({
  candidates,
  requisitions,
  onMoveStage,
  onSelectCandidate,
}: PipelineKanbanViewProps) {
  const [reqFilter, setReqFilter] = useState<string>('ALL');
  const [draggedCandidateId, setDraggedCandidateId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStage | null>(null);
  const [blockedError, setBlockedError] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<Candidate | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>(REJECTION_REASONS[0]);

  const reqMap = useMemo(
    () => new Map(requisitions.map((r) => [r.id, r])),
    [requisitions]
  );

  const filteredCandidates = useMemo(() => {
    if (reqFilter === 'ALL') return candidates;
    return candidates.filter((c) => c.requisitionId === reqFilter);
  }, [candidates, reqFilter]);

  const candidatesByStage = useMemo(() => {
    const grouped = new Map<PipelineStage, Candidate[]>();
    for (const stage of ALL_STAGES) {
      grouped.set(stage, []);
    }
    for (const cand of filteredCandidates) {
      grouped.get(cand.stage)?.push(cand);
    }
    return grouped;
  }, [filteredCandidates]);

  const attemptMove = (candidate: Candidate, targetStage: PipelineStage) => {
    setBlockedError(null);
    if (targetStage === 'Rejected') {
      if (candidate.stage === 'Joined' || candidate.stage === 'Rejected') {
        const res = onMoveStage(candidate.id, 'Rejected', rejectionReason);
        if (!res.ok) setBlockedError(res.error);
        return;
      }
      setRejectionReason(REJECTION_REASONS[0]);
      setRejectTarget(candidate);
      return;
    }

    const res = onMoveStage(candidate.id, targetStage);
    if (!res.ok) {
      setBlockedError(res.error);
    }
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    const res = onMoveStage(rejectTarget.id, 'Rejected', rejectionReason);
    if (!res.ok) {
      setBlockedError(res.error);
    } else {
      setRejectTarget(null);
    }
  };

  const handleDragStart = (e: React.DragEvent, candidateId: string) => {
    setDraggedCandidateId(candidateId);
    e.dataTransfer.setData('text/plain', candidateId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stage: PipelineStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStage: PipelineStage) => {
    e.preventDefault();
    const candidateId =
      e.dataTransfer.getData('text/plain') || draggedCandidateId;
    setDraggedCandidateId(null);
    setDragOverStage(null);

    if (!candidateId) return;
    const candidate = candidates.find((c) => c.id === candidateId);
    if (!candidate || candidate.stage === targetStage) return;

    attemptMove(candidate, targetStage);
  };

  return (
    <div className="space-y-5">
      {/* Header & Filter */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            Hiring Pipeline
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            Drag cards or use stage buttons. Stage skipping and unrated Offer moves are automatically enforced.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <label
            htmlFor="kanban-req-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Filter by Requisition
          </label>
          <select
            id="kanban-req-filter"
            value={reqFilter}
            onChange={(e) => setReqFilter(e.target.value)}
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-100"
          >
            <option value="ALL">All Requisitions ({candidates.length})</option>
            {requisitions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline Blocked Rule Alert */}
      {blockedError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-md border border-[#DC2626] bg-red-50 px-4 py-3 text-sm text-[#991B1B] dark:border-red-500/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626] dark:text-red-400" />
            <div>
              <span className="font-semibold">Pipeline Rule Enforced: </span>
              <span>{blockedError}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBlockedError(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Kanban Board Columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
        {ALL_STAGES.map((stage) => {
          const items = candidatesByStage.get(stage) || [];
          const isDropTarget = dragOverStage === stage;

          const headerAccent =
            stage === 'Joined'
              ? 'text-[#107E3E] dark:text-emerald-400'
              : stage === 'Rejected'
                ? 'text-[#BB0000] dark:text-red-400'
                : stage === 'Offer'
                  ? 'text-[#0A6ED1] dark:text-blue-400'
                  : 'text-[#1D2D3E] dark:text-slate-100';

          return (
            <section
              key={stage}
              aria-label={`${stage} stage column`}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => handleDrop(e, stage)}
              className={`flex min-h-[380px] flex-col rounded-lg border transition-colors ${
                isDropTarget
                  ? 'border-[#0A6ED1] bg-[#EBF5FF]/70 dark:border-blue-400 dark:bg-blue-950/30'
                  : 'border-[#D9E0E6] bg-[#ECEFF2]/70 dark:border-slate-800 dark:bg-[#111923]'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between rounded-t-lg border-b border-[#D9E0E6] bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-[#16202A]">
                <h2 className={`text-sm font-bold ${headerAccent}`}>{stage}</h2>
                <span className="font-mono text-xs font-semibold text-[#556B82] tabular-nums dark:text-slate-400">
                  {items.length}
                </span>
              </div>

              {/* Cards List */}
              <div className="flex flex-1 flex-col gap-2.5 p-2.5">
                {items.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#556B82] dark:text-slate-500">
                    No candidates
                  </p>
                ) : (
                  items.map((cand) => {
                    const req = reqMap.get(cand.requisitionId);
                    const fit = calculateFitScore(cand, req);
                    const days = getDaysInCurrentStage(cand);
                    const nextStage = getNextStage(cand.stage);

                    const scoreColor =
                      fit.band === 'green'
                        ? 'text-[#107E3E] dark:text-emerald-400'
                        : fit.band === 'amber'
                          ? 'text-[#B45309] dark:text-amber-400'
                          : 'text-[#BB0000] dark:text-red-400';

                    const isTerminal =
                      cand.stage === 'Joined' || cand.stage === 'Rejected';

                    return (
                      <article
                        key={cand.id}
                        draggable={!isTerminal}
                        onDragStart={(e) => handleDragStart(e, cand.id)}
                        onDragEnd={() => {
                          setDraggedCandidateId(null);
                          setDragOverStage(null);
                        }}
                        className={`rounded-md border border-[#D9E0E6] bg-white p-3 transition-shadow dark:border-slate-700/80 dark:bg-[#16202A] ${
                          !isTerminal ? 'cursor-grab hover:shadow-sm' : ''
                        } ${draggedCandidateId === cand.id ? 'opacity-60' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(cand.id)}
                            className="text-left text-sm font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
                          >
                            {cand.fullName}
                          </button>
                          {!isTerminal && (
                            <GripVertical
                              aria-hidden="true"
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#556B82]/60 dark:text-slate-500"
                            />
                          )}
                        </div>

                        <p className="mt-1 truncate text-xs text-[#1D2D3E] dark:text-slate-300">
                          {req?.title || cand.requisitionId}
                        </p>

                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className={`font-mono font-semibold tabular-nums ${scoreColor}`}>
                            {fit.totalScore}% Fit
                          </span>
                          <span className="font-mono text-[11px] text-[#556B82] tabular-nums dark:text-slate-400">
                            {days}d in stage
                          </span>
                        </div>

                        {cand.rejectionReason && (
                          <p className="mt-1.5 text-[11px] text-[#BB0000] dark:text-red-400">
                            Reason: {cand.rejectionReason}
                          </p>
                        )}

                        {!isTerminal && (
                          <div className="mt-3 flex flex-col gap-1.5 border-t border-[#D9E0E6] pt-2.5 dark:border-slate-800">
                            {nextStage && (
                              <button
                                type="button"
                                onClick={() => attemptMove(cand, nextStage)}
                                className="inline-flex w-full items-center justify-center gap-1 rounded bg-[#0A6ED1] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#085CAF]"
                              >
                                <span>Move to {nextStage}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => attemptMove(cand, 'Rejected')}
                              className="inline-flex w-full items-center justify-center gap-1 rounded border border-[#D9E0E6] bg-white px-2.5 py-1 text-xs font-medium text-[#BB0000] hover:bg-red-50 dark:border-slate-700 dark:bg-[#0E151D] dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <XCircle className="h-3 w-3" />
                              <span>Reject</span>
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Rejection Reason Modal */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kanban-reject-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[#D9E0E6] bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#16202A]">
            <h2 id="kanban-reject-title" className="text-base font-bold text-[#1D2D3E] dark:text-slate-100">
              Reject Candidate: {rejectTarget.fullName}
            </h2>
            <p className="mt-1 text-xs text-[#556B82] dark:text-slate-400">
              A rejection reason is required before moving this candidate out of{' '}
              <strong>{rejectTarget.stage}</strong>.
            </p>

            <div className="mt-4">
              <label
                htmlFor="kanban-reject-reason"
                className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
              >
                Rejection Reason *
              </label>
              <select
                id="kanban-reject-reason"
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
                onClick={() => setRejectTarget(null)}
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
