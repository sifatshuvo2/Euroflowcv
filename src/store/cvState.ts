import {
  CVSnapshot,
  CVState,
  CoverLetterData,
  OCRExtractedData,
  ROLE_PRESETS,
  RolePresetId,
  SectionKey,
  SocialAutoPlacePayload,
  TemplateId,
} from '../types/cv';

export const STORAGE_KEY = 'euroflow_cv_state_v1';
export const SNAPSHOTS_KEY = 'euroflow_cv_snapshots_v1';

export const SAMPLE_PORTRAIT_URL = '/src/assets/images/sample_cv_portrait_1795981272652.jpg';

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  'summary',
  'experience',
  'education',
  'languages',
  'skills',
  'projects',
  'certifications',
  'awards',
  'publications',
  'volunteering',
  'references',
];

export const DEFAULT_SECTION_VISIBILITY: Record<SectionKey, boolean> = {
  summary: true,
  experience: true,
  education: true,
  languages: true,
  skills: true,
  projects: true,
  certifications: true,
  awards: true,
  publications: true,
  volunteering: true,
  references: true,
};

const VALID_TEMPLATES: TemplateId[] = [
  'classic-clear',
  'atlantic-blue',
  'mercury-flow',
  'true-blue',
  'classic-sidebar',
  'modern-header',
  'minimal-corporate',
  'corporate-two-tone',
  'it-skill-matrix',
  'academic-technical',
  'academic-research',
  'skilled-hospitality',
  'swiss-grid',
  'nordic-minimal',
  'executive-slate',
  'creative-horizon',
  'mono-compact',
  'metro-right-bar',
  'editorial-serif',
  'europass-executive',
];

export function createSampleCoverLetter(): CoverLetterData {
  return {
    recipientName: 'Dr. Helena Richter',
    recipientTitle: 'Head of Industrial Systems Engineering',
    companyName: 'AlpenGrid Mobility Technologies GmbH',
    companyAddress: 'Arnulfstrasse 62, 80335 Munich, Germany',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    subject: 'Application for Senior Systems & Product Engineer (Ref. EU-2026-SYS)',
    salutation: 'Dear Dr. Richter,',
    opening:
      'I am writing to express my strong interest in the **Senior Systems & Product Engineer** position at AlpenGrid Mobility Technologies. With over seven years of experience architecting high-reliability industrial telemetry and embedded cloud platforms across Germany and Switzerland, I am eager to contribute to your next-generation European transit diagnostics program.',
    body: [
      'In my current role as **Lead Product Systems Engineer at Siemens Mobility GmbH**, I architected a real-time fleet diagnostics platform now serving over **1,400 rolling stock units** across DACH and Benelux corridors. By redesigning our edge buffering pipeline and normalizing telemetry schemas, my team reduced end-to-end ingestion latency by **42%** while meeting strict *EN 50159* and *IEC 62443* safety standards.',
      '- Delivered commissioning workflows at **ABB Corporate Research** that cut field setup times from 4.5 hours to 55 minutes.',
      '- Combine hands-on full-stack and embedded expertise (**TypeScript, Python, C++, PostgreSQL**) with *M.Sc.* training from ETH Zurich.',
      '- Communicate fluently across multilingual European engineering teams (**English C2, German C1/C2, Swedish native**).',
    ].join('\n\n'),
    closing:
      'I would welcome the opportunity to discuss how my systems engineering leadership and EU regulatory experience can support AlpenGrid Mobility’s upcoming product roadmap. Thank you for your time and consideration.',
    signOff: 'Kind regards,',
  };
}

export function createEmptyCoverLetter(): CoverLetterData {
  return {
    recipientName: '',
    recipientTitle: '',
    companyName: '',
    companyAddress: '',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    subject: '',
    salutation: 'Dear Hiring Committee,',
    opening: '',
    body: '',
    closing: '',
    signOff: 'Kind regards,',
  };
}

