export type TemplateId =
  | 'classic-clear'
  | 'atlantic-blue'
  | 'mercury-flow'
  | 'true-blue'
  | 'classic-sidebar'
  | 'modern-header'
  | 'minimal-corporate'
  | 'corporate-two-tone'
  | 'it-skill-matrix'
  | 'academic-technical'
  | 'academic-research'
  | 'skilled-hospitality'
  | 'swiss-grid'
  | 'nordic-minimal'
  | 'executive-slate'
  | 'creative-horizon'
  | 'mono-compact'
  | 'metro-right-bar'
  | 'editorial-serif'
  | 'europass-executive';

export type TemplateCategory =
  | 'all'
  | 'popular'
  | 'simple'
  | 'modern'
  | 'europass'
  | 'photo'
  | 'compact';

export type FontScale = 'compact' | 'normal' | 'spacious';

export type CVFontFamily = 'dm-sans' | 'plus-jakarta' | 'source-serif' | 'system-clean';

export type SkillDisplayMode = 'structured' | 'tags' | 'bars';

export type PhotoShape = 'rounded' | 'square' | 'circle';

export type PhotoFocus = 'top' | 'center' | 'bottom';

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'languages'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'awards'
  | 'publications'
  | 'volunteering'
  | 'references';

export type DrivingLicenceCategory =
  | 'AM'
  | 'A1'
  | 'A2'
  | 'A'
  | 'B1'
  | 'B'
  | 'BE'
  | 'C1'
  | 'C'
  | 'CE'
  | 'D1'
  | 'D'
  | 'DE';

export interface PersonalDetails {
  fullName: string;
  jobTitle: string;
  photoDataUrl: string;
  photoShape: PhotoShape;
  photoFocus: PhotoFocus;
  photoZoom?: number; // 1.0 to 1.8
  hidePhoto?: boolean;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  dateOfBirth: string;
  nationality: string;
  gender: string;
  showGenderOnCV: boolean;
  documentType: 'Passport' | 'NID';
  documentNumber: string;
  showDocumentNumberOnCV: boolean;
  availability: string;
  linkedin: string;
  github: string;
  website: string;
  behance: string;
  twitter: string;
  drivingLicences: DrivingLicenceCategory[];
}

export interface WorkExperienceItem {
  id: string;
  jobTitle: string;
  employer: string;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  isPresent: boolean;
  highlights: string; // Supports **bold**, *italic*, and bullet lists (- )
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  isOngoing: boolean;
  eqfLevel: string;
  grade: string;
  highlights: string;
}

export interface ForeignLanguageItem {
  id: string;
  name: string;
  listening: CEFRLevel;
  reading: CEFRLevel;
  spokenInteraction: CEFRLevel;
  spokenProduction: CEFRLevel;
  writing: CEFRLevel;
}

export interface LanguagesSection {
  motherTongues: string;
  foreignLanguages: ForeignLanguageItem[];
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'digital' | 'technical' | 'soft';
  digCompArea?: string;
  level: number; // 1 to 5
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  period: string;
  link: string;
  description: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialId: string;
}

export interface AwardItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
}

export interface PublicationItem {
  id: string;
  title: string;
  venue: string;
  date: string;
  link: string;
  summary: string;
}

export interface VolunteeringItem {
  id: string;
  role: string;
  organization: string;
  location?: string;
  period: string;
  description: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  roleAndOrg: string;
  contact: string;
}

export interface CoverLetterData {
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  companyAddress: string;
  date: string;
  subject: string;
  salutation: string;
  opening: string;
  body: string; // Supports markdown bold/italic/bullets
  closing: string;
  signOff: string;
}

export interface OCRExtractedData {
  fullName?: string;
  dateOfBirth?: string;
  nationality?: string;
  gender?: string;
  address?: string;
  city?: string;
  country?: string;
  documentType?: 'Passport' | 'NID';
  documentNumber?: string;
  showDocumentNumberOnCV?: boolean;
  showGenderOnCV?: boolean;
}

