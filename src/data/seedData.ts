import {
  ActivityLogEntry,
  Candidate,
  CandidateSource,
  Interview,
  Interviewer,
  PipelineStage,
  Requisition,
  StageHistoryEntry,
} from '../types/ats';

export interface SeedDataset {
  requisitions: Requisition[];
  candidates: Candidate[];
  interviewers: Interviewer[];
  interviews: Interview[];
}

const DAY_MS = 1000 * 60 * 60 * 24;

function daysAgoIso(daysAgo: number, baseMs: number): string {
  return new Date(baseMs - daysAgo * DAY_MS).toISOString();
}

function dateOffsetYmd(dayOffset: number, baseDate: Date): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + dayOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates a complete, internally consistent synthetic dataset for Orane.
 * Timestamps are anchored relative to `now` so stage durations, bottleneck
 * calculations (Interview stage ~8-12 days), and "Interviews This Week" are
 * always accurate on first load and after "Reset demo data".
 */
export function createSeedDataset(now = new Date()): SeedDataset {
  const nowMs = now.getTime();

  const interviewers: Interviewer[] = [
    {
      id: 'INT-1',
      name: 'Rohan Kulkarni',
      department: 'Business Operations',
      role: 'Senior Business Manager',
    },
    {
      id: 'INT-2',
      name: 'Meera Deshmukh',
      department: 'Supply Chain & Logistics',
      role: 'Operations Lead',
    },
    {
      id: 'INT-3',
      name: 'Vikram Malhotra',
      department: 'Enterprise Sales',
      role: 'Regional Sales Director',
    },
    {
      id: 'INT-4',
      name: 'Ananya Chatterjee',
      department: 'People & Culture',
      role: 'HR Business Partner',
    },
    {
      id: 'INT-5',
      name: 'Siddharth Rao',
      department: 'Analytics & BI',
      role: 'Principal Data Lead',
    },
    {
      id: 'INT-6',
      name: 'Kavita Joshi',
      department: 'IT & Enterprise Systems',
      role: 'SAP Solution Architect',
    },
  ];

  const requisitions: Requisition[] = [
    {
      id: 'REQ-101',
      title: 'Business Analyst',
      department: 'Business Operations',
      location: 'Bengaluru',
      openings: 2,
      priority: 'High',
      minExperience: 3,
      status: 'Open',
      hiringManager: 'Rohan Kulkarni',
      createdDate: daysAgoIso(32, nowMs),
      requiredSkills: [
        { name: 'Requirements Gathering', weight: 5 },
        { name: 'SQL', weight: 4 },
        { name: 'BPMN', weight: 3 },
        { name: 'Stakeholder Management', weight: 4 },
        { name: 'Excel', weight: 3 },
      ],
    },
    {
      id: 'REQ-102',
      title: 'Supply Chain Executive',
      department: 'Supply Chain & Logistics',
      location: 'Pune',
      openings: 2,
      priority: 'High',
      minExperience: 2,
      status: 'Open',
      hiringManager: 'Meera Deshmukh',
      createdDate: daysAgoIso(29, nowMs),
      requiredSkills: [
        { name: 'Supply Chain Planning', weight: 5 },
        { name: 'SAP MM', weight: 4 },
        { name: 'Inventory Management', weight: 4 },
        { name: 'Logistics', weight: 3 },
        { name: 'Vendor Negotiation', weight: 3 },
      ],
    },
    {
      id: 'REQ-103',
      title: 'Sales Associate',
      department: 'Enterprise Sales',
      location: 'Mumbai',
      openings: 3,
      priority: 'Medium',
      minExperience: 1,
      status: 'Open',
      hiringManager: 'Vikram Malhotra',
      createdDate: daysAgoIso(26, nowMs),
      requiredSkills: [
        { name: 'B2B Sales', weight: 5 },
        { name: 'CRM', weight: 4 },
        { name: 'Lead Generation', weight: 4 },
        { name: 'Negotiation', weight: 3 },
        { name: 'Account Management', weight: 3 },
      ],
    },
    {
      id: 'REQ-104',
      title: 'HR Coordinator',
      department: 'People & Culture',
      location: 'Hyderabad',
      openings: 1,
      priority: 'Low',
      minExperience: 2,
      status: 'Open',
      hiringManager: 'Ananya Chatterjee',
      createdDate: daysAgoIso(24, nowMs),
      requiredSkills: [
        { name: 'HRIS', weight: 5 },
        { name: 'Talent Sourcing', weight: 4 },
        { name: 'Onboarding', weight: 4 },
        { name: 'Employee Relations', weight: 3 },
        { name: 'Payroll Compliance', weight: 3 },
      ],
    },
    {
      id: 'REQ-105',
      title: 'Data Analyst',
      department: 'Analytics & BI',
      location: 'Bengaluru',
      openings: 2,
      priority: 'High',
      minExperience: 2,
      status: 'Open',
      hiringManager: 'Siddharth Rao',
      createdDate: daysAgoIso(30, nowMs),
      requiredSkills: [
        { name: 'SQL', weight: 5 },
        { name: 'Power BI', weight: 4 },
        { name: 'Python', weight: 4 },
        { name: 'Data Modeling', weight: 3 },
        { name: 'Statistics', weight: 3 },
      ],
    },
  ];

  // Helper to construct realistic stageHistory + activityLog from day durations
  interface StageStepSpec {
    stage: PipelineStage;
    daysSpent: number;
    note?: string;
  }

  function buildHistoryAndLogs(
    fullName: string,
    reqTitle: string,
    steps: StageStepSpec[]
  ): {
    appliedDate: string;
    stage: PipelineStage;
    stageHistory: StageHistoryEntry[];
    activityLog: ActivityLogEntry[];
  } {
    const totalSpanDays = steps.reduce((acc, s) => acc + s.daysSpent, 0);
    let cursorDaysAgo = totalSpanDays;
    const appliedDate = daysAgoIso(cursorDaysAgo, nowMs);

    const stageHistory: StageHistoryEntry[] = [];
    const activityLog: ActivityLogEntry[] = [];

    steps.forEach((step, idx) => {
      const enteredAt = daysAgoIso(cursorDaysAgo, nowMs);
      const isLast = idx === steps.length - 1;
      const nextCursor = cursorDaysAgo - step.daysSpent;
      const exitedAt = isLast ? undefined : daysAgoIso(nextCursor, nowMs);

      stageHistory.push({
        stage: step.stage,
        enteredAt,
        exitedAt,
        note: step.note,
      });

      if (idx === 0) {
        activityLog.unshift({
          id: `act-${fullName.slice(0, 3).toLowerCase()}-${idx}`,
          timestamp: enteredAt,
          action: 'Application Received',
          details: `${fullName} applied for ${reqTitle}.`,
          actor: 'TalentTrail Portal',
        });
      } else {
        activityLog.unshift({
          id: `act-${fullName.slice(0, 3).toLowerCase()}-${idx}`,
          timestamp: enteredAt,
          action:
            step.stage === 'Rejected'
              ? 'Candidate Rejected'
              : `Moved to ${step.stage}`,
          details: step.note
            ? `Stage updated from ${steps[idx - 1].stage} to ${step.stage}. ${step.note}`
            : `Stage updated from ${steps[idx - 1].stage} to ${step.stage}.`,
          actor: 'Priya Nair (Lead Recruiter)',
        });
      }

      cursorDaysAgo = nextCursor;
    });

    return {
      appliedDate,
      stage: steps[steps.length - 1].stage,
      stageHistory,
      activityLog,
    };
  }

  const reqTitleMap = new Map(requisitions.map((r) => [r.id, r.title]));

  interface CandidateSpec {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    skills: string[];
    yearsOfExperience: number;
    source: CandidateSource;
    requisitionId: string;
    steps: StageStepSpec[];
    rejectionReason?: string;
  }

  // 25 synthetic candidates spread across all 6 stages; Interview deliberately averages ~9.5 days
  const specs: CandidateSpec[] = [
    // --- APPLIED (5) ---
    {
      id: 'CAN-001',
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@orane-demo.org',
      phone: '+91 98201 11401',
      skills: ['Requirements Gathering', 'SQL', 'BPMN', 'Excel'],
      yearsOfExperience: 3.5,
      source: 'LinkedIn',
      requisitionId: 'REQ-101',
      steps: [{ stage: 'Applied', daysSpent: 2 }],
    },
    {
      id: 'CAN-002',
      fullName: 'Neha Verma',
      email: 'neha.verma@orane-demo.org',
      phone: '+91 98201 11402',
      skills: ['Supply Chain Planning', 'Logistics', 'Excel', 'SAP ERP'],
      yearsOfExperience: 2.5,
      source: 'Job Portal',
      requisitionId: 'REQ-102',
      steps: [{ stage: 'Applied', daysSpent: 3 }],
    },
    {
      id: 'CAN-003',
      fullName: 'Lucas Bennett',
      email: 'lucas.bennett@orane-demo.org',
      phone: '+1 555 234 9103',
      skills: ['B2B Sales', 'CRM', 'Lead Generation'],
      yearsOfExperience: 1.5,
      source: 'Campus',
      requisitionId: 'REQ-103',
      steps: [{ stage: 'Applied', daysSpent: 1 }],
    },
    {
      id: 'CAN-004',
      fullName: 'Pooja Nair',
      email: 'pooja.nair@orane-demo.org',
      phone: '+91 98201 11404',
      skills: ['Talent Sourcing', 'Onboarding', 'Excel'],
      yearsOfExperience: 1.0,
      source: 'Job Portal',
      requisitionId: 'REQ-104',
      steps: [{ stage: 'Applied', daysSpent: 4 }],
    },
    {
      id: 'CAN-005',
      fullName: 'Devika Menon',
      email: 'devika.menon@orane-demo.org',
      phone: '+91 98201 11405',
      skills: ['SQL', 'Power BI', 'Python', 'Statistics', 'Excel'],
      yearsOfExperience: 3.0,
      source: 'Referral',
      requisitionId: 'REQ-105',
      steps: [{ stage: 'Applied', daysSpent: 2 }],
    },

    // --- SCREENED (4) ---
    {
      id: 'CAN-006',
      fullName: 'Karan Mehta',
      email: 'karan.mehta@orane-demo.org',
      phone: '+91 98201 11406',
      skills: ['Requirements Gathering', 'SQL', 'Stakeholder Management', 'BPMN', 'SAP ERP'],
      yearsOfExperience: 4.0,
      source: 'LinkedIn',
      requisitionId: 'REQ-101',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 3 },
      ],
    },
    {
      id: 'CAN-007',
      fullName: 'Sofia Rodriguez',
      email: 'sofia.rodriguez@orane-demo.org',
      phone: '+1 555 234 9107',
      skills: ['Supply Chain Planning', 'SAP MM', 'Inventory Management', 'Vendor Negotiation'],
      yearsOfExperience: 3.0,
      source: 'Agency',
      requisitionId: 'REQ-102',
      steps: [
        { stage: 'Applied', daysSpent: 2.5 },
        { stage: 'Screened', daysSpent: 2 },
      ],
    },
    {
      id: 'CAN-008',
      fullName: 'Arjun Kapoor',
      email: 'arjun.kapoor@orane-demo.org',
      phone: '+91 98201 11408',
      skills: ['B2B Sales', 'CRM', 'Negotiation', 'Account Management'],
      yearsOfExperience: 2.0,
      source: 'LinkedIn',
      requisitionId: 'REQ-103',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 3 },
      ],
    },
    {
      id: 'CAN-009',
      fullName: 'Hannah Kim',
      email: 'hannah.kim@orane-demo.org',
      phone: '+1 555 234 9109',
      skills: ['SQL', 'Tableau', 'Python', 'Data Modeling'],
      yearsOfExperience: 2.5,
      source: 'Campus',
      requisitionId: 'REQ-105',
      steps: [
        { stage: 'Applied', daysSpent: 3 },
        { stage: 'Screened', daysSpent: 2 },
      ],
    },

    // --- INTERVIEW (6) — Waiting 8 to 12 days in Interview stage ---
    {
      id: 'CAN-010',
      fullName: 'Ishaan Gupta',
      email: 'ishaan.gupta@orane-demo.org',
      phone: '+91 98201 11410',
      skills: ['Requirements Gathering', 'SQL', 'Stakeholder Management', 'Excel'],
      yearsOfExperience: 3.5,
      source: 'LinkedIn',
      requisitionId: 'REQ-101',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 10 },
      ],
    },
    {
      id: 'CAN-011',
      fullName: 'Priyanka Iyer',
      email: 'priyanka.iyer@orane-demo.org',
      phone: '+91 98201 11411',
      skills: ['Supply Chain Planning', 'SAP MM', 'Inventory Management', 'Logistics', 'Excel'],
      yearsOfExperience: 4.0,
      source: 'Referral',
      requisitionId: 'REQ-102',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 2 },
        { stage: 'Interview', daysSpent: 9 },
      ],
    },
    {
      id: 'CAN-012',
      fullName: 'Daniel Okafor',
      email: 'daniel.okafor@orane-demo.org',
      phone: '+1 555 234 9112',
      skills: ['B2B Sales', 'CRM', 'Lead Generation', 'Negotiation', 'Account Management'],
      yearsOfExperience: 3.0,
      source: 'Agency',
      requisitionId: 'REQ-103',
      steps: [
        { stage: 'Applied', daysSpent: 2.5 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 11 },
      ],
    },
    {
      id: 'CAN-013',
      fullName: 'Ritu Bansal',
      email: 'ritu.bansal@orane-demo.org',
      phone: '+91 98201 11413',
      skills: ['HRIS', 'Talent Sourcing', 'Onboarding', 'Employee Relations', 'Payroll Compliance'],
      yearsOfExperience: 3.0,
      source: 'LinkedIn',
      requisitionId: 'REQ-104',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 2.5 },
        { stage: 'Interview', daysSpent: 8 },
      ],
    },
    {
      id: 'CAN-014',
      fullName: 'Mateo Silva',
      email: 'mateo.silva@orane-demo.org',
      phone: '+1 555 234 9114',
      skills: ['SQL', 'Power BI', 'Python', 'Data Modeling', 'Statistics'],
      yearsOfExperience: 4.0,
      source: 'Job Portal',
      requisitionId: 'REQ-105',
      steps: [
        { stage: 'Applied', daysSpent: 3 },
        { stage: 'Screened', daysSpent: 2.5 },
        { stage: 'Interview', daysSpent: 12 },
      ],
    },
    {
      id: 'CAN-015',
      fullName: 'Tanvi Kulkarni',
      email: 'tanvi.kulkarni@orane-demo.org',
      phone: '+91 98201 11415',
      skills: ['SQL', 'BPMN', 'Requirements Gathering', 'Power BI'],
      yearsOfExperience: 2.0,
      source: 'Campus',
      requisitionId: 'REQ-101',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 9 },
      ],
    },

    // --- OFFER (3) ---
    {
      id: 'CAN-016',
      fullName: 'Vikrant Bose',
      email: 'vikrant.bose@orane-demo.org',
      phone: '+91 98201 11416',
      skills: ['Requirements Gathering', 'SQL', 'BPMN', 'Stakeholder Management', 'Excel'],
      yearsOfExperience: 5.0,
      source: 'Referral',
      requisitionId: 'REQ-101',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 2 },
        { stage: 'Interview', daysSpent: 9 },
        { stage: 'Offer', daysSpent: 2 },
      ],
    },
    {
      id: 'CAN-017',
      fullName: 'Claire Dubois',
      email: 'claire.dubois@orane-demo.org',
      phone: '+1 555 234 9117',
      skills: ['Supply Chain Planning', 'SAP MM', 'Inventory Management', 'Vendor Negotiation'],
      yearsOfExperience: 3.5,
      source: 'LinkedIn',
      requisitionId: 'REQ-102',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 10 },
        { stage: 'Offer', daysSpent: 1 },
      ],
    },
    {
      id: 'CAN-018',
      fullName: 'Nikhil Joshi',
      email: 'nikhil.joshi@orane-demo.org',
      phone: '+91 98201 11418',
      skills: ['SQL', 'Power BI', 'Python', 'Data Modeling', 'Tableau'],
      yearsOfExperience: 3.0,
      source: 'LinkedIn',
      requisitionId: 'REQ-105',
      steps: [
        { stage: 'Applied', daysSpent: 2.5 },
        { stage: 'Screened', daysSpent: 2 },
        { stage: 'Interview', daysSpent: 11 },
        { stage: 'Offer', daysSpent: 3 },
      ],
    },

    // --- JOINED (4) ---
    {
      id: 'CAN-019',
      fullName: 'Aditi Sengupta',
      email: 'aditi.sengupta@orane-demo.org',
      phone: '+91 98201 11419',
      skills: ['Requirements Gathering', 'SQL', 'Stakeholder Management', 'BPMN', 'Excel'],
      yearsOfExperience: 4.5,
      source: 'Referral',
      requisitionId: 'REQ-101',
      steps: [
        { stage: 'Applied', daysSpent: 1.5 },
        { stage: 'Screened', daysSpent: 2 },
        { stage: 'Interview', daysSpent: 8.5 },
        { stage: 'Offer', daysSpent: 2 },
        { stage: 'Joined', daysSpent: 4 },
      ],
    },
    {
      id: 'CAN-020',
      fullName: 'Rohan Sinha',
      email: 'rohan.sinha@orane-demo.org',
      phone: '+91 98201 11420',
      skills: ['B2B Sales', 'CRM', 'Lead Generation', 'Negotiation', 'Account Management'],
      yearsOfExperience: 2.5,
      source: 'Referral',
      requisitionId: 'REQ-103',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 2 },
        { stage: 'Interview', daysSpent: 8 },
        { stage: 'Offer', daysSpent: 2 },
        { stage: 'Joined', daysSpent: 5 },
      ],
    },
    {
      id: 'CAN-021',
      fullName: 'Maya Patel',
      email: 'maya.patel@orane-demo.org',
      phone: '+91 98201 11421',
      skills: ['HRIS', 'Talent Sourcing', 'Onboarding', 'Employee Relations'],
      yearsOfExperience: 3.0,
      source: 'LinkedIn',
      requisitionId: 'REQ-104',
      steps: [
        { stage: 'Applied', daysSpent: 2.5 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 10 },
        { stage: 'Offer', daysSpent: 3 },
        { stage: 'Joined', daysSpent: 3 },
      ],
    },
    {
      id: 'CAN-022',
      fullName: 'Ethan Brooks',
      email: 'ethan.brooks@orane-demo.org',
      phone: '+1 555 234 9122',
      skills: ['SQL', 'Power BI', 'Python', 'Statistics', 'Data Modeling'],
      yearsOfExperience: 3.5,
      source: 'Campus',
      requisitionId: 'REQ-105',
      steps: [
        { stage: 'Applied', daysSpent: 3 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 11 },
        { stage: 'Offer', daysSpent: 3 },
        { stage: 'Joined', daysSpent: 2 },
      ],
    },

    // --- REJECTED (3) ---
    {
      id: 'CAN-023',
      fullName: 'Samir Qureshi',
      email: 'samir.qureshi@orane-demo.org',
      phone: '+91 98201 11423',
      skills: ['Excel', 'CRM', 'Lead Generation'],
      yearsOfExperience: 0.5,
      source: 'Job Portal',
      requisitionId: 'REQ-101',
      rejectionReason: 'Insufficient experience',
      steps: [
        { stage: 'Applied', daysSpent: 3 },
        { stage: 'Screened', daysSpent: 3 },
        {
          stage: 'Rejected',
          daysSpent: 5,
          note: 'Reason: Insufficient experience',
        },
      ],
    },
    {
      id: 'CAN-024',
      fullName: 'Grace Alvarez',
      email: 'grace.alvarez@orane-demo.org',
      phone: '+1 555 234 9124',
      skills: ['Logistics', 'Excel', 'Vendor Negotiation'],
      yearsOfExperience: 1.5,
      source: 'Agency',
      requisitionId: 'REQ-102',
      rejectionReason: 'Failed technical interview',
      steps: [
        { stage: 'Applied', daysSpent: 2 },
        { stage: 'Screened', daysSpent: 2.5 },
        { stage: 'Interview', daysSpent: 9 },
        {
          stage: 'Rejected',
          daysSpent: 4,
          note: 'Reason: Failed technical interview',
        },
      ],
    },
    {
      id: 'CAN-025',
      fullName: 'Kunal Deshpande',
      email: 'kunal.deshpande@orane-demo.org',
      phone: '+91 98201 11425',
      skills: ['Excel', 'B2B Sales', 'Negotiation'],
      yearsOfExperience: 1.0,
      source: 'Job Portal',
      requisitionId: 'REQ-103',
      rejectionReason: 'Skill mismatch',
      steps: [
        { stage: 'Applied', daysSpent: 3 },
        { stage: 'Screened', daysSpent: 3 },
        { stage: 'Interview', daysSpent: 8.5 },
        {
          stage: 'Rejected',
          daysSpent: 3,
          note: 'Reason: Skill mismatch',
        },
      ],
    },
  ];

  const candidates: Candidate[] = specs.map((spec) => {
    const reqTitle = reqTitleMap.get(spec.requisitionId) || spec.requisitionId;
    const built = buildHistoryAndLogs(spec.fullName, reqTitle, spec.steps);
    return {
      id: spec.id,
      fullName: spec.fullName,
      email: spec.email,
      phone: spec.phone,
      skills: spec.skills,
      yearsOfExperience: spec.yearsOfExperience,
      source: spec.source,
      requisitionId: spec.requisitionId,
      stage: built.stage,
      appliedDate: built.appliedDate,
      stageHistory: built.stageHistory,
      rejectionReason: spec.rejectionReason,
      activityLog: built.activityLog,
    };
  });

  // Ensure interviews include bookings in the CURRENT WEEK (Scheduled)
  // AND completed interviews with ratings >= 3 for Offer/Joined candidates.
  const interviews: Interview[] = [
    // Current week scheduled interviews (for candidates in Interview stage)
    {
      id: 'IV-201',
      candidateId: 'CAN-010',
      requisitionId: 'REQ-101',
      interviewerId: 'INT-1',
      date: dateOffsetYmd(0, now),
      time: '10:30',
      mode: 'Online',
      status: 'Scheduled',
    },
    {
      id: 'IV-202',
      candidateId: 'CAN-011',
      requisitionId: 'REQ-102',
      interviewerId: 'INT-2',
      date: dateOffsetYmd(0, now),
      time: '14:00',
      mode: 'On-site',
      status: 'Scheduled',
    },
    {
      id: 'IV-203',
      candidateId: 'CAN-012',
      requisitionId: 'REQ-103',
      interviewerId: 'INT-3',
      date: dateOffsetYmd(1, now),
      time: '11:00',
      mode: 'Online',
      status: 'Scheduled',
    },
    {
      id: 'IV-204',
      candidateId: 'CAN-013',
      requisitionId: 'REQ-104',
      interviewerId: 'INT-4',
      date: dateOffsetYmd(1, now),
      time: '15:30',
      mode: 'On-site',
      status: 'Scheduled',
    },
    // Completed round-1 interviews for Interview-stage candidates (one with rating >= 3 ready to test Offer move, one < 3)
    {
      id: 'IV-205',
      candidateId: 'CAN-014',
      requisitionId: 'REQ-105',
      interviewerId: 'INT-5',
      date: dateOffsetYmd(-3, now),
      time: '11:00',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 4,
        recommendation: 'Hire',
        comments: 'Strong SQL optimization and clear BI storytelling in case study.',
        submittedAt: daysAgoIso(3, nowMs),
      },
    },
    {
      id: 'IV-206',
      candidateId: 'CAN-015',
      requisitionId: 'REQ-101',
      interviewerId: 'INT-6',
      date: dateOffsetYmd(-2, now),
      time: '16:00',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 2,
        recommendation: 'Hold',
        comments: 'Good SQL basics, needs deeper BPMN and stakeholder workshop examples.',
        submittedAt: daysAgoIso(2, nowMs),
      },
    },
    // Completed interviews for Offer candidates (rating >= 4)
    {
      id: 'IV-207',
      candidateId: 'CAN-016',
      requisitionId: 'REQ-101',
      interviewerId: 'INT-1',
      date: dateOffsetYmd(-5, now),
      time: '10:00',
      mode: 'On-site',
      status: 'Completed',
      feedback: {
        rating: 5,
        recommendation: 'Hire',
        comments: 'Exceptional requirements breakdown and SAP ERP process knowledge.',
        submittedAt: daysAgoIso(5, nowMs),
      },
    },
    {
      id: 'IV-208',
      candidateId: 'CAN-017',
      requisitionId: 'REQ-102',
      interviewerId: 'INT-2',
      date: dateOffsetYmd(-4, now),
      time: '14:30',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 4,
        recommendation: 'Hire',
        comments: 'Solid SAP MM workflow knowledge and vendor SLA negotiation examples.',
        submittedAt: daysAgoIso(4, nowMs),
      },
    },
    {
      id: 'IV-209',
      candidateId: 'CAN-018',
      requisitionId: 'REQ-105',
      interviewerId: 'INT-5',
      date: dateOffsetYmd(-6, now),
      time: '11:30',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 4,
        recommendation: 'Hire',
        comments: 'Clean Python data wrangling exercise and confident Power BI modeling.',
        submittedAt: daysAgoIso(6, nowMs),
      },
    },
    // Completed interviews for Joined candidates
    {
      id: 'IV-210',
      candidateId: 'CAN-019',
      requisitionId: 'REQ-101',
      interviewerId: 'INT-1',
      date: dateOffsetYmd(-10, now),
      time: '10:00',
      mode: 'On-site',
      status: 'Completed',
      feedback: {
        rating: 5,
        recommendation: 'Hire',
        comments: 'Top-tier BA candidate; aligned immediately with Orane operations team.',
        submittedAt: daysAgoIso(10, nowMs),
      },
    },
    {
      id: 'IV-211',
      candidateId: 'CAN-020',
      requisitionId: 'REQ-103',
      interviewerId: 'INT-3',
      date: dateOffsetYmd(-11, now),
      time: '15:00',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 4,
        recommendation: 'Hire',
        comments: 'Persuasive enterprise pitch and disciplined CRM pipeline tracking.',
        submittedAt: daysAgoIso(11, nowMs),
      },
    },
    {
      id: 'IV-212',
      candidateId: 'CAN-021',
      requisitionId: 'REQ-104',
      interviewerId: 'INT-4',
      date: dateOffsetYmd(-9, now),
      time: '11:00',
      mode: 'On-site',
      status: 'Completed',
      feedback: {
        rating: 4,
        recommendation: 'Hire',
        comments: 'Structured onboarding experience and strong employee relations judgment.',
        submittedAt: daysAgoIso(9, nowMs),
      },
    },
    {
      id: 'IV-213',
      candidateId: 'CAN-022',
      requisitionId: 'REQ-105',
      interviewerId: 'INT-5',
      date: dateOffsetYmd(-8, now),
      time: '14:00',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 5,
        recommendation: 'Hire',
        comments: 'Excellent statistical intuition and clean SQL window-function solutions.',
        submittedAt: daysAgoIso(8, nowMs),
      },
    },
    // Completed interviews for post-interview Rejected candidates
    {
      id: 'IV-214',
      candidateId: 'CAN-024',
      requisitionId: 'REQ-102',
      interviewerId: 'INT-6',
      date: dateOffsetYmd(-7, now),
      time: '13:00',
      mode: 'Online',
      status: 'Completed',
      feedback: {
        rating: 2,
        recommendation: 'No Hire',
        comments: 'Unable to explain inventory reorder point calculations or SAP MM basics.',
        submittedAt: daysAgoIso(7, nowMs),
      },
    },
    {
      id: 'IV-215',
      candidateId: 'CAN-025',
      requisitionId: 'REQ-103',
      interviewerId: 'INT-3',
      date: dateOffsetYmd(-6, now),
      time: '16:30',
      mode: 'On-site',
      status: 'Completed',
      feedback: {
        rating: 2,
        recommendation: 'No Hire',
        comments: 'Lacks B2B SaaS CRM workflow familiarity required for enterprise accounts.',
        submittedAt: daysAgoIso(6, nowMs),
      },
    },
  ];

  // Add interview log entries to candidates who have interviews so Activity Log is complete
  for (const iv of interviews) {
    const candidate = candidates.find((c) => c.id === iv.candidateId);
    const interviewer = interviewers.find((i) => i.id === iv.interviewerId);
    if (!candidate) continue;

    candidate.activityLog.unshift({
      id: `act-${iv.id}-sched`,
      timestamp: `${iv.date}T${iv.time}:00.000Z`,
      action: 'Interview Scheduled',
      details: `${iv.mode} interview with ${interviewer?.name || 'Interviewer'} on ${iv.date} at ${iv.time}.`,
      actor: 'Priya Nair (Lead Recruiter)',
    });

    if (iv.status === 'Completed' && iv.feedback) {
      candidate.activityLog.unshift({
        id: `act-${iv.id}-fb`,
        timestamp: iv.feedback.submittedAt,
        action: 'Interview Feedback Recorded',
        details: `Rated ${iv.feedback.rating}/5 (${iv.feedback.recommendation}) by ${interviewer?.name || 'Interviewer'}.`,
        actor: interviewer?.name || 'Interviewer',
      });
    }

    // Keep newest first
    candidate.activityLog.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  return {
    requisitions,
    candidates,
    interviewers,
    interviews,
  };
}