export function generateCoverLetterFromCV(state: CVState): CoverLetterData {
  const role = state.personal.jobTitle.trim() || 'the advertised position';
  const latestExp = state.experience[0];
  const latestEdu = state.education[0];
  const topSkills = state.skills.slice(0, 4).map((s) => s.name);
  const company = state.coverLetter.companyName.trim() || 'your organization';
  const recipient = state.coverLetter.recipientName.trim();

  const opening = `I am writing to apply for the **${role}** role at **${company}**.${
    latestExp?.jobTitle && latestExp?.employer
      ? ` Building on my experience as **${latestExp.jobTitle}** at *${latestExp.employer}*, I bring a structured, results-oriented approach well suited to European operational and quality standards.`
      : ' I bring a strong blend of practical execution, multilingual readiness, and domain focus.'
  }`;

  const bodyParts: string[] = [];
  if (state.summary.trim()) {
    bodyParts.push(state.summary.trim());
  }
  if (latestExp?.highlights.trim()) {
    const firstTwo = latestExp.highlights
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 2)
      .map((l) => (l.startsWith('-') ? l : `- ${l}`));
    if (firstTwo.length > 0) {
      bodyParts.push(`Key achievements relevant to ${company}:\n${firstTwo.join('\n')}`);
    }
  }
  if (topSkills.length > 0 || latestEdu?.degree) {
    bodyParts.push(
      `${
        topSkills.length > 0 ? `My core competencies include **${topSkills.join(', ')}**. ` : ''
      }${
        latestEdu?.degree
          ? `Academically, my *${latestEdu.degree}*${
              latestEdu.institution ? ` (${latestEdu.institution})` : ''
            } underpins my analytical rigor and readiness to deliver from day one.`
          : ''
      }`.trim()
    );
  }

  return {
    ...state.coverLetter,
    date:
      state.coverLetter.date ||
      new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    subject: state.coverLetter.subject || `Application for ${role}`,
    salutation: recipient ? `Dear ${recipient},` : 'Dear Hiring Committee,',
    opening,
    body: bodyParts.join('\n\n'),
    closing: `I would be delighted to discuss how my background aligns with ${company}’s priorities in an interview. Thank you very much for your time and consideration.`,
    signOff: state.coverLetter.signOff || 'Kind regards,',
  };
}