export interface SocialAutoPlacePayload {
  personal?: Partial<
    Pick<
      PersonalDetails,
      | 'fullName'
      | 'jobTitle'
      | 'email'
      | 'phone'
      | 'city'
      | 'country'
      | 'linkedin'
      | 'github'
      | 'website'
      | 'behance'
      | 'twitter'
    >
  >;
  summary?: string;
  experience?: Array<Omit<WorkExperienceItem, 'id'>>;
  education?: Array<Omit<EducationItem, 'id'>>;
  skills?: Array<Omit<SkillItem, 'id'>>;
}

export interface ColorZonesConfig {
  primary: string;
  headerBg: string;
  headings: string;
  badges: string;
}

export interface CVSettings {
  template: TemplateId;
  showEuropassBadge: boolean;
  fontFamily: CVFontFamily;
  fontSize: FontScale;
  accentColor: string;
  colorZones?: ColorZonesConfig;
  skillDisplay: SkillDisplayMode;
  smartLayout: boolean;
  sectionOrder: SectionKey[];
  sectionVisibility: Record<SectionKey, boolean>;
  referencesAvailableOnRequest: boolean;
  pageBreakBeforeIds?: string[];
}

export interface CVState {
  schemaVersion: number;
  updatedAt: string;
  personal: PersonalDetails;
  summary: string;
  experience: WorkExperienceItem[];
  education: EducationItem[];
  languages: LanguagesSection;
  skills: SkillItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  awards: AwardItem[];
  publications: PublicationItem[];
  volunteering: VolunteeringItem[];
  references: ReferenceItem[];
  coverLetter: CoverLetterData;
  settings: CVSettings;
}

export interface CVSnapshot {
  id: string;
  label: string;
  savedAt: string;
  state: CVState;
}

export const DRIVING_LICENCE_OPTIONS: DrivingLicenceCategory[] = [
  'AM',
  'A1',
  'A2',
  'A',
  'B1',
  'B',
  'BE',
  'C1',
  'C',
  'CE',
  'D1',
  'D',
  'DE',
];

export const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const EQF_LEVEL_OPTIONS: string[] = [
  '',
  'EQF Level 4 (Upper Secondary)',
  'EQF Level 5 (Short-Cycle Tertiary)',
  'EQF Level 6 (Bachelor / First Cycle)',
  'EQF Level 7 (Master / Second Cycle)',
  'EQF Level 8 (Doctorate / Third Cycle)',
];

export const DIGCOMP_AREAS: string[] = [
  'Information & Data Literacy',
  'Communication & Collaboration',
  'Digital Content Creation',
  'Safety & Privacy',
  'Problem Solving',
];

export const FONT_FAMILY_OPTIONS: Array<{
  id: CVFontFamily;
  label: string;
  cssValue: string;
}> = [
  {
    id: 'dm-sans',
    label: 'DM Sans (Modern Euro)',
    cssValue: '"DM Sans", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    cssValue: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'source-serif',
    label: 'Source Serif 4 (Editorial)',
    cssValue: '"Source Serif 4", Georgia, Cambria, serif',
  },
  {
    id: 'system-clean',
    label: 'Classic Helvetica / Arial',
    cssValue: '"Helvetica Neue", Arial, system-ui, sans-serif',
  },
];

export const ACCENT_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Deep Slate Blue', hex: '#1E3A5F' },
  { name: 'Deep Teal', hex: '#0F5C6E' },
  { name: 'Deep Steel', hex: '#243B53' },
  { name: 'Deep Forest', hex: '#2B4C3F' },
  { name: 'Europass Blue', hex: '#0E4194' },
  { name: 'Cyan', hex: '#25B9C5' },
  { name: 'Amber', hex: '#F5A000' },
];

