import React, { useMemo, useState } from 'react';
import { Edit3, Lock, Plus, Search, Unlock, X } from 'lucide-react';
import {
  Candidate,
  MASTER_SKILLS,
  Requisition,
  RequisitionPriority,
  RequisitionStatus,
  WeightedSkill,
} from '../types/ats';
import { RequisitionFormInput, formatShortDate } from '../utils/atsEngine';

interface RequisitionsViewProps {
  requisitions: Requisition[];
  candidates: Candidate[];
  onSaveRequisition: (
    input: RequisitionFormInput,
    editingId?: string
  ) => { ok: true; requisition: Requisition } | { ok: false; errors: Record<string, string> };
  onToggleStatus: (requisitionId: string) => void;
}

const EMPTY_FORM: RequisitionFormInput = {
  title: '',
  department: '',
  location: '',
  openings: 1,
  priority: 'Medium',
  minExperience: 1,
  status: 'Open',
  hiringManager: '',
  requiredSkills: [],
};

export function RequisitionsView({
  requisitions,
  candidates,
  onSaveRequisition,
  onToggleStatus,
}: RequisitionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RequisitionStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | RequisitionPriority>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<RequisitionFormInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [skillChoice, setSkillChoice] = useState<string>(MASTER_SKILLS[0]);
  const [skillWeight, setSkillWeight] = useState<number>(3);

  const filteredRequisitions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requisitions.filter((req) => {
      if (statusFilter !== 'ALL' && req.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && req.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        req.title.toLowerCase().includes(q) ||
        req.department.toLowerCase().includes(q) ||
        req.location.toLowerCase().includes(q) ||
        req.hiringManager.toLowerCase().includes(q) ||
        req.id.toLowerCase().includes(q)
      );
    });
  }, [priorityFilter, requisitions, searchQuery, statusFilter]);

  const openCreateModal = () => {
    setEditingId(undefined);
    setForm({ ...EMPTY_FORM, requiredSkills: [] });
    setErrors({});
    setSkillChoice(MASTER_SKILLS[0]);
    setSkillWeight(3);
    setModalOpen(true);
  };

  const openEditModal = (req: Requisition) => {
    setEditingId(req.id);
    setForm({
      title: req.title,
      department: req.department,
      location: req.location,
      openings: req.openings,
      priority: req.priority,
      minExperience: req.minExperience,
      status: req.status,
      hiringManager: req.hiringManager,
      requiredSkills: req.requiredSkills.map((s) => ({ ...s })),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleAddSkill = () => {
    const exists = form.requiredSkills.some(
      (s) => s.name.toLowerCase() === skillChoice.toLowerCase()
    );
    if (exists) {
      setErrors((prev) => ({
        ...prev,
        requiredSkills: `${skillChoice} is already added to this requisition.`,
      }));
      return;
    }
    const nextSkills: WeightedSkill[] = [
      ...form.requiredSkills,
      { name: skillChoice, weight: skillWeight },
    ];
    setForm((prev) => ({ ...prev, requiredSkills: nextSkills }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.requiredSkills;
      return copy;
    });
  };

  const handleRemoveSkill = (skillName: string) => {
    setForm((prev) => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter((s) => s.name !== skillName),
    }));
  };

  const handleSkillWeightChange = (skillName: string, weight: number) => {
    setForm((prev) => ({
      ...prev,
      requiredSkills: prev.requiredSkills.map((s) =>
        s.name === skillName ? { ...s, weight } : s
      ),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSaveRequisition(form, editingId);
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
            Requisitions
          </h1>
          <p className="mt-1 text-sm text-[#556B82] dark:text-slate-400">
            Create, edit, prioritize, and close open roles with weighted skill requirements.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Create Requisition</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#D9E0E6] bg-white p-4 dark:border-slate-700/80 dark:bg-[#16202A] md:flex-row md:items-end">
        <div className="flex-1">
          <label
            htmlFor="req-search"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Search Requisitions
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#556B82] dark:text-slate-400" />
            <input
              id="req-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Title, department, location, manager, or ID..."
              className="w-full rounded-md border border-[#D9E0E6] bg-white py-2 pl-9 pr-3 text-sm text-[#1D2D3E] placeholder:text-[#556B82]/70 dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>

        <div className="w-full md:w-44">
          <label
            htmlFor="req-status-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Status
          </label>
          <select
            id="req-status-filter"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | RequisitionStatus)
            }
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        <div className="w-full md:w-44">
          <label
            htmlFor="req-priority-filter"
            className="mb-1 block text-xs font-medium text-[#556B82] dark:text-slate-400"
          >
            Priority
          </label>
          <select
            id="req-priority-filter"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'ALL' | RequisitionPriority)
            }
            className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
          >
            <option value="ALL">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      {/* Requisitions Data Table */}
      <div className="overflow-hidden rounded-lg border border-[#D9E0E6] bg-white dark:border-slate-700/80 dark:bg-[#16202A]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D9E0E6] bg-[#F5F6F7] text-xs font-semibold text-[#556B82] dark:border-slate-800 dark:bg-[#0E151D] dark:text-slate-400">
                <th className="px-4 py-3">ID & Role</th>
                <th className="px-4 py-3">Department & Location</th>
                <th className="px-4 py-3 text-right">Openings</th>
                <th className="px-4 py-3 text-right">Applicants</th>
                <th className="px-4 py-3">Weighted Skills</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E0E6] dark:divide-slate-800">
              {filteredRequisitions.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-[#556B82] dark:text-slate-400"
                  >
                    No requisitions match your current search or filters.
                  </td>
                </tr>
              ) : (
                filteredRequisitions.map((req) => {
                  const applicantCount = candidates.filter(
                    (c) => c.requisitionId === req.id
                  ).length;

                  const priorityColor =
                    req.priority === 'High'
                      ? 'text-[#BB0000] dark:text-red-400'
                      : req.priority === 'Medium'
                        ? 'text-[#B45309] dark:text-amber-400'
                        : 'text-[#556B82] dark:text-slate-400';

                  const statusColor =
                    req.status === 'Open'
                      ? 'text-[#107E3E] dark:text-emerald-400'
                      : 'text-[#556B82] dark:text-slate-400';

                  return (
                    <tr
                      key={req.id}
                      className="hover:bg-[#F5F6F7]/60 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-[#1D2D3E] dark:text-slate-100">
                          {req.title}
                        </div>
                        <div className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                          <span className="font-mono">{req.id}</span> · Mgr: {req.hiringManager}
                        </div>
                        <div className="mt-0.5 text-xs text-[#556B82] dark:text-slate-400">
                          Min {req.minExperience} yr exp · Created {formatShortDate(req.createdDate)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-[#1D2D3E] dark:text-slate-200">
                        <div className="font-medium">{req.department}</div>
                        <div className="mt-0.5 text-[#556B82] dark:text-slate-400">
                          {req.location}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right font-mono font-semibold tabular-nums dark:text-slate-100">
                        {req.openings}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right font-mono tabular-nums text-[#1D2D3E] dark:text-slate-200">
                        {applicantCount}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="flex max-w-xs flex-wrap gap-1.5">
                          {req.requiredSkills.map((s) => (
                            <span
                              key={s.name}
                              className="inline-flex items-center gap-1 rounded border border-[#D9E0E6] bg-[#F5F6F7] px-2 py-0.5 text-xs text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200"
                            >
                              <span>{s.name}</span>
                              <span className="font-mono text-[11px] font-semibold text-[#0A6ED1] dark:text-blue-400">
                                w{s.weight}
                              </span>
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className={`px-4 py-3.5 align-top text-xs font-semibold ${priorityColor}`}>
                        {req.priority}
                      </td>

                      <td className={`px-4 py-3.5 align-top text-xs font-semibold ${statusColor}`}>
                        {req.status}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(req)}
                            className="inline-flex items-center gap-1 rounded border border-[#D9E0E6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStatus(req.id)}
                            className="inline-flex items-center gap-1 rounded border border-[#D9E0E6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1D2D3E] hover:bg-[#F5F6F7] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {req.status === 'Open' ? (
                              <>
                                <Lock className="h-3.5 w-3.5 text-[#556B82] dark:text-slate-400" />
                                <span>Close</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5 text-[#0A6ED1] dark:text-blue-400" />
                                <span>Reopen</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Requisition Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="req-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#D9E0E6] bg-white shadow-xl dark:border-slate-700 dark:bg-[#16202A]">
            <div className="flex items-center justify-between border-b border-[#D9E0E6] px-6 py-4 dark:border-slate-800">
              <h2 id="req-modal-title" className="text-lg font-bold text-[#1D2D3E] dark:text-slate-100">
                {editingId ? `Edit Requisition (${editingId})` : 'Create New Requisition'}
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
                    htmlFor="form-req-title"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Job Title *
                  </label>
                  <input
                    id="form-req-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Senior Business Analyst"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-req-dept"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Department *
                  </label>
                  <input
                    id="form-req-dept"
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g. Business Operations"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.department && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.department}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-req-loc"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Location *
                  </label>
                  <input
                    id="form-req-loc"
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.location && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.location}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-req-hm"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Hiring Manager *
                  </label>
                  <input
                    id="form-req-hm"
                    type="text"
                    value={form.hiringManager}
                    onChange={(e) => setForm({ ...form, hiringManager: e.target.value })}
                    placeholder="e.g. Rohan Kulkarni"
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.hiringManager && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.hiringManager}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-req-openings"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Openings *
                  </label>
                  <input
                    id="form-req-openings"
                    type="number"
                    min={1}
                    value={form.openings}
                    onChange={(e) =>
                      setForm({ ...form, openings: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.openings && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.openings}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-req-exp"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Minimum Experience (Years) *
                  </label>
                  <input
                    id="form-req-exp"
                    type="number"
                    min={0}
                    step={0.5}
                    value={form.minExperience}
                    onChange={(e) =>
                      setForm({ ...form, minExperience: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  />
                  {errors.minExperience && (
                    <p className="mt-1 text-xs font-medium text-[#BB0000] dark:text-red-400">
                      {errors.minExperience}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-req-priority"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Priority
                  </label>
                  <select
                    id="form-req-priority"
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: e.target.value as RequisitionPriority,
                      })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="form-req-status"
                    className="mb-1 block text-xs font-semibold text-[#1D2D3E] dark:text-slate-200"
                  >
                    Status
                  </label>
                  <select
                    id="form-req-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as RequisitionStatus,
                      })
                    }
                    className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                  >
                    <option value="Open">Open</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Weighted Required Skills Builder */}
              <div className="rounded-md border border-[#D9E0E6] bg-[#F5F6F7]/70 p-4 dark:border-slate-700 dark:bg-[#0E151D]">
                <p className="text-xs font-semibold text-[#1D2D3E] dark:text-slate-200">
                  Required Skills & Weights (1 = Nice-to-have, 5 = Critical) *
                </p>

                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="skill-select"
                      className="mb-1 block text-[11px] font-medium text-[#556B82] dark:text-slate-400"
                    >
                      Skill
                    </label>
                    <select
                      id="skill-select"
                      value={skillChoice}
                      onChange={(e) => setSkillChoice(e.target.value)}
                      className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-100"
                    >
                      {MASTER_SKILLS.map((skill) => (
                        <option key={skill} value={skill}>
                          {skill}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="w-full sm:w-28">
                    <label
                      htmlFor="skill-weight"
                      className="mb-1 block text-[11px] font-medium text-[#556B82] dark:text-slate-400"
                    >
                      Weight (1–5)
                    </label>
                    <select
                      id="skill-weight"
                      value={skillWeight}
                      onChange={(e) => setSkillWeight(Number(e.target.value))}
                      className="w-full rounded-md border border-[#D9E0E6] bg-white px-3 py-2 font-mono text-sm text-[#1D2D3E] dark:border-slate-700 dark:bg-[#16202A] dark:text-slate-100"
                    >
                      {[1, 2, 3, 4, 5].map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="rounded-md border border-[#0A6ED1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0A6ED1] hover:bg-[#EBF5FF] dark:border-blue-500 dark:bg-[#16202A] dark:text-blue-400 dark:hover:bg-blue-950/50 whitespace-nowrap shrink-0"
                  >
                    + Add Skill
                  </button>
                </div>

                {errors.requiredSkills && (
                  <p className="mt-2 text-xs font-medium text-[#BB0000] dark:text-red-400">
                    {errors.requiredSkills}
                  </p>
                )}

                {form.requiredSkills.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {form.requiredSkills.map((skill) => (
                      <div
                        key={skill.name}
                        className="flex items-center justify-between gap-3 rounded border border-[#D9E0E6] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#16202A]"
                      >
                        <span className="font-medium text-[#1D2D3E] dark:text-slate-100">
                          {skill.name}
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs text-[#556B82] dark:text-slate-400">
                            <span>Weight:</span>
                            <select
                              aria-label={`Weight for ${skill.name}`}
                              value={skill.weight}
                              onChange={(e) =>
                                handleSkillWeightChange(skill.name, Number(e.target.value))
                              }
                              className="rounded border border-[#D9E0E6] bg-white px-2 py-1 font-mono text-xs text-[#1D2D3E] dark:border-slate-700 dark:bg-[#0E151D] dark:text-slate-100"
                            >
                              {[1, 2, 3, 4, 5].map((w) => (
                                <option key={w} value={w}>
                                  {w}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(skill.name)}
                            className="text-xs font-medium text-[#BB0000] hover:underline dark:text-red-400"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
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
                  {editingId ? 'Save Changes' : 'Create Requisition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