export function createSampleState(): CVState {
  return {
    schemaVersion: 3,
    updatedAt: new Date().toISOString(),
    personal: {
      fullName: 'Clara Lindholm',
      jobTitle: 'Senior Systems & Product Engineer',
      photoDataUrl: SAMPLE_PORTRAIT_URL,
      photoShape: 'rounded',
      photoFocus: 'top',
      email: 'clara.lindholm@nordicmail.eu',
      phone: '+49 89 4120 8834',
      address: 'Leopoldstrasse 114',
      city: 'Munich',
      country: 'Germany',
      dateOfBirth: '1993-04-18',
      nationality: 'Swedish / German',
      gender: 'Female',
      showGenderOnCV: false,
      documentType: 'Passport',
      documentNumber: '',
      showDocumentNumberOnCV: false,
      availability: 'Immediate / 1 month notice · EU Mobility Ready',
      linkedin: 'linkedin.com/in/clara-lindholm-eng',
      github: 'github.com/claralindholm',
      website: 'claralindholm.eu',
      behance: '',
      twitter: '',
      drivingLicences: ['B', 'BE'],
    },
    summary:
      '**Senior Systems & Product Engineer** with 7+ years of experience delivering industrial telemetry platforms and embedded cloud software across Germany and Switzerland. Proven track record bridging cross-functional R&D teams, EU compliance frameworks (*IEC 62443*), and measurable latency reductions in high-reliability mobility infrastructure.',
    experience: [
      {
        id: 'exp-1',
        jobTitle: 'Lead Product Systems Engineer',
        employer: 'Siemens Mobility GmbH',
        city: 'Munich',
        country: 'Germany',
        startDate: '03/2022',
        endDate: '',
        isPresent: true,
        highlights: [
          '- Architected real-time rail fleet diagnostics platform serving **1,400+ rolling stock units** across DACH and Benelux corridors.',
          '- Reduced telemetry ingestion latency by **42%** through edge buffering and schema normalization.',
          '- Led a 6-engineer squad through *EN 50159* safety documentation and ISO/IEC 27001 readiness audits.',
        ].join('\n'),
      },
      {
        id: 'exp-2',
        jobTitle: 'Embedded & Cloud Software Engineer',
        employer: 'ABB Corporate Research Center',
        city: 'Baden-Dattwil',
        country: 'Switzerland',
        startDate: '09/2019',
        endDate: '02/2022',
        isPresent: false,
        highlights: [
          '- Developed modular TypeScript and Python commissioning tools for grid-edge energy storage controllers.',
          '- Collaborated with academic partners at *ETH Zurich* on predictive thermal fault-detection algorithms.',
          '- Cut field commissioning setup time from **4.5 hours to 55 minutes** via guided validation workflows.',
        ].join('\n'),
      },
      {
        id: 'exp-3',
        jobTitle: 'Junior Automation Engineer',
        employer: 'Scania CV AB',
        city: 'Sodertalje',
        country: 'Sweden',
        startDate: '07/2018',
        endDate: '08/2019',
        isPresent: false,
        highlights: [
          '- Responsible for maintaining automated HIL verification test suites for battery management firmware.',
          '- Standardized CAN-bus diagnostic reporting across powertrain validation labs.',
        ].join('\n'),
      },
    ],
    education: [
      {
        id: 'edu-1',
        degree: 'M.Sc. in Electrical Engineering & Information Technology',
        institution: 'ETH Zurich',
        location: 'Zurich, Switzerland',
        startDate: '09/2016',
        endDate: '06/2018',
        isOngoing: false,
        eqfLevel: 'EQF Level 7 (Master / Second Cycle)',
        grade: '5.55 / 6.00 (With Distinction)',
        highlights: [
          '- Specialization: Embedded Control Systems & Distributed Data Processing.',
          '- Master Thesis: *Low-Overhead Anomaly Detection in Industrial Sensor Networks*.',
        ].join('\n'),
      },
      {
        id: 'edu-2',
        degree: 'B.Sc. in Engineering Physics',
        institution: 'KTH Royal Institute of Technology',
        location: 'Stockholm, Sweden',
        startDate: '08/2013',
        endDate: '06/2016',
        isOngoing: false,
        eqfLevel: 'EQF Level 6 (Bachelor / First Cycle)',
        grade: 'Top 10% of Cohort',
        highlights: [
          '- Erasmus+ Exchange Semester at Technical University of Munich (TUM), Winter 2015.',
        ].join('\n'),
      },
    ],
    languages: {
      motherTongues: 'Swedish',
      foreignLanguages: [
        {
          id: 'lang-1',
          name: 'English',
          listening: 'C2',
          reading: 'C2',
          spokenInteraction: 'C2',
          spokenProduction: 'C2',
          writing: 'C2',
        },
        {
          id: 'lang-2',
          name: 'German',
          listening: 'C2',
          reading: 'C2',
          spokenInteraction: 'C1',
          spokenProduction: 'C1',
          writing: 'C1',
        },
        {
          id: 'lang-3',
          name: 'French',
          listening: 'B2',
          reading: 'B2',
          spokenInteraction: 'B1',
          spokenProduction: 'B1',
          writing: 'B1',
        },
      ],
    },
    skills: [
      {
        id: 'sk-1',
        name: 'Industrial Telemetry & Data Governance',
        category: 'digital',
        digCompArea: 'Information & Data Literacy',
        level: 5,
      },
      {
        id: 'sk-2',
        name: 'GitLab CI/CD, Jira & Cross-Border Agile Docs',
        category: 'digital',
        digCompArea: 'Communication & Collaboration',
        level: 5,
      },
      {
        id: 'sk-3',
        name: 'IEC 62443 Security & GDPR Data Controls',
        category: 'digital',
        digCompArea: 'Safety & Privacy',
        level: 4,
      },
      {
        id: 'sk-4',
        name: 'Automated Diagnostics & Root-Cause Tooling',
        category: 'digital',
        digCompArea: 'Problem Solving',
        level: 5,
      },
      {
        id: 'sk-5',
        name: 'TypeScript / React / Node.js',
        category: 'technical',
        level: 5,
      },
      {
        id: 'sk-6',
        name: 'Python, C++ & Embedded Linux',
        category: 'technical',
        level: 4,
      },
      {
        id: 'sk-7',
        name: 'PostgreSQL / TimescaleDB / MQTT',
        category: 'technical',
        level: 4,
      },
      {
        id: 'sk-8',
        name: 'Docker, Kubernetes & Terraform',
        category: 'technical',
        level: 4,
      },
      {
        id: 'sk-9',
        name: 'Technical Architecture Leadership',
        category: 'soft',
        level: 5,
      },
      {
        id: 'sk-10',
        name: 'Stakeholder & Regulatory Alignment',
        category: 'soft',
        level: 5,
      },
      {
        id: 'sk-11',
        name: 'Mentoring & Design Reviews',
        category: 'soft',
        level: 4,
      },
    ],
    projects: [
      {
        id: 'proj-1',
        name: 'OpenRailEdge — Open-Source Telemetry Inspector',
        role: 'Creator & Lead Maintainer',
        period: '2023 – Present',
        link: 'github.com/claralindholm/openrailedge',
        description:
          'Lightweight browser-based CAN/MQTT stream decoder adopted by **12 European university mobility teams** for hardware-in-the-loop diagnostics.',
      },
      {
        id: 'proj-2',
        name: 'EU Horizon SmartGrid Interoperability Benchmark',
        role: 'Industry Technical Contributor',
        period: '2021',
        link: 'cordis.europa.eu/project/smartgrid-bench',
        description:
          'Co-authored reference data contract and edge latency benchmarks across 4 European utility testbeds.',
      },
    ],
    certifications: [
      {
        id: 'cert-1',
        name: 'ISA/IEC 62443 Cybersecurity Fundamentals Specialist',
        issuer: 'ISA (International Society of Automation)',
        date: '11/2023',
        credentialId: 'ISA-62443-88412',
      },
      {
        id: 'cert-2',
        name: 'AWS Certified Solutions Architect — Associate',
        issuer: 'Amazon Web Services',
        date: '05/2022',
        credentialId: 'AWS-SAA-C03-2941',
      },
    ],
    awards: [
      {
        id: 'awd-1',
        title: 'Siemens Mobility Innovation Award — Edge Diagnostics',
        issuer: 'Siemens Mobility DACH',
        date: '2023',
        description: 'Recognized among 180 R&D submissions for reducing unplanned train downtime.',
      },
    ],
    publications: [
      {
        id: 'pub-1',
        title: 'Deterministic Edge Buffering for High-Speed Rail Telemetry Networks',
        venue: 'IEEE European Symposium on Industrial Systems (ESIS)',
        date: '2023',
        link: 'doi.org/10.1109/esis.2023.0142',
        summary: 'Co-authored empirical latency study across 1,400 mobile telemetry gateways.',
      },
    ],
    volunteering: [
      {
        id: 'vol-1',
        role: 'STEM Career Mentor',
        organization: 'Women in Engineering Munich Chapter',
        period: '2022 – Present',
        description: 'Mentor 12+ graduate engineers annually on European technical interviews and system architecture.',
      },
    ],
    references: [
      {
        id: 'ref-1',
        name: 'Dr. Markus Weber',
        roleAndOrg: 'VP of Rail Diagnostics, Siemens Mobility GmbH',
        contact: 'm.weber@siemens-mobility.example · +49 89 4120 0019',
      },
    ],
    coverLetter: createSampleCoverLetter(),
    settings: {
      template: 'atlantic-blue',
      showEuropassBadge: true,
      fontFamily: 'dm-sans',
      fontSize: 'normal',
      accentColor: '#1E3A5F',
      colorZones: {
        primary: '#1E3A5F',
        headerBg: '#1E3A5F',
        headings: '#1E3A5F',
        badges: '#0F5C6E',
      },
      skillDisplay: 'structured',
      smartLayout: true,
      sectionOrder: [...DEFAULT_SECTION_ORDER],
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY },
      referencesAvailableOnRequest: false,
      pageBreakBeforeIds: [],
    },
  };
}

