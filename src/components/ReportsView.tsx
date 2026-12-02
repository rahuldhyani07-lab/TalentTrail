import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Candidate, Requisition } from '../types/ats';
import {
  computeFunnelReport,
  computeSourceReport,
  exportToCsv,
} from '../utils/atsEngine';

interface ReportsViewProps {
  candidates: Candidate[];
  requisitions: Requisition[];
}

export function ReportsView({ candidates, requisitions }: ReportsViewProps) {
  const [reqFilter, setReqFilter] = useState<string>('ALL');

  const funnel = useMemo(
    () => computeFunnelReport(candidates, reqFilter),
    [candidates, reqFilter]
  );

  const sourceReport = useMemo(
    () => computeSourceReport(candidates),
    [candidates]
  );

  const maxFunnelCount = Math.max(
    1,
    ...funnel.rows.map((r) => r.currentCount)
  );

  const maxSourceCandidates = Math.max(
    1,
    ...sourceReport.rows.map((r) => r.candidates)
  );

  const handleExportFunnelCsv = () => {
    const reqLabel =
      reqFilter === 'ALL'
        ? 'all_requisitions'
        : reqFilter.toLowerCase();
    exportToCsv(
      `talenttrail_pipeline_funnel_${reqLabel}.csv`,
      ['Stage', 'Current Candidates', 'Total Stage Visits', 'Average Days in Stage', 'Bottleneck'],
      funnel.rows.map((r) => [
        r.stage,
        r.currentCount,
        r.visitCount,
        r.avgDays.toFixed(1),
        r.isSlowest ? 'Slowest Stage' : '',
      ])
    );
  };

  const handleExportSourceCsv = () => {
    exportToCsv(
      'talenttrail_source_effectiveness.csv',
      ['Source', 'Candidates', 'Hires (Joined)', 'Conversion Rate (%)', 'Avg Time-to-Hire (Days)'],
      sourceReport.rows.map((r) => [
        r.source,
        r.candidates,
        r.hires,
        r.conversionRate.toFixed(1),
        r.avgTimeToHireDays !== null ? r.avgTimeToHireDays.toFixed(1) : 'N/A',
      ])
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            Recruiting Analytics & Reports
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            Live metrics computed directly from current pipeline state and stage timestamps.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="no-print inline-flex items-center gap-2 rounded-md border border-[#D9E0E6] bg-white px-4 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4 text-[#0A6ED1] dark:text-blue-400" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      {/* REPORT 1: Pipeline Funnel and Bottleneck Report */}
      <section
        aria-labelledby="report-1-heading"
        className="print-break-inside-avoid rounded-lg border border-[#D9E0E6] bg-white p-6 dark:border-slate-700/80 dark:bg-[#16202A]"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 lg:flex-row lg:items-end">
          <div>
            <h2 id="report-1-heading" className="text-lg font-bold text-[#1D2D3E] dark:text-slate-100">
              Report 1: Pipeline Funnel and Bottleneck Report
            </h2>
            <p className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
              Current stage volume and average days spent per stage across{' '}
              <span className="font-mono font-semibold text-[#1D2D3E] dark:text-slate-100">
                {funnel.totalCandidates}
              </span>{' '}
              candidate(s)
            </p>
          </div>

          <div className="no-print flex flex-wrap items-end gap-2.5">
            <div className="w-56">
              <label
                htmlFor="rep1-req-filter"
                className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
              >
                Filter by Requisition
              </label>
              <select
                id="rep1-req-filter"
                value={reqFilter}
                onChange={(e) => setReqFilter(e.target.value)}
                className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-1.5 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
              >
                <option value="ALL">All Requisitions</option>
                {requisitions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.id})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportFunnelCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D9E0E6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-[#0A6ED1] dark:text-blue-400" />
              <span>Export as CSV</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0A6ED1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#085CAF]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>

        {/* Auto-Generated Bottleneck Insight */}
        <div className="mt-4 rounded-md border border-[#D97706]/40 bg-amber-50/70 px-4 py-3 text-sm text-[#1D2D3E] dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-slate-100">
          <span className="font-semibold text-[#B45309] dark:text-amber-400">
            Insight:{' '}
          </span>
          <span>{funnel.insight}</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Funnel Bar Chart */}
          <div>
            <h3 className="mb-3 text-xs font-semibold text-[#556B82] dark:text-slate-400">
              Candidate Count by Stage
            </h3>
            <div className="space-y-3">
              {funnel.rows.map((row) => {
                const widthPct = Math.round(
                  (row.currentCount / maxFunnelCount) * 100
                );
                const barColor =
                  row.stage === 'Rejected'
                    ? 'bg-[#DC2626]'
                    : row.stage === 'Joined'
                      ? 'bg-[#16A34A]'
                      : row.isSlowest
                        ? 'bg-[#D97706]'
                        : 'bg-[#0A6ED1]';

                return (
                  <div key={row.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1D2D3E] dark:text-slate-200">
                        {row.stage}
                        {row.isSlowest && (
                          <span className="ml-2 font-semibold text-[#B45309] dark:text-amber-400">
                            (Slowest)
                          </span>
                        )}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#1D2D3E] dark:text-slate-100">
                        {row.currentCount}
                      </span>
                    </div>
                    <div className="h-6 w-full overflow-hidden rounded border border-[#D9E0E6] bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D]">
                      <div
                        className={`h-full transition-all duration-300 ${barColor}`}
                        style={{
                          width: `${row.currentCount === 0 ? 0 : Math.max(6, widthPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage Latency Table */}
          <div>
            <h3 className="mb-3 text-xs font-semibold text-[#556B82] dark:text-slate-400">
              Average Days Spent per Stage
            </h3>
            <div className="overflow-x-auto rounded-md border border-[#D9E0E6] dark:border-slate-700">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D9E0E6] bg-[#F5F6F7] text-xs font-semibold text-[#556B82] dark:border-slate-800 dark:bg-[#0E151D] dark:text-slate-400">
                    <th className="px-3.5 py-2.5">Stage</th>
                    <th className="px-3.5 py-2.5 text-right">Current</th>
                    <th className="px-3.5 py-2.5 text-right">Visits</th>
                    <th className="px-3.5 py-2.5 text-right">Avg Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
                  {funnel.rows.map((row) => (
                    <tr
                      key={row.stage}
                      className={
                        row.isSlowest
                          ? 'bg-amber-50/70 font-semibold dark:bg-amber-950/30'
                          : ''
                      }
                    >
                      <td className="px-3.5 py-2.5 text-xs text-[#1D2D3E] dark:text-slate-200">
                        <span>{row.stage}</span>
                        {row.isSlowest && (
                          <span className="ml-2 text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                            Bottleneck
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums dark:text-slate-100">
                        {row.currentCount}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[#556B82] dark:text-slate-400">
                        {row.visitCount}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono text-xs tabular-nums ${
                          row.isSlowest
                            ? 'font-bold text-[#B45309] dark:text-amber-400'
                            : 'text-[#1D2D3E] dark:text-slate-100'
                        }`}
                      >
                        {row.visitCount > 0 ? `${row.avgDays.toFixed(1)} d` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* REPORT 2: Source Effectiveness and Time-to-Hire Report */}
      <section
        aria-labelledby="report-2-heading"
        className="print-break-inside-avoid rounded-lg border border-[#D9E0E6] bg-white p-6 dark:border-slate-700/80 dark:bg-[#16202A]"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 lg:flex-row lg:items-end">
          <div>
            <h2 id="report-2-heading" className="text-lg font-bold text-[#1D2D3E] dark:text-slate-100">
              Report 2: Source Effectiveness and Time-to-Hire Report
            </h2>
            <p className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
              Comparison of applicant volume, Joined hires, conversion rate, and average days to hire across all 5 sources
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportSourceCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D9E0E6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-[#0A6ED1] dark:text-blue-400" />
              <span>Export as CSV</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0A6ED1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#085CAF]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>

        {/* Auto-Generated Best Source Insight */}
        <div className="mt-4 rounded-md border border-[#16A34A]/35 bg-emerald-50/60 px-4 py-3 text-sm text-[#1D2D3E] dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-slate-100">
          <span className="font-semibold text-[#107E3E] dark:text-emerald-400">
            Insight:{' '}
          </span>
          <span>{sourceReport.insight}</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Source Comparison Chart */}
          <div>
            <div className="mb-3 flex items-center justify-between text-xs text-[#556B82] dark:text-slate-400">
              <span className="font-semibold">Applicants vs. Hires by Source</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#0A6ED1]" />
                  Applicants
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#16A34A]" />
                  Hired (Joined)
                </span>
              </div>
            </div>

            <div className="space-y-3.5">
              {sourceReport.rows.map((row) => {
                const candWidth = Math.round(
                  (row.candidates / maxSourceCandidates) * 100
                );
                const hireWidth = Math.round(
                  (row.hires / maxSourceCandidates) * 100
                );
                const isBest = sourceReport.bestSource === row.source;

                return (
                  <div key={row.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1D2D3E] dark:text-slate-200">
                        {row.source}
                        {isBest && (
                          <span className="ml-2 font-semibold text-[#107E3E] dark:text-emerald-400">
                            (Top Source)
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#556B82] dark:text-slate-400">
                        {row.candidates} total ·{' '}
                        <strong className="text-[#107E3E] dark:text-emerald-400">
                          {row.hires} hired
                        </strong>{' '}
                        ({row.conversionRate.toFixed(1)}%)
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="h-3.5 w-full overflow-hidden rounded border border-[#D9E0E6] bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D]">
                        <div
                          className="h-full bg-[#0A6ED1] transition-all duration-300"
                          style={{
                            width: `${row.candidates === 0 ? 0 : Math.max(4, candWidth)}%`,
                          }}
                        />
                      </div>
                      <div className="h-3.5 w-full overflow-hidden rounded border border-[#D9E0E6] bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D]">
                        <div
                          className="h-full bg-[#16A34A] transition-all duration-300"
                          style={{
                            width: `${row.hires === 0 ? 0 : Math.max(4, hireWidth)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Source Metrics Table */}
          <div>
            <h3 className="mb-3 text-xs font-semibold text-[#556B82] dark:text-slate-400">
              Conversion & Time-to-Hire Breakdown
            </h3>
            <div className="overflow-x-auto rounded-md border border-[#D9E0E6] dark:border-slate-700">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D9E0E6] bg-[#F5F6F7] text-xs font-semibold text-[#556B82] dark:border-slate-800 dark:bg-[#0E151D] dark:text-slate-400">
                    <th className="px-3.5 py-2.5">Source</th>
                    <th className="px-3.5 py-2.5 text-right">Candidates</th>
                    <th className="px-3.5 py-2.5 text-right">Hires</th>
                    <th className="px-3.5 py-2.5 text-right">Conversion %</th>
                    <th className="px-3.5 py-2.5 text-right">Avg Time-to-Hire</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
                  {sourceReport.rows.map((row) => {
                    const isBest = sourceReport.bestSource === row.source;
                    return (
                      <tr
                        key={row.source}
                        className={
                          isBest
                            ? 'bg-emerald-50/50 font-semibold dark:bg-emerald-950/30'
                            : ''
                        }
                      >
                        <td className="px-3.5 py-2.5 text-xs text-[#1D2D3E] dark:text-slate-200">
                          {row.source}
                          {isBest && (
                            <span className="ml-2 text-[11px] font-semibold text-[#107E3E] dark:text-emerald-400">
                              Best
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums dark:text-slate-100">
                          {row.candidates}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums dark:text-slate-100">
                          {row.hires}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[#0A6ED1] dark:text-blue-400">
                          {row.conversionRate.toFixed(1)}%
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums dark:text-slate-100">
                          {row.avgTimeToHireDays !== null
                            ? `${row.avgTimeToHireDays.toFixed(1)} d`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