export interface TemplateCatalogItem {
  id: TemplateId;
  shortName: string;
  name: string;
  uppercaseTitle: string;
  categories: Array<Exclude<TemplateCategory, 'all'>>;
  categoryLabel: string;
  subtitle: string;
}

export const TEMPLATE_CATALOG: TemplateCatalogItem[] = [
  {
    id: 'classic-clear',
    shortName: 'Classic Clear',
    name: 'Classic Clear',
    uppercaseTitle: 'CLASSIC CLEAR',
    categories: ['popular', 'simple'],
    categoryLabel: 'Popular · Simple',
    subtitle: 'Crisp single-column classic resume with refined rules and high ATS readability.',
  },
  {
    id: 'atlantic-blue',
    shortName: 'Atlantic Blue',
    name: 'Atlantic Blue',
    uppercaseTitle: 'ATLANTIC BLUE',
    categories: ['popular', 'modern', 'photo'],
    categoryLabel: 'Popular · Modern · Photo',
    subtitle: 'Medium-deep blue left sidebar with framed portrait, CEFR languages & crisp white body.',
  },
  {
    id: 'mercury-flow',
    shortName: 'Mercury Flow',
    name: 'Mercury Flow',
    uppercaseTitle: 'MERCURY FLOW',
    categories: ['popular', 'modern', 'photo'],
    categoryLabel: 'Popular · Modern · Photo',
    subtitle: 'Modern editorial header with circular portrait, structured accent lines & 2-column body.',
  },
  {
    id: 'true-blue',
    shortName: 'True Blue',
    name: 'True Blue',
    uppercaseTitle: 'TRUE BLUE',
    categories: ['popular', 'simple', 'modern'],
    categoryLabel: 'Popular · Simple',
    subtitle: 'Structured ATS-friendly executive layout with medium-deep top bar & clean hierarchy.',
  },
  {
    id: 'classic-sidebar',
    shortName: 'Europass Classic',
    name: 'Europass Classic',
    uppercaseTitle: 'EUROPASS CLASSIC',
    categories: ['popular', 'europass', 'photo'],
    categoryLabel: 'Europass · Photo',
    subtitle: 'Official-style Europass left sidebar with DOB, driving licence, CEFR grid & DigComp.',
  },
  {
    id: 'modern-header',
    shortName: 'Europass Modern',
    name: 'Europass Modern',
    uppercaseTitle: 'EUROPASS MODERN',
    categories: ['europass', 'modern', 'photo'],
    categoryLabel: 'Europass · Modern',
    subtitle: 'Full-width medium-deep header banner, contact bar, and balanced 2-column Europass layout.',
  },
  {
    id: 'minimal-corporate',
    shortName: 'Open Form',
    name: 'Open Form',
    uppercaseTitle: 'OPEN FORM',
    categories: ['simple', 'compact'],
    categoryLabel: 'Simple · Compact',
    subtitle: 'Clean minimal single-column layout with date-aligned left column and calm whitespace.',
  },
  {
    id: 'corporate-two-tone',
    shortName: 'Classic Portrait',
    name: 'Classic Portrait',
    uppercaseTitle: 'CLASSIC PORTRAIT',
    categories: ['photo', 'modern'],
    categoryLabel: 'Photo · Modern',
    subtitle: 'Portrait-focused two-tone header paired with structured vertical career timeline nodes.',
  },
  {
    id: 'it-skill-matrix',
    shortName: 'Tech Matrix',
    name: 'Tech Matrix',
    uppercaseTitle: 'TECH MATRIX',
    categories: ['modern', 'compact'],
    categoryLabel: 'Modern · Compact',
    subtitle: 'Developer & engineering layout featuring a 3-column Technical & DigComp Skill Matrix.',
  },
  {
    id: 'academic-technical',
    shortName: 'Academic Compact',
    name: 'Academic Compact',
    uppercaseTitle: 'ACADEMIC COMPACT',
    categories: ['compact', 'europass'],
    categoryLabel: 'Compact · Europass',
    subtitle: 'High-density layout prioritizing EQF degrees, research projects, and technical credentials.',
  },
  {
    id: 'academic-research',
    shortName: 'Harvard Research',
    name: 'Harvard Research',
    uppercaseTitle: 'HARVARD RESEARCH',
    categories: ['simple', 'europass'],
    categoryLabel: 'Simple · Europass',
    subtitle: 'Centered editorial academic CV highlighting EQF education, awards & 5-column CEFR grid.',
  },
  {
    id: 'skilled-hospitality',
    shortName: 'Mobility & Trades',
    name: 'Mobility & Trades',
    uppercaseTitle: 'MOBILITY & TRADES',
    categories: ['europass', 'photo', 'compact'],
    categoryLabel: 'Europass · Photo',
    subtitle: 'Top spotlight strip for EU driving licences, spoken languages, and immediate availability.',
  },
  {
    id: 'swiss-grid',
    shortName: 'Swiss Grid',
    name: 'Swiss Grid',
    uppercaseTitle: 'SWISS GRID',
    categories: ['popular', 'modern', 'simple'],
    categoryLabel: 'Popular · Modern',
    subtitle: 'Architectural Swiss typographic layout with bold hairline rules and left date rail.',
  },
  {
    id: 'nordic-minimal',
    shortName: 'Nordic Minimal',
    name: 'Nordic Minimal',
    uppercaseTitle: 'NORDIC MINIMAL',
    categories: ['simple', 'compact'],
    categoryLabel: 'Simple · Compact',
    subtitle: 'Airy Scandinavian single-column design with calm whitespace and ultra-clean hierarchy.',
  },
  {
    id: 'executive-slate',
    shortName: 'Executive Slate',
    name: 'Executive Slate',
    uppercaseTitle: 'EXECUTIVE SLATE',
    categories: ['popular', 'modern'],
    categoryLabel: 'Popular · Modern',
    subtitle: 'Dominant career narrative column paired with a subtle right-hand skills & CEFR rail.',
  },
  {
    id: 'creative-horizon',
    shortName: 'Creative Horizon',
    name: 'Creative Horizon',
    uppercaseTitle: 'CREATIVE HORIZON',
    categories: ['modern', 'photo'],
    categoryLabel: 'Modern · Photo',
    subtitle: 'Editorial split header with soft tinted backdrop, framed square portrait & asymmetric body.',
  },
  {
    id: 'mono-compact',
    shortName: 'Mono Compact',
    name: 'Mono Compact',
    uppercaseTitle: 'MONO COMPACT',
    categories: ['compact', 'simple'],
    categoryLabel: 'Compact · Simple',
    subtitle: 'High-efficiency single-page power layout built for dense engineering and finance profiles.',
  },
  {
    id: 'metro-right-bar',
    shortName: 'Metro Right Bar',
    name: 'Metro Right Bar',
    uppercaseTitle: 'METRO RIGHT BAR',
    categories: ['modern', 'photo', 'europass'],
    categoryLabel: 'Modern · Photo · Europass',
    subtitle: 'Crisp white left narrative balanced by a solid medium-deep colored right profile column.',
  },
  {
    id: 'editorial-serif',
    shortName: 'Editorial Serif',
    name: 'Editorial Serif',
    uppercaseTitle: 'EDITORIAL SERIF',
    categories: ['popular', 'simple'],
    categoryLabel: 'Popular · Simple',
    subtitle: 'Timeless publication-grade serif resume with centered double-rule masthead and ATS clarity.',
  },
  {
    id: 'europass-executive',
    shortName: 'Europass Executive',
    name: 'Europass Executive',
    uppercaseTitle: 'EUROPASS EXECUTIVE',
    categories: ['europass', 'photo', 'compact'],
    categoryLabel: 'Europass · Compact',
    subtitle: 'Executive European format pairing an EU identity strip with structured CEFR & DigComp blocks.',
  },
];

