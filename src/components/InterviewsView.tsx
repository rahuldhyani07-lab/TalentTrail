import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import {
  Candidate,
  Interview,
  InterviewFeedback,
  InterviewMode,
  InterviewStatus,
  Interviewer,
  Recommendation,
  Requisition,
} from '../types/ats';
import { formatShortDate } from '../utils/atsEngine';

interface InterviewsViewProps {
  candidates: Candidate[];
  requisitions: Requisition[];
  interviews: Interview[];
  interviewers: Interviewer[];
  onScheduleInterview: (params: {
    candidateId: string;
    interviewerId: string;
    date: string;
    time: string;
    mode: InterviewMode;
  }) => { ok: true; interview: Interview } | { ok: false; error: string };
  onRecordFeedback: (
    interviewId: string,
    feedback: Omit<InterviewFeedback, 'submittedAt'>
  ) => { ok: true } | { ok: false; error: string };
  onSelectCandidate: (candidateId: string) => void;
}

export function InterviewsView({
  candidates,
  requisitions,
  interviews,
  interviewers,
  onScheduleInterview,
  onRecordFeedback,
  onSelectCandidate,
}: InterviewsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | InterviewStatus>('ALL');
  const [interviewerFilter, setInterviewerFilter] = useState<string>('ALL');

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const interviewStageCandidates = useMemo(
    () => candidates.filter((c) => c.stage === 'Interview'),
    [candidates]
  );

  const todayYmd = new Date().toISOString().slice(0, 10);
  const [schedCandidateId, setSchedCandidateId] = useState<string>('');
  const [schedInterviewerId, setSchedInterviewerId] = useState<string>(
    interviewers[0]?.id || ''
  );
  const [schedDate, setSchedDate] = useState<string>(todayYmd);
  const [schedTime, setSchedTime] = useState<string>('10:30');
  const [schedMode, setSchedMode] = useState<InterviewMode>('Online');
  const [schedError, setSchedError] = useState<string | null>(null);

  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);
  const [rating, setRating] = useState<number>(4);
  const [recommendation, setRecommendation] = useState<Recommendation>('Hire');
  const [comments, setComments] = useState<string>('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const candMap = useMemo(
    () => new Map(candidates.map((c) => [c.id, c])),
    [candidates]
  );
  const reqMap = useMemo(
    () => new Map(requisitions.map((r) => [r.id, r])),
    [requisitions]
  );
  const interviewerMap = useMemo(
    () => new Map(interviewers.map((i) => [i.id, i])),
    [interviewers]
  );

  const filteredInterviews = useMemo(() => {
    return interviews
      .filter((iv) => {
        if (statusFilter !== 'ALL' && iv.status !== statusFilter) return false;
        if (interviewerFilter !== 'ALL' && iv.interviewerId !== interviewerFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  }, [interviewerFilter, interviews, statusFilter]);

  const openScheduleModal = () => {
    setSchedCandidateId(interviewStageCandidates[0]?.id || '');
    setSchedInterviewerId(interviewers[0]?.id || '');
    setSchedDate(todayYmd);
    setSchedTime('10:30');
    setSchedMode('Online');
    setSchedError(null);
    setScheduleOpen(true);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSchedError(null);
    const res = onScheduleInterview({
      candidateId: schedCandidateId,
      interviewerId: schedInterviewerId,
      date: schedDate,
      time: schedTime,
      mode: schedMode,
    });
    if (!res.ok) {
      setSchedError(res.error);
      return;
    }
    setScheduleOpen(false);
  };

  const openFeedbackModal = (iv: Interview) => {
    setFeedbackTarget(iv);
    setRating(iv.feedback?.rating ?? 4);
    setRecommendation(iv.feedback?.recommendation ?? 'Hire');
    setComments(iv.feedback?.comments ?? '');
    setFeedbackError(null);
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget) return;
    setFeedbackError(null);
    const res = onRecordFeedback(feedbackTarget.id, {
      rating,
      recommendation,
      comments,
    });
    if (!res.ok) {
      setFeedbackError(res.error);
      return;
    }
    setFeedbackTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            Interviews & Feedback
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            Schedule interviews for Interview-stage candidates (with conflict checks) and record evaluation feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={openScheduleModal}
          className="inline-flex items-center gap-2 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF] whitespace-nowrap shrink-0"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Schedule Interview</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#D9E0E6] bg-white p-4 dark:border-slate-700/80 dark:bg-[#16202A] sm:flex-row sm:items-end">
        <div className="w-full sm:w-52">
          <label
            htmlFor="iv-status-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Status
          </label>
          <select
            id="iv-status-filter"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | InterviewStatus)
            }
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="w-full sm:w-64">
          <label
            htmlFor="iv-interviewer-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Interviewer
          </label>
          <select
            id="iv-interviewer-filter"
            value={interviewerFilter}
            onChange={(e) => setInterviewerFilter(e.target.value)}
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Interviewers ({interviewers.length})</option>
            {interviewers.map((int) => (
              <option key={int.id} value={int.id}>
                {int.name} · {int.department}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interviews Table */}
      <div className="overflow-hidden rounded-lg border border-[#D9E0E6] bg-white dark:border-slate-700/80 dark:bg-[#16202A]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D9E0E6] bg-[#F5F6F7] text-xs font-semibold text-[#556B82] dark:border-slate-800 dark:bg-[#0E151D] dark:text-slate-400">
                <th className="px-4 py-3">Candidate & Role</th>
                <th className="px-4 py-3">Interviewer</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Feedback Summary</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
              {filteredInterviews.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-[#556B82] dark:text-slate-400"
                  >
                    No interviews match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredInterviews.map((iv) => {
                  const cand = candMap.get(iv.candidateId);
                  const req = reqMap.get(iv.requisitionId);
                  const interviewer = interviewerMap.get(iv.interviewerId);

                  return (
                    <tr
                      key={iv.id}
                      className="hover:bg-[#F5F6F7]/60 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => cand && onSelectCandidate(cand.id)}
                          className="font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
                        >
                          {cand?.fullName || iv.candidateId}
                        </button>
                        <div className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                          {req?.title || iv.requisitionId} · Stage: {cand?.stage || '—'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-[#1D2D3E] dark:text-slate-100">
                          {interviewer?.name || iv.interviewerId}
                        </div>
                        <div className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                          {interviewer?.department}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top font-mono text-xs tabular-nums text-[#1D2D3E] dark:text-slate-200">
                        <div>{formatShortDate(iv.date)}</div>
                        <div className="mt-0.5 text-[#556B82] dark:text-slate-400">
                          {iv.time}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-[#1D2D3E] dark:text-slate-200">
                        {iv.mode}
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs font-semibold">
                        <span
                          className={
                            iv.status === 'Completed'
                              ? 'text-[#107E3E] dark:text-emerald-400'
                              : 'text-[#0A6ED1] dark:text-blue-400'
                          }
                        >
                          {iv.status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs">
                        {iv.feedback ? (
                          <div className="max-w-xs">
                            <div className="font-semibold text-[#1D2D3E] dark:text-slate-100">
                              <span className="font-mono">{iv.feedback.rating}/5</span> ·{' '}
                              {iv.feedback.recommendation}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[#556B82] dark:text-slate-300">
                              {iv.feedback.comments}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#556B82] dark:text-slate-400">
                            Awaiting feedback
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <button
                          type="button"
                          onClick={() => openFeedbackModal(iv)}
                          className="inline-flex items-center gap-1.5 rounded border border-[#D9E0E6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {iv.status === 'Completed' ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#107E3E] dark:text-emerald-400" />
                              <span>Edit Feedback</span>
                            </>
                          ) : (
                            <>
                              <MessageSquarePlus className="h-3.5 w-3.5 text-[#0A6ED1] dark:text-blue-400" />
                              <span>Record Feedback</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Interview Modal */}
      {scheduleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sched-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#D9E0E6] bg-white shadow-xl dark:border-slate-700 dark:bg-[#16202A]">
            <div className="flex items-center justify-between border-b border-[#D9E0E6] px-6 py-4 dark:border-slate-800">
              <h2 id="sched-modal-title" className="text-lg font-bold text-[#1D2D3E] dark:text-slate-100">
                Schedule Interview
              </h2>
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                aria-label="Close modal"
                className="rounded p-1 text-[#556B82] hover:bg-[#F5F6F7] dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-4 p-6">
              {schedError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-[#DC2626] bg-red-50 px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-red-500/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626] dark:text-red-400" />
                  <span>{schedError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="sched-cand"
                  className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                >
                  Candidate (Interview Stage Only) *
                </label>
                {interviewStageCandidates.length === 0 ? (
                  <p className="rounded border border-[#D9E0E6] bg-[#F5F6F7] px-3 py-2 text-xs text-[#556B82] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-400">
                    No candidates are currently in the Interview stage. Move a candidate from Screened to Interview first.
                  </p>
                ) : (
                  <select
                    id="sched-cand"
                    value={schedCandidateId}
                    onChange={(e) => setSchedCandidateId(e.target.value)}
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    {interviewStageCandidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} — {reqMap.get(c.requisitionId)?.title || c.requisitionId}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label
                  htmlFor="sched-interviewer"
                  className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                >
                  Interviewer *
                </label>
                <select
                  id="sched-interviewer"
                  value={schedInterviewerId}
                  onChange={(e) => setSchedInterviewerId(e.target.value)}
                  className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                >
                  {interviewers.map((int) => (
                    <option key={int.id} value={int.id}>
                      {int.name} ({int.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="sched-date"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Date *
                  </label>
                  <input
                    id="sched-date"
                    type="date"
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sched-time"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Time *
                  </label>
                  <input
                    id="sched-time"
                    type="time"
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sched-mode"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Mode *
                  </label>
                  <select
                    id="sched-mode"
                    value={schedMode}
                    onChange={(e) => setSchedMode(e.target.value as InterviewMode)}
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    <option value="Online">Online</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[#D9E0E6] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setScheduleOpen(false)}
                  className="rounded-md border border-[#D9E0E6] bg-white px-4 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={interviewStageCandidates.length === 0}
                  className="rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF] disabled:opacity-50"
                >
                  Confirm Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Feedback Modal */}
      {feedbackTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fb-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#D9E0E6] bg-white shadow-xl dark:border-slate-700 dark:bg-[#16202A]">
            <div className="flex items-center justify-between border-b border-[#D9E0E6] px-6 py-4 dark:border-slate-800">
              <div>
                <h2 id="fb-modal-title" className="text-lg font-bold text-[#1D2D3E] dark:text-slate-100">
                  Record Interview Feedback
                </h2>
                <p className="text-xs text-[#556B82] dark:text-slate-400">
                  {candMap.get(feedbackTarget.candidateId)?.fullName} ·{' '}
                  {interviewerMap.get(feedbackTarget.interviewerId)?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTarget(null)}
                aria-label="Close modal"
                className="rounded p-1 text-[#556B82] hover:bg-[#F5F6F7] dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="space-y-4 p-6">
              {feedbackError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#DC2626] bg-red-50 px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-red-500/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {feedbackError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fb-rating"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Rating (1–5) *
                  </label>
                  <select
                    id="fb-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    <option value={1}>1 — Poor</option>
                    <option value={2}>2 — Below Bar</option>
                    <option value={3}>3 — Meets Bar (Offer eligible)</option>
                    <option value={4}>4 — Strong</option>
                    <option value={5}>5 — Exceptional</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="fb-rec"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Recommendation *
                  </label>
                  <select
                    id="fb-rec"
                    value={recommendation}
                    onChange={(e) =>
                      setRecommendation(e.target.value as Recommendation)
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    <option value="Hire">Hire</option>
                    <option value="Hold">Hold</option>
                    <option value="No Hire">No Hire</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="fb-comments"
                  className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                >
                  Interviewer Comments *
                </label>
                <textarea
                  id="fb-comments"
                  rows={4}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Summarize technical skills, communication, and role alignment..."
                  className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[#D9E0E6] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFeedbackTarget(null)}
                  className="rounded-md border border-[#D9E0E6] bg-white px-4 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF]"
                >
                  Save Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