export function createEmptyState(): CVState {
  return {
    schemaVersion: 3,
    updatedAt: new Date().toISOString(),
    personal: {
      fullName: '',
      jobTitle: '',
      photoDataUrl: '',
      photoShape: 'rounded',
      photoFocus: 'top',
      email: '',
      phone: '',
      address: '',
      city: '',
      country: '',
      dateOfBirth: '',
      nationality: '',
      gender: '',
      showGenderOnCV: false,
      documentType: 'Passport',
      documentNumber: '',
      showDocumentNumberOnCV: false,
      availability: '',
      linkedin: '',
      github: '',
      website: '',
      behance: '',
      twitter: '',
      drivingLicences: [],
    },
    summary: '',
    experience: [],
    education: [],
    languages: {
      motherTongues: '',
      foreignLanguages: [],
    },
    skills: [],
    projects: [],
    certifications: [],
    awards: [],
    publications: [],
    volunteering: [],
    references: [],
    coverLetter: createEmptyCoverLetter(),
    settings: {
      template: 'classic-sidebar',
      showEuropassBadge: true,
      fontFamily: 'dm-sans',
      fontSize: 'normal',
      accentColor: '#1E3A5F',
      colorZones: {
        primary: '#1E3A5F',
        headerBg: '#1E3A5F',
        headings: '#1E3A5F',
        badges: '#0F5C6E',
      },
      skillDisplay: 'structured',
      smartLayout: true,
      sectionOrder: [...DEFAULT_SECTION_ORDER],
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY },
      referencesAvailableOnRequest: true,
      pageBreakBeforeIds: [],
    },
  };
}

