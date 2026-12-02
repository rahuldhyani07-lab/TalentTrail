import React, { useMemo, useState } from 'react';
import { Eye, Plus, Search, X } from 'lucide-react';
import {
  ALL_STAGES,
  CANDIDATE_SOURCES,
  Candidate,
  CandidateSource,
  MASTER_SKILLS,
  PipelineStage,
  Requisition,
} from '../types/ats';
import {
  CandidateFormInput,
  calculateFitScore,
  formatShortDate,
  getDaysInCurrentStage,
} from '../utils/atsEngine';

interface CandidatesViewProps {
  candidates: Candidate[];
  requisitions: Requisition[];
  onAddCandidate: (
    input: CandidateFormInput
  ) => { ok: true; candidate: Candidate } | { ok: false; errors: Record<string, string> };
  onSelectCandidate: (candidateId: string) => void;
}

export function CandidatesView({
  candidates,
  requisitions,
  onAddCandidate,
  onSelectCandidate,
}: CandidatesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | PipelineStage>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | CandidateSource>('ALL');
  const [reqFilter, setReqFilter] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CandidateFormInput>({
    fullName: '',
    email: '',
    phone: '',
    skills: [],
    yearsOfExperience: 2,
    source: 'LinkedIn',
    requisitionId: requisitions[0]?.id || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const reqMap = useMemo(
    () => new Map(requisitions.map((r) => [r.id, r])),
    [requisitions]
  );

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter((c) => {
      if (stageFilter !== 'ALL' && c.stage !== stageFilter) return false;
      if (sourceFilter !== 'ALL' && c.source !== sourceFilter) return false;
      if (reqFilter !== 'ALL' && c.requisitionId !== reqFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [candidates, reqFilter, searchQuery, sourceFilter, stageFilter]);

  const openAddModal = () => {
    const defaultReq =
      requisitions.find((r) => r.status === 'Open')?.id || requisitions[0]?.id || '';
    setForm({
      fullName: '',
      email: '',
      phone: '',
      skills: [],
      yearsOfExperience: 2,
      source: 'LinkedIn',
      requisitionId: defaultReq,
    });
    setErrors({});
    setModalOpen(true);
  };

  const toggleSkill = (skill: string) => {
    setForm((prev) => {
      const exists = prev.skills.includes(skill);
      const next = exists
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill];
      return { ...prev, skills: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddCandidate(form);
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9E0E6] pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1D2D3E] dark:text-slate-100">
            Candidates
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            Browse applicants, filter by pipeline stage or source, and inspect skill-match Fit Scores.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Candidate</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#D9E0E6] bg-white p-4 dark:border-slate-700/80 dark:bg-[#16202A] sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="cand-search"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Search Name, Email, or Skill
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#556B82] dark:text-slate-400" />
            <input
              id="cand-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidates..."
              className="w-full rounded-md border border-[#D9E0E6] bg-white py-2 pl-9 pr-3 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="cand-req-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Requisition
          </label>
          <select
            id="cand-req-filter"
            value={reqFilter}
            onChange={(e) => setReqFilter(e.target.value)}
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Requisitions</option>
            {requisitions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.id})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cand-stage-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Stage
          </label>
          <select
            id="cand-stage-filter"
            value={stageFilter}
            onChange={(e) =>
              setStageFilter(e.target.value as 'ALL' | PipelineStage)
            }
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Stages</option>
            {ALL_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cand-source-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Source
          </label>
          <select
            id="cand-source-filter"
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(e.target.value as 'ALL' | CandidateSource)
            }
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Sources</option>
            {CANDIDATE_SOURCES.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Candidate Table */}
      <div className="overflow-hidden rounded-lg border border-[#D9E0E6] bg-white dark:border-slate-700/80 dark:bg-[#16202A]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D9E0E6] bg-[#F5F6F7] text-xs font-semibold text-[#556B82] dark:border-slate-800 dark:bg-[#0E151D] dark:text-slate-400">
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Applied Requisition</th>
                <th className="px-4 py-3">Skills & Exp</th>
                <th className="px-4 py-3 text-right">Fit Score</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
              {filteredCandidates.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-[#556B82] dark:text-slate-400"
                  >
                    No candidates match your current search or filters.
                  </td>
                </tr>
              ) : (
                filteredCandidates.map((cand) => {
                  const req = reqMap.get(cand.requisitionId);
                  const fit = calculateFitScore(cand, req);
                  const daysInStage = getDaysInCurrentStage(cand);

                  const scoreColor =
                    fit.band === 'green'
                      ? 'text-[#107E3E] dark:text-emerald-400'
                      : fit.band === 'amber'
                        ? 'text-[#B45309] dark:text-amber-400'
                        : 'text-[#BB0000] dark:text-red-400';

                  const stageColor =
                    cand.stage === 'Joined'
                      ? 'text-[#107E3E] dark:text-emerald-400'
                      : cand.stage === 'Rejected'
                        ? 'text-[#BB0000] dark:text-red-400'
                        : cand.stage === 'Offer'
                          ? 'text-[#0A6ED1] dark:text-blue-400'
                          : 'text-[#1D2D3E] dark:text-slate-200';

                  return (
                    <tr
                      key={cand.id}
                      className="hover:bg-[#F5F6F7]/60 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand.id)}
                          className="text-left font-semibold text-[#0A6ED1] hover:underline dark:text-blue-400"
                        >
                          {cand.fullName}
                        </button>
                        <div className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                          {cand.email}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#556B82] dark:text-slate-400">
                          {cand.id} · Applied {formatShortDate(cand.appliedDate)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-[#1D2D3E] dark:text-slate-100">
                          {req?.title || cand.requisitionId}
                        </div>
                        <div className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                          {req?.department || '—'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-mono text-xs text-[#1D2D3E] tabular-nums dark:text-slate-200">
                          {cand.yearsOfExperience} yrs experience
                        </div>
                        <div className="mt-1 max-w-xs text-xs text-[#556B82] dark:text-slate-400">
                          {cand.skills.join(' · ')}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${scoreColor}`}
                        >
                          {fit.totalScore}%
                        </span>
                        <div className="text-[11px] text-[#556B82] dark:text-slate-400">
                          {fit.bandLabel}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className={`text-xs font-semibold ${stageColor}`}>
                          {cand.stage}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#556B82] tabular-nums dark:text-slate-400">
                          {daysInStage}d in stage
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-[#1D2D3E] dark:text-slate-200">
                        {cand.source}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand.id)}
                          className="inline-flex items-center gap-1.5 rounded border border-[#D9E0E6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#0A6ED1] dark:text-blue-400" />
                          <span>Profile</span>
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

      {/* Add Candidate Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cand-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#D9E0E6] bg-white shadow-xl dark:border-slate-700 dark:bg-[#16202A]">
            <div className="flex items-center justify-between border-b border-[#D9E0E6] px-6 py-4 dark:border-slate-800">
              <h2 id="cand-modal-title" className="text-lg font-bold text-[#1D2D3E] dark:text-slate-100">
                Add New Candidate
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded p-1 text-[#556B82] hover:bg-[#F5F6F7] hover:text-[#1D2D3E] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cand-form-name"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Full Name *
                  </label>
                  <input
                    id="cand-form-name"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Meenakshi Sundaram"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cand-form-email"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Unique Email Address *
                  </label>
                  <input
                    id="cand-form-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="e.g. meenakshi@orane-demo.org"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cand-form-phone"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="cand-form-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="e.g. +91 98201 11499"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cand-form-exp"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Years of Experience *
                  </label>
                  <input
                    id="cand-form-exp"
                    type="number"
                    min={0}
                    step={0.5}
                    value={form.yearsOfExperience}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        yearsOfExperience: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.yearsOfExperience && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.yearsOfExperience}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cand-form-req"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Applied Requisition *
                  </label>
                  <select
                    id="cand-form-req"
                    value={form.requisitionId}
                    onChange={(e) =>
                      setForm({ ...form, requisitionId: e.target.value })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    {requisitions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.id} · {r.status})
                      </option>
                    ))}
                  </select>
                  {errors.requisitionId && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.requisitionId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cand-form-source"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Source *
                  </label>
                  <select
                    id="cand-form-source"
                    value={form.source}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        source: e.target.value as CandidateSource,
                      })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    {CANDIDATE_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Skill Selector */}
              <div>
                <p className="mb-2 text-xs font-semibold text-[#1D2D3E] dark:text-slate-200">
                  Candidate Skills * ({form.skills.length} selected)
                </p>
                <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto rounded-md border border-[#D9E0E6] bg-[#F5F6F7]/50 p-3 dark:border-slate-700 dark:bg-[#0E151D] sm:grid-cols-3">
                  {MASTER_SKILLS.map((skill) => {
                    const checked = form.skills.includes(skill);
                    return (
                      <label
                        key={skill}
                        className={`flex cursor-pointer items-center gap-2 rounded border px-2.5 py-1.5 text-xs ${
                          checked
                            ? 'border-[#0A6ED1] bg-[#EBF5FF] font-semibold text-[#0A6ED1] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-[#D9E0E6] bg-white text-[#1D2D3E] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSkill(skill)}
                          className="accent-[#0A6ED1]"
                        />
                        <span className="truncate">{skill}</span>
                      </label>
                    );
                  })}
                </div>
                {errors.skills && (
                  <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                    {errors.skills}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#D9E0E6] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#D9E0E6] bg-white px-4 py-2 text-sm font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF]"
                >
                  Add Candidate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
