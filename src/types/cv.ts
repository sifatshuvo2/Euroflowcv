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
  | 'pro-executive'
  | 'clean-emerald'
  | 'sapphire-executive'
  | 'amber-compact'
  | 'slate-timeline'
  | 'pacific-split'
  | 'berlin-modern'
  | 'vienna-classic'
  | 'tokyo-minimal'
  | 'oxford-academic'
  | 'toronto-corporate'
  | 'dublin-tech'
  | 'stockholm-clean';

export type TemplateCategory =
  | 'all'
  | 'simple'
  | 'pro'
  | 'latest'
  | 'popular'
  | 'photo'
  | 'compact';

export type FontScale = 'compact' | 'normal' | 'spacious';

export type CVFontFamily = 'dm-sans' | 'plus-jakarta' | 'source-serif' | 'system-clean';

export type SkillDisplayMode = 'structured' | 'tags' | 'bars';

export type PhotoShape = 'rounded' | 'square' | 'circle';

export type PhotoFocus = 'top' | 'center' | 'bottom';

export type LanguageProficiencyLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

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

export interface PersonalDetails {
  fullName: string;
  jobTitle: string;
  photoDataUrl: string;
  photoShape: PhotoShape;
  photoFocus: PhotoFocus;
  photoZoom?: number; // 1.0 to 1.8
  hidePhoto?: boolean;
  photoRemoved?: boolean;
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
  grade: string;
  highlights: string;
}

export interface ForeignLanguageItem {
  id: string;
  name: string;
  listening: LanguageProficiencyLevel;
  reading: LanguageProficiencyLevel;
  spokenInteraction: LanguageProficiencyLevel;
  spokenProduction: LanguageProficiencyLevel;
  writing: LanguageProficiencyLevel;
}