/**
 * Safely merges partial or older persisted state into a valid CVState object.
 */
export function normalizeCVState(raw: unknown): CVState {
  const empty = createEmptyState();
  if (!raw || typeof raw !== 'object') return createSampleState();
  const data = raw as Partial<CVState>;

  const mergedOrder = Array.isArray(data.settings?.sectionOrder)
    ? (data.settings!.sectionOrder.filter((k): k is SectionKey =>
        DEFAULT_SECTION_ORDER.includes(k as SectionKey)
      ) as SectionKey[])
    : [...DEFAULT_SECTION_ORDER];

  for (const key of DEFAULT_SECTION_ORDER) {
    if (!mergedOrder.includes(key)) mergedOrder.push(key);
  }

  const rawTemplate = data.settings?.template;
  const safeTemplate: TemplateId =
    rawTemplate && VALID_TEMPLATES.includes(rawTemplate)
      ? rawTemplate
      : 'classic-sidebar';

  return {
    schemaVersion: 3,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
    personal: {
      ...empty.personal,
      ...(data.personal ?? {}),
      drivingLicences: Array.isArray(data.personal?.drivingLicences)
        ? data.personal!.drivingLicences
        : [],
    },
    summary: typeof data.summary === 'string' ? data.summary : '',
    experience: Array.isArray(data.experience) ? data.experience : [],
    education: Array.isArray(data.education) ? data.education : [],
    languages: {
      motherTongues:
        typeof data.languages?.motherTongues === 'string'
          ? data.languages.motherTongues
          : '',
      foreignLanguages: Array.isArray(data.languages?.foreignLanguages)
        ? data.languages!.foreignLanguages
        : [],
    },
    skills: Array.isArray(data.skills) ? data.skills : [],
    projects: Array.isArray(data.projects) ? data.projects : [],
    certifications: Array.isArray(data.certifications) ? data.certifications : [],
    awards: Array.isArray(data.awards) ? data.awards : [],
    publications: Array.isArray(data.publications) ? data.publications : [],
    volunteering: Array.isArray(data.volunteering) ? data.volunteering : [],
    references: Array.isArray(data.references) ? data.references : [],
    coverLetter: {
      ...createSampleCoverLetter(),
      ...(data.coverLetter ?? {}),
    },
    settings: {
      ...empty.settings,
      ...(data.settings ?? {}),
      template: safeTemplate,
      fontFamily: data.settings?.fontFamily ?? 'dm-sans',
      colorZones: {
        primary: data.settings?.colorZones?.primary ?? data.settings?.accentColor ?? '#1E3A5F',
        headerBg: data.settings?.colorZones?.headerBg ?? data.settings?.accentColor ?? '#1E3A5F',
        headings: data.settings?.colorZones?.headings ?? data.settings?.accentColor ?? '#1E3A5F',
        badges: data.settings?.colorZones?.badges ?? '#0F5C6E',
      },
      smartLayout:
        typeof data.settings?.smartLayout === 'boolean'
          ? data.settings.smartLayout
          : true,
      sectionOrder: mergedOrder,
      sectionVisibility: {
        ...DEFAULT_SECTION_VISIBILITY,
        ...(data.settings?.sectionVisibility ?? {}),
      },
      pageBreakBeforeIds: Array.isArray(data.settings?.pageBreakBeforeIds)
        ? data.settings!.pageBreakBeforeIds.filter((id): id is string => typeof id === 'string')
        : [],
    },
  };
}

