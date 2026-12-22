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
import {
  DEFAULT_COLOR_ZONES,
  buildLightZonesFromAccent,
} from '../utils/colorContrast';

export const STORAGE_KEY = 'careercanvas_cv_state_v1';
const LEGACY_STORAGE_KEY = 'euroflow_cv_state_v2';
export const SNAPSHOTS_KEY = 'careercanvas_cv_snapshots_v1';
const LEGACY_SNAPSHOTS_KEY = 'euroflow_cv_snapshots_v1';

export const DEFAULT_PROFILE_PHOTO_URL =
  '/assets/aistudio/IMG_20261215_121927_5bc24316.png';
export const SAMPLE_PORTRAIT_URL = DEFAULT_PROFILE_PHOTO_URL;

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
  'pro-executive',
  'clean-emerald',
  'sapphire-executive',
  'amber-compact',
  'slate-timeline',
  'pacific-split',
  'berlin-modern',
  'vienna-classic',
  'tokyo-minimal',
  'oxford-academic',
  'toronto-corporate',
  'dublin-tech',
  'stockholm-clean',
];

export function createSampleCoverLetter(): CoverLetterData {
  return {
    recipientName: '[type here: Hiring / Partner Contact Name]',
    recipientTitle: '[type here: Recipient Title]',
    companyName: '[type here: Role or Organization Name]',
    companyAddress: '[type here: Organization Address]',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    subject: 'Executive Profile & Partnership Inquiry — SANAF CREATIVE',
    salutation: 'Dear Hiring / Partner Team,',
    opening:
      'I am writing to share my profile as **Proprietor / CEO of SANAF CREATIVE**, specializing in web design, digital branding, and streamlined business tools. **[type here: Role or Organization Name]** aligns closely with my background in leadership, digital execution, and international client service.',
    body: [
      'As **Proprietor / CEO at SANAF CREATIVE**, I lead end-to-end digital branding, responsive web application architecture, and user-centric software products tailored for speed and clarity. Alongside my creative studio work, my leadership as **Executive Director at GALAXY TRAVEL CONSULTANCY** strengthened my expertise in agency operations, stakeholder partnerships, and reliable client advisory.',
      '- Delivered clean, light-surface web tools and brand identity assets built for mobile and desktop usability.',
      '- Combined **Business Leadership, Web Design & UI/UX, Digital Branding, and Product Strategy** to drive measurable business value.',
      '- Communicate clearly across diverse international teams and partners (**Bengali native, English fluent**).',
    ].join('\n\n'),
    closing:
      'I would welcome the opportunity to discuss how my leadership and digital product experience can support your goals. Thank you for your time and consideration.',
    signOff: 'Sincerely,',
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
      ? ` Building on my experience as **${latestExp.jobTitle}** at *${latestExp.employer}*, I bring a structured, results-oriented approach well suited to modern operational and quality standards.`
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
      fullName: 'SHIKKAT HOSSAIN SHUVO',
      jobTitle: 'Proprietor / CEO — Operations & Management',
      photoDataUrl: DEFAULT_PROFILE_PHOTO_URL,
      photoShape: 'rounded',
      photoFocus: 'top',
      photoRemoved: false,
      email: 'sshikkat@gmail.com',
      phone: '+880 1988090202',
      address: 'H-10, Road-10, Niketon, Gulshan-1',
      city: 'Dhaka-1212',
      country: 'Bangladesh',
      dateOfBirth: '',
      nationality: 'Bangladeshi',
      gender: '',
      showGenderOnCV: false,
      documentType: 'Passport',
      documentNumber: '',
      showDocumentNumberOnCV: false,
      availability: 'Open to Executive Advisory & International Partnerships',
      linkedin: '[type here: LinkedIn or Portfolio URL]',
      github: '',
      website: '',
      behance: '',
      twitter: '',
    },
    summary:
      'Accomplished Proprietor & Operations Manager driving reliable business growth, digital workflow excellence, and high-performance team leadership.',
    experience: [
      {
        id: 'exp-1',
        jobTitle: 'Proprietor / CEO',
        employer: 'SANAF CREATIVE',
        city: 'Dhaka',
        country: 'Bangladesh',
        startDate: '[type here: Start Year]',
        endDate: '',
        isPresent: true,
        highlights: [
          '- Directed digital branding, web application development, and client delivery with **[type here: Key Achievement / Metric]**.',
          '- Designed and launched clean, responsive web tools and brand identity systems focused on clarity and speed.',
          '- Built long-term client partnerships and guided product strategy from concept to deployment.',
        ].join('\n'),
      },
      {
        id: 'exp-2',
        jobTitle: 'Executive Director',
        employer: 'GALAXY TRAVEL CONSULTANCY',
        city: 'Niketon, Gulshan-1, Dhaka',
        country: 'Bangladesh',
        startDate: '[type here: Start Year]',
        endDate: '',
        isPresent: true,
        highlights: [
          '- Led agency operations, travel consultancy workflows, and stakeholder partnerships across domestic and international markets.',
          '- Oversaw service quality, documentation standards, and client advisory pipelines with consistent reliability.',
        ].join('\n'),
      },
    ],
    education: [
      {
        id: 'edu-1',
        degree: 'Higher / University Degree',
        institution: '[type here: Institution Name]',
        location: 'Dhaka, Bangladesh',
        startDate: '[type here: Start Year]',
        endDate: '[type here: Graduation Year]',
        isOngoing: false,
        grade: '',
        highlights: '',
      },
    ],
    languages: {
      motherTongues: 'Bengali',
      foreignLanguages: [
        {
          id: 'lang-1',
          name: 'English',
          listening: 'C2',
          reading: 'C2',
          spokenInteraction: 'C1',
          spokenProduction: 'C1',
          writing: 'C1',
        },
      ],
    },
    skills: [
      {
        id: 'sk-1',
        name: 'Operations Management',
        category: 'technical',
        level: 5,
      },
      {
        id: 'sk-2',
        name: 'Leadership',
        category: 'soft',
        level: 5,
      },
      {
        id: 'sk-3',
        name: 'Brand Identity',
        category: 'digital',
        skillDomain: 'Digital Content Creation',
        level: 5,
      },
      {
        id: 'sk-4',
        name: 'Workflow Automation',
        category: 'digital',
        skillDomain: 'Problem Solving',
        level: 5,
      },
      {
        id: 'sk-5',
        name: 'Client Relations',
        category: 'soft',
        level: 5,
      },
    ],
    projects: [
      {
        id: 'proj-1',
        name: 'CareerCanvas — Modern Resume & CV Studio',
        role: 'Founder & Creator · Sanaf Creative',
        period: 'Present',
        link: '',
        description:
          'Built a modern Resume, CV, and Cover Letter studio featuring 32 clean A4 templates, warm light-surface palettes, and smart `[type here]` role suggestions.',
      },
    ],
    certifications: [],
    awards: [],
    publications: [],
    volunteering: [],
    references: [],
    coverLetter: createSampleCoverLetter(),
    settings: {
      template: 'classic-clear',
      showHeaderBanner: false,
      fontFamily: 'dm-sans',
      fontSize: 'normal',
      accentColor: DEFAULT_COLOR_ZONES.primary,
      colorZones: { ...DEFAULT_COLOR_ZONES },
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
 * Clears the creator sample profile into clean [type here: ...] starter placeholders
 * so any new visitor can start their own CV immediately and jump field-to-field.
 */
export function createStarterBlankState(): CVState {
  return {
    schemaVersion: 3,
    updatedAt: new Date().toISOString(),
    personal: {
      fullName: '[type here: Full Name]',
      jobTitle: '[type here: Designation — Company Name]',
      photoDataUrl: '',
      photoShape: 'rounded',
      photoFocus: 'top',
      photoRemoved: true,
      email: '[type here: Email]',
      phone: '[type here: Phone]',
      address: '[type here: Street Address]',
      city: '[type here: City]',
      country: '[type here: Country]',
      dateOfBirth: '',
      nationality: '[type here: Nationality]',
      gender: '',
      showGenderOnCV: false,
      documentType: 'Passport',
      documentNumber: '',
      showDocumentNumberOnCV: false,
      availability: '',
      linkedin: '[type here: LinkedIn / Portfolio]',
      github: '',
      website: '',
      behance: '',
      twitter: '',
    },
    summary: '[type here: Write a short summary or pick a role in AI Suggest]',
    experience: [
      {
        id: createId('exp'),
        jobTitle: '[type here: Role / Designation]',
        employer: '[type here: Company Name]',
        city: '[type here: City]',
        country: '[type here: Country]',
        startDate: '[type here: Start Date]',
        endDate: '[type here: End Date]',
        isPresent: false,
        highlights: '- [type here: Key responsibility or measurable achievement]',
      },
    ],
    education: [
      {
        id: createId('edu'),
        degree: '[type here: Degree / Qualification]',
        institution: '[type here: Institution Name]',
        location: '[type here: City, Country]',
        startDate: '[type here: Start Year]',
        endDate: '[type here: Graduation Year]',
        isOngoing: false,
        grade: '',
        highlights: '',
      },
    ],
    languages: {
      motherTongues: '[type here: Mother Tongue]',
      foreignLanguages: [
        {
          id: createId('lang'),
          name: 'English',
          listening: 'B2',
          reading: 'B2',
          spokenInteraction: 'B2',
          spokenProduction: 'B2',
          writing: 'B2',
        },
      ],
    },
    skills: [
      { id: createId('sk'), name: '[type here: Skill 1]', category: 'technical', level: 4 },
      { id: createId('sk'), name: '[type here: Skill 2]', category: 'digital', skillDomain: 'Communication & Collaboration', level: 4 },
      { id: createId('sk'), name: '[type here: Skill 3]', category: 'soft', level: 4 },
    ],
    projects: [],
    certifications: [],
    awards: [],
    publications: [],
    volunteering: [],
    references: [],
    coverLetter: {
      recipientName: '[type here: Recipient Name]',
      recipientTitle: '[type here: Recipient Title]',
      companyName: '[type here: Company Name]',
      companyAddress: '[type here: Company Address]',
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
      subject: '[type here: Application Subject]',
      salutation: 'Dear Hiring Team,',
      opening: '[type here: Write your opening paragraph]',
      body: '[type here: Highlight your core experience and achievements]',
      closing: '[type here: Write your closing call to action]',
      signOff: 'Sincerely,',
    },
    settings: {
      template: 'classic-clear',
      showHeaderBanner: false,
      fontFamily: 'dm-sans',
      fontSize: 'normal',
      accentColor: DEFAULT_COLOR_ZONES.primary,
      colorZones: { ...DEFAULT_COLOR_ZONES },
      skillDisplay: 'structured',
      smartLayout: true,
      sectionOrder: [...DEFAULT_SECTION_ORDER],
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY },
      referencesAvailableOnRequest: true,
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
      photoRemoved: true,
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
      showHeaderBanner: false,
      fontFamily: 'dm-sans',
      fontSize: 'normal',
      accentColor: DEFAULT_COLOR_ZONES.primary,
      colorZones: { ...DEFAULT_COLOR_ZONES },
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
      : typeof rawTemplate === 'string' && rawTemplate.endsWith('-executive')
        ? 'pro-executive'
        : 'classic-sidebar';

  return {
    schemaVersion: 3,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
    personal: {
      ...empty.personal,
      ...(data.personal ?? {}),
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
      showHeaderBanner: false,
      template: safeTemplate,
      fontFamily: data.settings?.fontFamily ?? 'dm-sans',
      colorZones: {
        primary: data.settings?.colorZones?.primary ?? data.settings?.accentColor ?? DEFAULT_COLOR_ZONES.primary,
        headerBg: data.settings?.colorZones?.headerBg ?? DEFAULT_COLOR_ZONES.headerBg,
        headings: data.settings?.colorZones?.headings ?? DEFAULT_COLOR_ZONES.headings,
        badges: data.settings?.colorZones?.badges ?? DEFAULT_COLOR_ZONES.badges,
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
      showHeaderBanner: preset.showHeaderBanner,
      accentColor: preset.accentColor,
      colorZones: buildLightZonesFromAccent(preset.accentColor),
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
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return createSampleState();
    }
    const parsed = normalizeCVState(JSON.parse(raw));
    if (
      parsed.personal.fullName === 'SHIKKAT HOSSAIN SHUVO' &&
      parsed.summary.startsWith('Visionary **Proprietor / CEO**')
    ) {
      return createSampleState();
    }
    if (
      !parsed.personal.photoDataUrl &&
      !parsed.personal.photoRemoved &&
      !parsed.personal.fullName.trim().startsWith('[type here:')
    ) {
      return {
        ...parsed,
        personal: {
          ...parsed.personal,
          photoDataUrl: DEFAULT_PROFILE_PHOTO_URL,
          photoRemoved: false,
        },
      };
    }
    return parsed;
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
    const raw =
      window.localStorage.getItem(SNAPSHOTS_KEY) ||
      window.localStorage.getItem(LEGACY_SNAPSHOTS_KEY);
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

export const AUTO_RECOVERY_KEY = 'careercanvas_autosave_recovery_v1';

export interface AutoRecoverySnapshot {
  savedAt: string;
  candidateName: string;
  template: TemplateId;
  state: CVState;
}

export function saveAutoRecoveryDraft(state: CVState): AutoRecoverySnapshot | null {
  const snapshot: AutoRecoverySnapshot = {
    savedAt: new Date().toISOString(),
    candidateName: state.personal.fullName.trim() || 'Untitled Draft',
    template: state.settings.template,
    state,
  };
  try {
    window.localStorage.setItem(AUTO_RECOVERY_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export function loadAutoRecoveryDraft(): AutoRecoverySnapshot | null {
  try {
    const raw = window.localStorage.getItem(AUTO_RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AutoRecoverySnapshot>;
    if (!parsed || !parsed.state || !parsed.savedAt) return null;
    return {
      savedAt: parsed.savedAt,
      candidateName: parsed.candidateName || 'Previous Draft',
      template: VALID_TEMPLATES.includes(parsed.template as TemplateId)
        ? (parsed.template as TemplateId)
        : 'classic-clear',
      state: normalizeCVState(parsed.state),
    };
  } catch {
    return null;
  }
}

export function clearAutoRecoveryDraft(): void {
  try {
    window.localStorage.removeItem(AUTO_RECOVERY_KEY);
  } catch {
    // ignore
  }
}

export function exportJSON(state: CVState): void {
  const safeName = (state.personal.fullName || 'career-canvas-cv')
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
  link.download = `${safeName || 'career-canvas-cv'}-${dateTag}.json`;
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
    throw new Error('JSON file does not match the CareerCanvas JSON schema.');
  }
  return normalizeCVState(parsed);
}

export function exportStandaloneCVHtml(state: CVState): void {
  const printNode = document.getElementById('cv-print-root');
  if (!printNode) return;

  const safeTitle = (state.personal.fullName || 'CareerCanvas Resume').replace(/[<>&"]/g, '');
  const safeFile = (state.personal.fullName || 'career-canvas-cv')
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
  <title>${safeTitle} — Resume</title>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&family=Source+Serif+4:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    ${styles}
    body { background: #F5F2EC; margin: 0; padding: 24px 0; display: flex; flex-direction: column; align-items: center; gap: 20px; }
    .a4-sheet { box-shadow: 0 8px 30px rgba(55, 37, 22, 0.10); }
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
  link.download = `${safeFile || 'career-canvas-cv'}-standalone.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
