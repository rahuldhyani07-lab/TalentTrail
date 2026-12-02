/**
 * Core domain types and constants for TalentTrail (Orane ATS Prototype).
 * Designed with explicit unions and readonly arrays for predictable UI & reporting logic.
 */

export type NavSection =
  | 'home'
  | 'requisitions'
  | 'candidates'
  | 'pipeline'
  | 'interviews'
  | 'reports'
  | 'tests';

export type PipelineStage =
  | 'Applied'
  | 'Screened'
  | 'Interview'
  | 'Offer'
  | 'Joined'
  | 'Rejected';

/** Linear progression order for active hiring stages (excluding Rejected). */
export const ORDERED_ACTIVE_STAGES: readonly PipelineStage[] = [
  'Applied',
  'Screened',
  'Interview',
  'Offer',
  'Joined',
] as const;

/** All Kanban columns in exact left-to-right display order. */
export const ALL_STAGES: readonly PipelineStage[] = [
  'Applied',
  'Screened',
  'Interview',
  'Offer',
  'Joined',
  'Rejected',
] as const;

export type CandidateSource =
  | 'LinkedIn'
  | 'Referral'
  | 'Campus'
  | 'Job Portal'
  | 'Agency';

export const CANDIDATE_SOURCES: readonly CandidateSource[] = [
  'LinkedIn',
  'Referral',
  'Campus',
  'Job Portal',
  'Agency',
] as const;

export type RequisitionPriority = 'High' | 'Medium' | 'Low';
export type RequisitionStatus = 'Open' | 'Closed';

export type InterviewMode = 'Online' | 'On-site';
export type InterviewStatus = 'Scheduled' | 'Completed';
export type Recommendation = 'Hire' | 'Hold' | 'No Hire';

export const REJECTION_REASONS: readonly string[] = [
  'Skill mismatch',
  'Failed technical interview',
  'Insufficient experience',
  'Compensation expectations',
  'Candidate withdrew',
  'Role filled / On hold',
  'Communication & role alignment',
] as const;

/** Master catalog of skills used across Orane requisitions and candidate profiles. */
export const MASTER_SKILLS: readonly string[] = [
  'SQL',
  'Excel',
  'Power BI',
  'SAP ERP',
  'Requirements Gathering',
  'Stakeholder Management',
  'BPMN',
  'Supply Chain Planning',
  'Inventory Management',
  'Logistics',
  'Vendor Negotiation',
  'SAP MM',
  'B2B Sales',
  'CRM',
  'Lead Generation',
  'Account Management',
  'Negotiation',
  'HRIS',
  'Talent Sourcing',
  'Onboarding',
  'Payroll Compliance',
  'Employee Relations',
  'Python',
  'Tableau',
  'Data Modeling',
  'Statistics',
] as const;

export interface WeightedSkill {
  name: string;
  weight: number; // 1 (nice-to-have) to 5 (critical)
}

export interface Requisition {
  id: string;
  title: string;
  department: string;
  location: string;
  openings: number;
  priority: RequisitionPriority;
  requiredSkills: WeightedSkill[];
  minExperience: number;
  status: RequisitionStatus;
  hiringManager: string;
  createdDate: string; // ISO string
}

export interface StageHistoryEntry {
  stage: PipelineStage;
  enteredAt: string; // ISO string
  exitedAt?: string; // ISO string when candidate left this stage
  note?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string; // ISO string
  action: string;
  details: string;
  actor: string;
}

export interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  skills: string[];
  yearsOfExperience: number;
  source: CandidateSource;
  requisitionId: string;
  stage: PipelineStage;
  appliedDate: string; // ISO string
  stageHistory: StageHistoryEntry[];
  rejectionReason?: string;
  activityLog: ActivityLogEntry[];
}

export interface Interviewer {
  id: string;
  name: string;
  department: string;
  role: string;
}

export interface InterviewFeedback {
  rating: number; // 1 to 5
  recommendation: Recommendation;
  comments: string;
  submittedAt: string; // ISO string
}

export interface Interview {
  id: string;
  candidateId: string;
  requisitionId: string;
  interviewerId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (24h)
  mode: InterviewMode;
  status: InterviewStatus;
  feedback?: InterviewFeedback;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