/**
 * #10 Applies a Role / Job-Target Preset without erasing the user's entered CV entries.
 */
export function applyRolePreset(state: CVState, presetId: RolePresetId): CVState {
  const preset = ROLE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;
  return {
    ...state,
    personal: {
      ...state.personal,
      jobTitle: state.personal.jobTitle.trim() ? state.personal.jobTitle : preset.hintJobTitle,
    },
    settings: {
      ...state.settings,
      template: preset.template,
      showEuropassBadge: preset.showEuropassBadge,
      accentColor: preset.accentColor,
      colorZones: {
        primary: preset.accentColor,
        headerBg: preset.accentColor,
        headings: preset.accentColor,
        badges: '#0F5C6E',
      },
      sectionOrder: [...preset.sectionOrder],
    },
  };
}

/**
 * Centralized OCR Auto-Fill helper (`applyOCRData`).
 * Applies only user-verified fields from NID/Passport scanning onto CVState.
 */
export function applyOCRData(state: CVState, extracted: OCRExtractedData): CVState {
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    personal: {
      ...state.personal,
      ...(extracted.fullName !== undefined ? { fullName: extracted.fullName } : {}),
      ...(extracted.dateOfBirth !== undefined ? { dateOfBirth: extracted.dateOfBirth } : {}),
      ...(extracted.nationality !== undefined ? { nationality: extracted.nationality } : {}),
      ...(extracted.gender !== undefined ? { gender: extracted.gender } : {}),
      ...(extracted.showGenderOnCV !== undefined
        ? { showGenderOnCV: extracted.showGenderOnCV }
        : {}),
      ...(extracted.address !== undefined ? { address: extracted.address } : {}),
      ...(extracted.city !== undefined ? { city: extracted.city } : {}),
      ...(extracted.country !== undefined ? { country: extracted.country } : {}),
      ...(extracted.documentType !== undefined ? { documentType: extracted.documentType } : {}),
      ...(extracted.documentNumber !== undefined
        ? { documentNumber: extracted.documentNumber }
        : {}),
      ...(extracted.showDocumentNumberOnCV !== undefined
        ? { showDocumentNumberOnCV: extracted.showDocumentNumberOnCV }
        : {}),
    },
  };
}

/**
 * Centralized LinkedIn & Social Profile Auto-Place helper (`applySocialAutoPlace`).
 * Supports safe 'merge' (fills empty fields and appends deduplicated entries) or explicit 'replace'.
 */
export function applySocialAutoPlace(
  state: CVState,
  payload: SocialAutoPlacePayload,
  strategy: 'merge' | 'replace' = 'merge'
): CVState {
  const nextPersonal = { ...state.personal };
  if (payload.personal) {
    (
      Object.entries(payload.personal) as Array<
        [keyof NonNullable<SocialAutoPlacePayload['personal']>, string | undefined]
      >
    ).forEach(([field, val]) => {
      if (!val || !val.trim()) return;
      const existing = nextPersonal[field];
      if (strategy === 'replace' || !existing || !existing.trim()) {
        nextPersonal[field] = val.trim();
      }
    });
  }

  let nextSummary = state.summary;
  if (payload.summary && payload.summary.trim()) {
    if (strategy === 'replace' || !state.summary.trim()) {
      nextSummary = payload.summary.trim();
    } else {
      nextSummary = `${state.summary.trim()}\n\n${payload.summary.trim()}`;
    }
  }

  let nextExperience = state.experience;
  if (payload.experience && payload.experience.length > 0) {
    const incoming = payload.experience.map((item) => ({
      ...item,
      id: createId('exp'),
    }));
    nextExperience =
      strategy === 'replace' ? incoming : [...incoming, ...state.experience];
  }

  let nextEducation = state.education;
  if (payload.education && payload.education.length > 0) {
    const incoming = payload.education.map((item) => ({
      ...item,
      id: createId('edu'),
    }));
    nextEducation =
      strategy === 'replace' ? incoming : [...incoming, ...state.education];
  }

  let nextSkills = state.skills;
  if (payload.skills && payload.skills.length > 0) {
    const existingNames = new Set(
      state.skills.map((s) => s.name.trim().toLowerCase())
    );
    const incoming = payload.skills
      .filter((s) => strategy === 'replace' || !existingNames.has(s.name.trim().toLowerCase()))
      .map((item) => ({
        ...item,
        id: createId('sk'),
      }));
    nextSkills = strategy === 'replace' ? incoming : [...state.skills, ...incoming];
  }

  return {
    ...state,
    updatedAt: new Date().toISOString(),
    personal: nextPersonal,
    summary: nextSummary,
    experience: nextExperience,
    education: nextEducation,
    skills: nextSkills,
  };
}

