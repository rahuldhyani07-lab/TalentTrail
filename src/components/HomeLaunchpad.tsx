import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  FileCheck2,
  Kanban,
  Users,
} from 'lucide-react';
import {
  ALL_STAGES,
  Candidate,
  Interview,
  Interviewer,
  NavSection,
  Requisition,
} from '../types/ats';
import {
  calculateFitScore,
  countInterviewsThisWeek,
  formatShortDate,
} from '../utils/atsEngine';

interface HomeLaunchpadProps {
  requisitions: Requisition[];
  candidates: Candidate[];
  interviews: Interview[];
  interviewers: Interviewer[];
  onNavigate: (nav: NavSection) => void;
  onSelectCandidate: (candidateId: string) => void;
}

export function HomeLaunchpad({
  requisitions,
  candidates,
  interviews,
  interviewers,
  onNavigate,
  onSelectCandidate,
}: HomeLaunchpadProps) {
  const openReqsCount = requisitions.filter((r) => r.status === 'Open').length;
  const totalCandidatesCount = candidates.length;
  const interviewsThisWeekCount = countInterviewsThisWeek(interviews);
  const offersPendingCount = candidates.filter((c) => c.stage === 'Offer').length;

  const tiles = [
    {
      title: 'Open Requisitions',
      subtitle: 'Active job openings across Orane',
      value: openReqsCount,
      footer: `${requisitions.length} total requisitions`,
      icon: Briefcase,
      target: 'requisitions' as NavSection,
    },
    {
      title: 'Total Candidates',
      subtitle: 'Profiles in Orane talent pool',
      value: totalCandidatesCount,
      footer: `${candidates.filter((c) => c.stage === 'Joined').length} hired so far`,
      icon: Users,
      target: 'candidates' as NavSection,
    },
    {
      title: 'Interviews This Week',
      subtitle: 'Scheduled & completed this week',
      value: interviewsThisWeekCount,
      footer: `${interviews.filter((i) => i.status === 'Scheduled').length} total scheduled`,
      icon: CalendarClock,
      target: 'interviews' as NavSection,
    },
    {
      title: 'Offers Pending',
      subtitle: 'Candidates awaiting offer acceptance',
      value: offersPendingCount,
      footer: 'Review in Pipeline Kanban',
      icon: FileCheck2,
      target: 'pipeline' as NavSection,
    },
  ];

  const reqMap = new Map(requisitions.map((r) => [r.id, r]));
  const candMap = new Map(candidates.map((c) => [c.id, c]));
  const interviewerMap = new Map(interviewers.map((i) => [i.id, i]));

  const upcomingInterviews = interviews
    .filter((i) => i.status === 'Scheduled')
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .slice(0, 5);

  const stageCounts = ALL_STAGES.map((stage) => ({
    stage,
    count: candidates.filter((c) => c.stage === stage).length,
  }));

  const highFitCandidates = [...candidates]
    .filter((c) => c.stage !== 'Rejected' && c.stage !== 'Joined')
    .map((c) => ({
      candidate: c,
      req: reqMap.get(c.requisitionId),
      fit: calculateFitScore(c, reqMap.get(c.requisitionId)),
    }))
    .sort((a, b) => b.fit.totalScore - a.fit.totalScore)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            Recruiting Launchpad
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            Orane talent acquisition overview across requisitions, pipeline stages, and upcoming interviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('pipeline')}
            className="inline-flex items-center gap-2 rounded-md border border-[#D9E0E6] bg-white px-4 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Kanban className="h-4 w-4 text-[#0A6ED1] dark:text-blue-400" />
            <span>Open Pipeline</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF] whitespace-nowrap shrink-0"
          >
            <span>View Dynamic Reports</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4 SAP Fiori Launchpad KPI Tiles */}
      <section aria-label="Key Recruiting Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.title}
                type="button"
                onClick={() => onNavigate(tile.target)}
                className="group flex flex-col justify-between rounded-lg border border-[#D9E0E6] bg-white p-5 text-left transition-colors hover:border-[#0A6ED1] dark:border-slate-700/80 dark:bg-[#16202A] dark:hover:border-blue-400"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1D2D3E] group-hover:text-[#0A6ED1] dark:text-slate-100 dark:group-hover:text-blue-400">
                      {tile.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                      {tile.subtitle}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EBF5FF] text-[#0A6ED1] dark:bg-blue-950/70 dark:text-blue-400">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <div className="mt-5 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-3xl font-semibold text-[#0A6ED1] tabular-nums dark:text-blue-400">
                    {tile.value}
                  </span>
                  <span className="text-xs text-[#556B82] dark:text-slate-400">
                    {tile.footer}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Stage Distribution Overview Strip */}
      <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
              Active Pipeline Snapshot
            </h2>
            <p className="text-xs text-[#556B82] dark:text-slate-400">
              Live distribution of all {totalCandidatesCount} candidates across TalentTrail stages
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pipeline')}
            className="text-xs font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400 whitespace-nowrap shrink-0"
          >
            Manage Kanban Board →
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stageCounts.map((item) => (
            <div
              key={item.stage}
              className="rounded-md border border-[#D9E0E6] bg-[#F5F6F7]/60 px-3.5 py-3 dark:border-slate-700 dark:bg-[#0E151D]"
            >
              <p className="text-xs font-medium text-[#556B82] dark:text-slate-400">
                {item.stage}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#1D2D3E] tabular-nums dark:text-slate-100">
                {item.count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Two-Column Operational Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming Scheduled Interviews */}
        <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]">
          <div className="flex items-center justify-between gap-3 border-b border-[#D9E0E6] pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
                Upcoming Interviews
              </h2>
              <p className="text-xs text-[#556B82] dark:text-slate-400">
                Next scheduled sessions requiring interviewer attendance
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('interviews')}
              className="text-xs font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400 whitespace-nowrap shrink-0"
            >
              All Interviews →
            </button>
          </div>

          {upcomingInterviews.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#556B82] dark:text-slate-400">
              No scheduled interviews pending.
            </p>
          ) : (
            <div className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
              {upcomingInterviews.map((iv) => {
                const cand = candMap.get(iv.candidateId);
                const req = reqMap.get(iv.requisitionId);
                const interviewer = interviewerMap.get(iv.interviewerId);
                return (
                  <div
                    key={iv.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => cand && onSelectCandidate(cand.id)}
                        className="truncate text-sm font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
                      >
                        {cand?.fullName || iv.candidateId}
                      </button>
                      <p className="truncate text-xs text-[#556B82] dark:text-slate-400">
                        {req?.title || iv.requisitionId} · {interviewer?.name || 'Interviewer'} · {iv.mode}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs text-[#1D2D3E] tabular-nums dark:text-slate-200 shrink-0">
                      <div>{formatShortDate(iv.date)}</div>
                      <div className="text-[#556B82] dark:text-slate-400">{iv.time}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Matched Active Candidates */}
        <section className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]">
          <div className="flex items-center justify-between gap-3 border-b border-[#D9E0E6] pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
                Top Skill-Matched Active Candidates
              </h2>
              <p className="text-xs text-[#556B82] dark:text-slate-400">
                Ranked by weighted skill & experience Fit Score
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('candidates')}
              className="text-xs font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400 whitespace-nowrap shrink-0"
            >
              All Candidates →
            </button>
          </div>

          <div className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
            {highFitCandidates.map(({ candidate, req, fit }) => {
              const scoreColor =
                fit.band === 'green'
                  ? 'text-[#107E3E] dark:text-emerald-400'
                  : fit.band === 'amber'
                    ? 'text-[#B45309] dark:text-amber-400'
                    : 'text-[#BB0000] dark:text-red-400';
              return (
                <div
                  key={candidate.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectCandidate(candidate.id)}
                      className="truncate text-sm font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
                    >
                      {candidate.fullName}
                    </button>
                    <p className="truncate text-xs text-[#556B82] dark:text-slate-400">
                      {req?.title || candidate.requisitionId} · Stage: {candidate.stage} · {candidate.source}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-mono text-sm font-semibold tabular-nums ${scoreColor}`}>
                      {fit.totalScore}%
                    </span>
                    <div className="text-[11px] text-[#556B82] dark:text-slate-400">
                      {fit.bandLabel}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
