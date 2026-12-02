import { useState } from 'react';
import { CheckCircle2, Play, RotateCcw, XCircle } from 'lucide-react';
import { Candidate, Interview } from '../types/ats';
import {
  computeFunnelReport,
  transitionCandidateStage,
  validateRequisitionInput,
  validateStageTransition,
} from '../utils/atsEngine';

interface TestCasesViewProps {
  candidates: Candidate[];
  interviews: Interview[];
}

interface TestOutcome {
  status: 'IDLE' | 'PASS' | 'FAIL';
  expected: string;
  actual: string;
  ranAt?: string;
}

export function TestCasesView({ candidates, interviews }: TestCasesViewProps) {
  const [results, setResults] = useState<Record<'TC1' | 'TC2' | 'TC3', TestOutcome>>({
    TC1: {
      status: 'IDLE',
      expected:
        'Requisition validation rejects submission and returns field errors when mandatory fields (Title, Required Skills) are missing.',
      actual: 'Not executed yet.',
    },
    TC2: {
      status: 'IDLE',
      expected:
        'Pipeline rule blocks moving a Screened candidate directly to Offer with a stage-skipping error.',
      actual: 'Not executed yet.',
    },
    TC3: {
      status: 'IDLE',
      expected:
        'Advancing a candidate forward by one stage updates Funnel Report counts and stage average days dynamically.',
      actual: 'Not executed yet.',
    },
  });

  const runTc1 = () => {
    const res = validateRequisitionInput({
      title: '',
      department: 'Operations',
      location: 'Bengaluru',
      openings: 0,
      priority: 'High',
      minExperience: 2,
      status: 'Open',
      hiringManager: 'Rohan Kulkarni',
      requiredSkills: [],
    });

    const passed =
      res.valid === false &&
      Boolean(res.errors.title) &&
      Boolean(res.errors.openings) &&
      Boolean(res.errors.requiredSkills);

    setResults((prev) => ({
      ...prev,
      TC1: {
        status: passed ? 'PASS' : 'FAIL',
        expected: prev.TC1.expected,
        actual: passed
          ? `Validation rejected submission with ${Object.keys(res.errors).length} error(s): "${res.errors.title}", "${res.errors.openings}", "${res.errors.requiredSkills}"`
          : 'Validation unexpectedly accepted invalid requisition.',
        ranAt: new Date().toLocaleTimeString(),
      },
    }));
  };

  const runTc2 = () => {
    const screenedCandidate: Candidate = candidates.find(
      (c) => c.stage === 'Screened'
    ) || {
      id: 'TEST-CAN-SCREENED',
      fullName: 'Test Screened Candidate',
      email: 'test.screened@orane-demo.org',
      phone: '+91 90000 00001',
      skills: ['SQL', 'Excel'],
      yearsOfExperience: 2,
      source: 'LinkedIn',
      requisitionId: 'REQ-101',
      stage: 'Screened',
      appliedDate: new Date().toISOString(),
      stageHistory: [
        {
          stage: 'Applied',
          enteredAt: new Date(Date.now() - 86400000 * 2).toISOString(),
          exitedAt: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          stage: 'Screened',
          enteredAt: new Date(Date.now() - 86400000).toISOString(),
        },
      ],
      activityLog: [],
    };

    const check = validateStageTransition(
      screenedCandidate,
      'Offer',
      interviews
    );

    const passed =
      check.allowed === false &&
      Boolean(check.reason && check.reason.toLowerCase().includes('skipping'));

    setResults((prev) => ({
      ...prev,
      TC2: {
        status: passed ? 'PASS' : 'FAIL',
        expected: prev.TC2.expected,
        actual: !check.allowed
          ? `Blocked (${screenedCandidate.fullName}): "${check.reason}"`
          : 'Unexpectedly allowed stage skip from Screened to Offer.',
        ranAt: new Date().toLocaleTimeString(),
      },
    }));
  };

  const runTc3 = () => {
    const snapshot: Candidate[] = JSON.parse(JSON.stringify(candidates));
    let target = snapshot.find((c) => c.stage === 'Applied');

    if (!target) {
      const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
      target = {
        id: 'TEST-CAN-APPLIED',
        fullName: 'Synthetic Applied Candidate',
        email: 'synthetic.applied@orane-demo.org',
        phone: '+91 90000 00002',
        skills: ['SQL', 'Excel'],
        yearsOfExperience: 3,
        source: 'LinkedIn',
        requisitionId: 'REQ-101',
        stage: 'Applied',
        appliedDate: twoDaysAgo,
        stageHistory: [{ stage: 'Applied', enteredAt: twoDaysAgo }],
        activityLog: [],
      };
      snapshot.push(target);
    }

    const nowMs = Date.now();
    const beforeReport = computeFunnelReport(snapshot, 'ALL', nowMs);
    const beforeApplied =
      beforeReport.rows.find((r) => r.stage === 'Applied')?.currentCount ?? 0;
    const beforeScreened =
      beforeReport.rows.find((r) => r.stage === 'Screened')?.currentCount ?? 0;
    const beforeScreenedAvg =
      beforeReport.rows.find((r) => r.stage === 'Screened')?.avgDays ?? 0;

    const transition = transitionCandidateStage(target, 'Screened', interviews, {
      timestampIso: new Date(nowMs).toISOString(),
    });

    if (!transition.ok) {
      setResults((prev) => ({
        ...prev,
        TC3: {
          status: 'FAIL',
          expected: prev.TC3.expected,
          actual: `Transition failed unexpectedly: ${transition.error}`,
          ranAt: new Date().toLocaleTimeString(),
        },
      }));
      return;
    }

    const updatedSnapshot = snapshot.map((c) =>
      c.id === target!.id ? transition.candidate : c
    );
    const afterReport = computeFunnelReport(updatedSnapshot, 'ALL', nowMs);
    const afterApplied =
      afterReport.rows.find((r) => r.stage === 'Applied')?.currentCount ?? 0;
    const afterScreened =
      afterReport.rows.find((r) => r.stage === 'Screened')?.currentCount ?? 0;
    const afterScreenedAvg =
      afterReport.rows.find((r) => r.stage === 'Screened')?.avgDays ?? 0;

    const countsUpdated =
      afterApplied === beforeApplied - 1 &&
      afterScreened === beforeScreened + 1;
    const avgRecalculated =
      afterScreenedAvg !== beforeScreenedAvg ||
      (afterReport.rows.find((r) => r.stage === 'Screened')?.visitCount ?? 0) >
        (beforeReport.rows.find((r) => r.stage === 'Screened')?.visitCount ?? 0);

    const passed = countsUpdated && avgRecalculated;

    setResults((prev) => ({
      ...prev,
      TC3: {
        status: passed ? 'PASS' : 'FAIL',
        expected: prev.TC3.expected,
        actual: `Moved ${target!.fullName} (Applied → Screened). Applied count: ${beforeApplied} → ${afterApplied}; Screened count: ${beforeScreened} → ${afterScreened}; Screened avg days: ${beforeScreenedAvg.toFixed(1)}d → ${afterScreenedAvg.toFixed(1)}d.`,
        ranAt: new Date().toLocaleTimeString(),
      },
    }));
  };

  const runAll = () => {
    runTc1();
    runTc2();
    runTc3();
  };

  const resetResults = () => {
    setResults((prev) => ({
      TC1: { ...prev.TC1, status: 'IDLE', actual: 'Not executed yet.', ranAt: undefined },
      TC2: { ...prev.TC2, status: 'IDLE', actual: 'Not executed yet.', ranAt: undefined },
      TC3: { ...prev.TC3, status: 'IDLE', actual: 'Not executed yet.', ranAt: undefined },
    }));
  };

  const testCards: {
    id: 'TC1' | 'TC2' | 'TC3';
    title: string;
    runner: () => void;
  }[] = [
    {
      id: 'TC1',
      title: 'TC1: Submit requisition with missing mandatory fields',
      runner: runTc1,
    },
    {
      id: 'TC2',
      title: 'TC2: Move candidate from Screened directly to Offer',
      runner: runTc2,
    },
    {
      id: 'TC3',
      title: 'TC3: Move candidate forward one stage & verify funnel report updates',
      runner: runTc3,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            Built-in Verification Test Cases
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            One-click functional tests executing the live validation, pipeline transition, and reporting engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={resetResults}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D9E0E6] bg-white px-3.5 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Clear Results</span>
          </button>
          <button
            type="button"
            onClick={runAll}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF]"
          >
            <Play className="h-4 w-4" />
            <span>Run All Tests</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {testCards.map((tc) => {
          const outcome = results[tc.id];
          const isPass = outcome.status === 'PASS';
          const isFail = outcome.status === 'FAIL';

          return (
            <section
              key={tc.id}
              className="rounded-lg border border-[#D9E0E6] bg-white p-5 dark:border-slate-700/80 dark:bg-[#16202A]"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-[#D9E0E6] pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-semibold text-[#1D2D3E] dark:text-slate-100">
                    {tc.title}
                  </h2>
                  {isPass && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#107E3E] dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      PASS
                    </span>
                  )}
                  {isFail && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#BB0000] dark:text-red-400">
                      <XCircle className="h-4 w-4" />
                      FAIL
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {outcome.ranAt && (
                    <span className="font-mono text-xs text-[#556B82] dark:text-slate-400">
                      Ran at {outcome.ranAt}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={tc.runner}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#0A6ED1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0A6ED1] hover:bg-[#EBF5FF] dark:border-blue-500 dark:bg-[#0E151D] dark:text-blue-400 dark:hover:bg-blue-950/50 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Run {tc.id}</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-md border border-[#D9E0E6] bg-[#F5F6F7]/70 p-3.5 dark:border-slate-700 dark:bg-[#0E151D]">
                  <p className="text-xs font-semibold text-[#556B82] dark:text-slate-400">
                    Expected Result
                  </p>
                  <p className="mt-1 text-sm text-[#1D2D3E] dark:text-slate-200">
                    {outcome.expected}
                  </p>
                </div>

                <div
                  className={`rounded-md border p-3.5 ${
                    isPass
                      ? 'border-[#16A34A]/40 bg-emerald-50/50 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                      : isFail
                        ? 'border-[#DC2626]/40 bg-red-50/50 dark:border-red-500/40 dark:bg-red-950/30'
                        : 'border-[#D9E0E6] bg-[#F5F6F7]/70 dark:border-slate-700 dark:bg-[#0E151D]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#556B82] dark:text-slate-400">
                    Actual Output
                  </p>
                  <p className="mt-1 text-sm text-[#1D2D3E] dark:text-slate-200">
                    {outcome.actual}
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