export function loadState(): CVState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSampleState();
    }
    return normalizeCVState(JSON.parse(raw));
  } catch {
    return createSampleState();
  }
}

export function saveState(state: CVState): string {
  const updatedAt = new Date().toISOString();
  const payload: CVState = { ...state, updatedAt };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Unable to write CV state to localStorage:', err);
  }
  return updatedAt;
}

export function loadSnapshots(): CVSnapshot[] {
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSnapshot(state: CVState, label?: string): CVSnapshot[] {
  const existing = loadSnapshots();
  const now = new Date();
  const defaultLabel = `${state.personal.fullName || 'Untitled CV'} · ${now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  const snapshot: CVSnapshot = {
    id: `snap-${Date.now()}`,
    label: label?.trim() || defaultLabel,
    savedAt: now.toISOString(),
    state: JSON.parse(JSON.stringify(state)) as CVState,
  };
  const next = [snapshot, ...existing].slice(0, 12);
  try {
    window.localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('Unable to store snapshot:', err);
  }
  return next;
}

export function deleteSnapshot(snapshotId: string): CVSnapshot[] {
  const next = loadSnapshots().filter((s) => s.id !== snapshotId);
  try {
    window.localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function exportJSON(state: CVState): void {
  const safeName = (state.personal.fullName || 'europass-cv')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const dateTag = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'europass-cv'}-${dateTag}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function importJSON(file: File): Promise<CVState> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || !('personal' in parsed)) {
    throw new Error('JSON file does not match the EuroFlow CV schema.');
  }
  return normalizeCVState(parsed);
}

export function exportStandaloneCVHtml(state: CVState): void {
  const printNode = document.getElementById('cv-print-root');
  if (!printNode) return;

  const safeTitle = (state.personal.fullName || 'Europass CV').replace(/[<>&"]/g, '');
  const safeFile = (state.personal.fullName || 'europass-cv')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const styles = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules)
          .map((rule) => rule.cssText)
          .join('\n');
      } catch {
        return '';
      }
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — Europass CV</title>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&family=Source+Serif+4:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    ${styles}
    body { background: #F4F6F8; margin: 0; padding: 24px 0; display: flex; flex-direction: column; align-items: center; gap: 20px; }
    .a4-sheet { box-shadow: 0 8px 30px rgba(20, 27, 36, 0.10); }
    @media print { body { background: #FFFFFF; padding: 0; gap: 0; } .a4-sheet { box-shadow: none; } }
  </style>
</head>
<body>
  ${printNode.innerHTML}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFile || 'europass-cv'}-standalone.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface SupabaseCVRow {
  user_id: string;
  title: string;
  template: CVState['settings']['template'];
  payload: CVState;
  updated_at: string;
}

export function toSupabasePayload(state: CVState, userId: string): SupabaseCVRow {
  return {
    user_id: userId,
    title: state.personal.fullName
      ? `${state.personal.fullName} — ${state.personal.jobTitle || 'Europass CV'}`
      : 'Untitled Europass CV',
    template: state.settings.template,
    payload: state,
    updated_at: state.updatedAt || new Date().toISOString(),
  };
}

export function fromSupabasePayload(row: { payload: unknown }): CVState {
  return normalizeCVState(row.payload);
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