export interface LanguagesSection {
  motherTongues: string;
  foreignLanguages: ForeignLanguageItem[];
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'digital' | 'technical' | 'soft';
  skillDomain?: string;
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

export type PaperFinish = 'crisp' | 'matte';

export type RoleTone = 'international-standard' | 'international-corporate' | 'academic-research';

export type ExportScope = 'cv' | 'cover-letter' | 'both';

export interface ColorZonesConfig {
  primary: string;
  headerBg: string;
  headings: string;
  badges: string;
}

export interface CVSettings {
  template: TemplateId;
  showHeaderBanner: boolean;
  fontFamily: CVFontFamily;
  paperFinish?: PaperFinish;
  roleTone?: RoleTone;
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

export const LANGUAGE_LEVELS: LanguageProficiencyLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const DIGITAL_SKILL_AREAS: string[] = [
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
    label: 'DM Sans (Modern Studio)',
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
  { name: 'Deep Indigo', hex: '#2B207E' },
  { name: 'Royal Plum', hex: '#6D428F' },
  { name: 'Crimson Coral', hex: '#D74043' },
  { name: 'Neutral Gray', hex: '#94A3B8' },
  { name: 'Sea Blue', hex: '#0F4E77' },
  { name: 'Matcha', hex: '#89A377' },
  { name: 'Soft Sky', hex: '#BEE3F8' },
  { name: 'Warm Sand', hex: '#E7BD8B' },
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
    categories: ['popular', 'latest', 'photo'],
    categoryLabel: 'Popular · Latest · Photo',
    subtitle: 'Sea-blue left sidebar with framed portrait, structured languages & crisp white body.',
  },
  {
    id: 'mercury-flow',
    shortName: 'Mercury Flow',
    name: 'Mercury Flow',
    uppercaseTitle: 'MERCURY FLOW',
    categories: ['popular', 'latest', 'photo'],
    categoryLabel: 'Popular · Latest · Photo',
    subtitle: 'Modern editorial header with circular portrait, structured accent lines & 2-column body.',
  },
  {
    id: 'true-blue',
    shortName: 'True Blue',
    name: 'True Blue',
    uppercaseTitle: 'TRUE BLUE',
    categories: ['popular', 'simple', 'pro'],
    categoryLabel: 'Popular · Simple · Pro',
    subtitle: 'Structured ATS-friendly executive layout with clean top accent bar & crisp hierarchy.',
  },
  {
    id: 'classic-sidebar',
    shortName: 'Classic Sidebar',
    name: 'Classic Sidebar',
    uppercaseTitle: 'CLASSIC SIDEBAR',
    categories: ['popular', 'pro', 'photo'],
    categoryLabel: 'Pro · Photo',
    subtitle: 'Balanced left sidebar with profile details, languages & skills paired with clean narrative column.',
  },
  {
    id: 'modern-header',
    shortName: 'Modern Header',
    name: 'Modern Header',
    uppercaseTitle: 'MODERN HEADER',
    categories: ['pro', 'latest', 'photo'],
    categoryLabel: 'Pro · Latest',
    subtitle: 'Full-width header band, contact strip, and balanced two-column modern resume layout.',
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
    categories: ['photo', 'latest'],
    categoryLabel: 'Photo · Latest',
    subtitle: 'Portrait-focused two-tone header paired with structured vertical career timeline nodes.',
  },
  {
    id: 'it-skill-matrix',
    shortName: 'Tech Matrix',
    name: 'Tech Matrix',
    uppercaseTitle: 'TECH MATRIX',
    categories: ['latest', 'compact'],
    categoryLabel: 'Latest · Compact',
    subtitle: 'Developer & engineering layout featuring a structured 3-column Technical & Digital Skill Matrix.',
  },
  {
    id: 'academic-technical',
    shortName: 'Academic Compact',
    name: 'Academic Compact',
    uppercaseTitle: 'ACADEMIC COMPACT',
    categories: ['compact', 'pro'],
    categoryLabel: 'Compact · Pro',
    subtitle: 'High-density layout prioritizing degrees, research projects, and technical credentials.',
  },
  {
    id: 'academic-research',
    shortName: 'Academic Centered',
    name: 'Academic Centered',
    uppercaseTitle: 'ACADEMIC CENTERED',
    categories: ['simple', 'pro'],
    categoryLabel: 'Simple · Pro',
    subtitle: 'Centered editorial academic CV highlighting education, research awards & languages.',
  },
  {
    id: 'skilled-hospitality',
    shortName: 'Operations & Trades',
    name: 'Operations & Trades',
    uppercaseTitle: 'OPERATIONS & TRADES',
    categories: ['pro', 'photo', 'compact'],
    categoryLabel: 'Pro · Photo',
    subtitle: 'Top spotlight strip for certifications, spoken languages, and immediate availability.',
  },
  {
    id: 'swiss-grid',
    shortName: 'Swiss Grid',
    name: 'Swiss Grid',
    uppercaseTitle: 'SWISS GRID',
    categories: ['popular', 'latest', 'simple'],
    categoryLabel: 'Popular · Latest · Simple',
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
    categories: ['popular', 'latest'],
    categoryLabel: 'Popular · Latest',
    subtitle: 'Dominant career narrative column paired with a subtle right-hand skills & languages rail.',
  },
  {
    id: 'creative-horizon',
    shortName: 'Creative Horizon',
    name: 'Creative Horizon',
    uppercaseTitle: 'CREATIVE HORIZON',
    categories: ['latest', 'photo'],
    categoryLabel: 'Latest · Photo',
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
    categories: ['latest', 'photo', 'pro'],
    categoryLabel: 'Latest · Photo · Pro',
    subtitle: 'Crisp white left narrative balanced by a clean tinted right profile column.',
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
    id: 'pro-executive',
    shortName: 'Pro Executive',
    name: 'Pro Executive',
    uppercaseTitle: 'PRO EXECUTIVE',
    categories: ['pro', 'photo', 'compact'],
    categoryLabel: 'Pro · Compact',
    subtitle: 'Modern executive layout pairing a structured identity strip with clear skill and language blocks.',
  },
  {
    id: 'clean-emerald',
    shortName: 'Clean Emerald',
    name: 'Clean Emerald',
    uppercaseTitle: 'CLEAN EMERALD',
    categories: ['simple', 'popular'],
    categoryLabel: 'Simple · Clean',
    subtitle: 'Crisp single-column layout with subtle top emerald accent and high ATS readability.',
  },
  {
    id: 'sapphire-executive',
    shortName: 'Sapphire Executive',
    name: 'Sapphire Executive',
    uppercaseTitle: 'SAPPHIRE EXECUTIVE',
    categories: ['pro', 'photo', 'popular'],
    categoryLabel: 'Pro · Executive',
    subtitle: 'Deep sapphire left sidebar with framed portrait, contact details, and balanced body.',
  },
  {
    id: 'amber-compact',
    shortName: 'Amber Compact',
    name: 'Amber Compact',
    uppercaseTitle: 'AMBER COMPACT',
    categories: ['latest', 'compact'],
    categoryLabel: 'Latest · High-Density',
    subtitle: 'Warm amber high-density engineering layout maximizing content within one crisp A4 page.',
  },
  {
    id: 'slate-timeline',
    shortName: 'Slate Timeline',
    name: 'Slate Timeline',
    uppercaseTitle: 'SLATE TIMELINE',
    categories: ['simple'],
    categoryLabel: 'Simple · Timeline',
    subtitle: 'Single-column structure featuring clean vertical career milestone nodes and date markers.',
  },
  {
    id: 'pacific-split',
    shortName: 'Pacific Split',
    name: 'Pacific Split',
    uppercaseTitle: 'PACIFIC SPLIT',
    categories: ['pro', 'photo'],
    categoryLabel: 'Pro · Asymmetric',
    subtitle: 'Modern asymmetric split header with soft accent tone and structured multi-column sections.',
  },
  {
    id: 'berlin-modern',
    shortName: 'Berlin Modern',
    name: 'Berlin Modern',
    uppercaseTitle: 'BERLIN MODERN',
    categories: ['latest', 'photo'],
    categoryLabel: 'Latest · Contemporary',
    subtitle: 'Contemporary modernist design with architectural rule lines and clean profile rail.',
  },
  {
    id: 'vienna-classic',
    shortName: 'Vienna Classic',
    name: 'Vienna Classic',
    uppercaseTitle: 'VIENNA CLASSIC',
    categories: ['simple'],
    categoryLabel: 'Simple · Centered',
    subtitle: 'Timeless central masthead with refined double rules and balanced serif typography.',
  },
  {
    id: 'tokyo-minimal',
    shortName: 'Tokyo Minimal',
    name: 'Tokyo Minimal',
    uppercaseTitle: 'TOKYO MINIMAL',
    categories: ['latest', 'compact'],
    categoryLabel: 'Latest · Minimalist',
    subtitle: 'Ultra-clean minimalist whitespace, delicate divider borders, and compact skill chips.',
  },
  {
    id: 'oxford-academic',
    shortName: 'Oxford Academic',
    name: 'Oxford Academic',
    uppercaseTitle: 'OXFORD ACADEMIC',
    categories: ['pro'],
    categoryLabel: 'Pro · Scholarly',
    subtitle: 'Scholarly presentation highlighting education, publications, research grants, and peer reviews.',
  },
  {
    id: 'toronto-corporate',
    shortName: 'Toronto Corporate',
    name: 'Toronto Corporate',
    uppercaseTitle: 'TORONTO CORPORATE',
    categories: ['latest', 'photo'],
    categoryLabel: 'Latest · Corporate',
    subtitle: 'Executive two-column with solid right highlight column and clean contact strip.',
  },
  {
    id: 'dublin-tech',
    shortName: 'Dublin Tech',
    name: 'Dublin Tech',
    uppercaseTitle: 'DUBLIN TECH',
    categories: ['pro', 'compact'],
    categoryLabel: 'Pro · Engineering',
    subtitle: 'Developer-optimized sidebar layout with stack callouts, GitHub links, and clean project blocks.',
  },
  {
    id: 'stockholm-clean',
    shortName: 'Stockholm Clean',
    name: 'Stockholm Clean',
    uppercaseTitle: 'STOCKHOLM CLEAN',
    categories: ['simple', 'compact'],
    categoryLabel: 'Simple · Nordic',
    subtitle: 'Scandinavian architectural single column with airy line height and subtle divider lines.',
  },
];

export const TEMPLATE_CATEGORIES: Array<{ id: TemplateCategory; label: string }> = [
  { id: 'all', label: 'All Templates' },
  { id: 'simple', label: 'Simple' },
  { id: 'pro', label: 'Pro' },
  { id: 'latest', label: 'Latest' },
  { id: 'photo', label: 'Photo' },
  { id: 'compact', label: 'Compact' },
];

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education & Training',
  languages: 'Languages',
  skills: 'Core & Technical Skills',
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
  showHeaderBanner: boolean;
  accentColor: string;
  sectionOrder: SectionKey[];
  hintJobTitle: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: 'europe-visa',
    label: 'Global Career & Relocation',
    description: 'Clean sidebar layout with languages, personal details, and work history upfront.',
    template: 'classic-sidebar',
    showHeaderBanner: false,
    accentColor: '#0F4E77',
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
    hintJobTitle: 'Operations & Compliance Specialist',
  },
  {
    id: 'study-abroad',
    label: 'Academic & Research',
    description: 'Prioritizes degrees, research projects, publications, awards, and languages.',
    template: 'academic-research',
    showHeaderBanner: false,
    accentColor: '#89A377',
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
    showHeaderBanner: false,
    accentColor: '#0F4E77',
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
    description: 'Developer-focused Skill Matrix showcasing technical stack, digital skills, and GitHub projects.',
    template: 'it-skill-matrix',
    showHeaderBanner: false,
    accentColor: '#89A377',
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
    label: 'Operations & Hospitality',
    description: 'Highlights practical certifications, hands-on experience, languages, and availability.',
    template: 'skilled-hospitality',
    showHeaderBanner: false,
    accentColor: '#E7BD8B',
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