export const TEMPLATE_CATEGORIES: Array<{ id: TemplateCategory; label: string }> = [
  { id: 'all', label: 'All Templates' },
  { id: 'popular', label: 'Popular' },
  { id: 'simple', label: 'Simple' },
  { id: 'modern', label: 'Modern' },
  { id: 'europass', label: 'Europass' },
  { id: 'photo', label: 'Photo' },
  { id: 'compact', label: 'Compact' },
];

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education & Training',
  languages: 'Languages (CEFR)',
  skills: 'Digital & Core Skills',
  projects: 'Projects & Research',
  certifications: 'Certifications',
  awards: 'Honors & Awards',
  publications: 'Publications',
  volunteering: 'Volunteering & Community',
  references: 'References',
};

export type RolePresetId =
  | 'europe-visa'
  | 'study-abroad'
  | 'corporate-mgmt'
  | 'it-tech'
  | 'skilled-trades';

export interface RolePreset {
  id: RolePresetId;
  label: string;
  description: string;
  template: TemplateId;
  showEuropassBadge: boolean;
  accentColor: string;
  sectionOrder: SectionKey[];
  hintJobTitle: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: 'europe-visa',
    label: 'Europe Work / Visa',
    description: 'Official Europass layout with CEFR languages, nationality, DOB, and work history upfront.',
    template: 'classic-sidebar',
    showEuropassBadge: true,
    accentColor: '#0E4194',
    sectionOrder: [
      'summary',
      'experience',
      'education',
      'languages',
      'skills',
      'certifications',
      'projects',
      'awards',
      'publications',
      'volunteering',
      'references',
    ],
    hintJobTitle: 'Operations & EU Compliance Specialist',
  },
  {
    id: 'study-abroad',
    label: 'Study Abroad / Europass',
    description: 'Prioritizes EQF degrees, research projects, publications, awards, and CEFR language grid.',
    template: 'academic-research',
    showEuropassBadge: true,
    accentColor: '#2B4C3F',
    sectionOrder: [
      'summary',
      'education',
      'publications',
      'projects',
      'awards',
      'languages',
      'experience',
      'skills',
      'volunteering',
      'certifications',
      'references',
    ],
    hintJobTitle: 'M.Sc. Candidate & Research Assistant',
  },
  {
    id: 'corporate-mgmt',
    label: 'Corporate / Management',
    description: 'Executive ATS-clean hierarchy highlighting leadership impact and measurable KPIs.',
    template: 'atlantic-blue',
    showEuropassBadge: false,
    accentColor: '#1E3A5F',
    sectionOrder: [
      'summary',
      'experience',
      'skills',
      'education',
      'certifications',
      'languages',
      'awards',
      'projects',
      'volunteering',
      'publications',
      'references',
    ],
    hintJobTitle: 'Senior Operations & Strategy Manager',
  },
  {
    id: 'it-tech',
    label: 'IT & Tech',
    description: 'Developer-focused Skill Matrix showcasing technical stack, DigComp skills, and GitHub projects.',
    template: 'it-skill-matrix',
    showEuropassBadge: false,
    accentColor: '#0F5C6E',
    sectionOrder: [
      'summary',
      'skills',
      'experience',
      'projects',
      'education',
      'certifications',
      'languages',
      'publications',
      'awards',
      'volunteering',
      'references',
    ],
    hintJobTitle: 'Senior Full-Stack & Cloud Engineer',
  },
  {
    id: 'skilled-trades',
    label: 'Skilled Trades & Hospitality',
    description: 'Highlights EU driving licence categories, practical certifications, languages, and availability.',
    template: 'skilled-hospitality',
    showEuropassBadge: true,
    accentColor: '#1E3A5F',
    sectionOrder: [
      'summary',
      'experience',
      'certifications',
      'languages',
      'skills',
      'education',
      'volunteering',
      'projects',
      'awards',
      'publications',
      'references',
    ],
    hintJobTitle: 'Certified Logistics & Technical Specialist',
  },
];
