import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  Copy,
  EyeOff,
  FileText,
  FolderGit2,
  GraduationCap,
  HeartHandshake,
  ImagePlus,
  Languages,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AwardItem,
  CVState,
  DIGITAL_SKILL_AREAS,
  EducationItem,
  ForeignLanguageItem,
  LANGUAGE_LEVELS,
  LanguageProficiencyLevel,
  PhotoFocus,
  PhotoShape,
  ProjectItem,
  PublicationItem,
  ReferenceItem,
  SkillItem,
  TemplateId,
  VolunteeringItem,
  WorkExperienceItem,
  CertificationItem,
} from '../../types/cv';
import { DEFAULT_PROFILE_PHOTO_URL, createId } from '../../store/cvState';
import { SummarySuggestion, buildCVWithJobCategory, getSummarySuggestionsForRole } from '../../utils/roleSuggestions';
import { RichTextField } from './RichTextField';
import { LiveTemplateThumbnail } from '../preview/LiveTemplateThumbnail';
import {
  JobCategorySelection,
  JobCategorySelector,
} from '../modals/JobCategoryDrawer';

export type EditorSectionId =
  | 'personal'
  | 'summary'
  | 'experience'
  | 'education'
  | 'languages'
  | 'skills'
  | 'extras';

interface FormEditorProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
  activeSection?: EditorSectionId;
  onSectionChange?: (section: EditorSectionId) => void;
  onSelectTemplate?: (templateId: TemplateId) => void;
  onOpenTemplateModal?: () => void;
  onOpenScanner?: () => void;
  onOpenSocialAutoPlace?: () => void;
  summaryPresets?: SummarySuggestion[];
  onToast?: (message: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2.5 text-sm text-[#2B207E] placeholder:text-[#748066] focus:border-[#6D428F] focus:outline-none focus:ring-2 focus:ring-[#2C7CA8]/20 transition-colors';

const LABEL_CLASS = 'block text-xs font-semibold text-[#544B7D] mb-1.5';

/**
 * Compresses an uploaded image file safely via offscreen canvas (max 480px)
 * so localStorage persistence stays well below browser storage quotas.
 */
async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  return copy;
}

const PRESET_LANGUAGES = [
  'English',
  'Bengali',
  'German',
  'French',
  'Spanish',
  'Arabic',
  'Italian',
  'Hindi',
];

const SIMPLE_PROFICIENCY_OPTIONS: Array<{ label: string; level: LanguageProficiencyLevel }> = [
  { label: 'Basic (A2)', level: 'A2' },
  { label: 'Intermediate (B1)', level: 'B1' },
  { label: 'Upper Int. (B2)', level: 'B2' },
  { label: 'Fluent (C1)', level: 'C1' },
  { label: 'Native (C2)', level: 'C2' },
];

// Dynamic 5-option summary suggestions are resolved via getSummarySuggestionsForRole(state.personal.jobTitle)

const JOB_TITLE_RESPONSIBILITY_MAP: Array<{
  title: string;
  category: string;
  responsibilities: string[];
}> = [
  {
    title: 'Proprietor / CEO — Operations & Management',
    category: 'Executive & Leadership',
    responsibilities: [
      'Directed overall strategic vision, operational excellence, and enterprise partner negotiations.',
      'Scaled annual business growth while leading high-performance multidisciplinary teams.',
      'Streamlined digital workflows, brand identity systems, and client delivery pipelines.',
      'Managed end-to-end client relations and strategic brand partnerships.'
    ]
  },
  {
    title: 'Senior Software & Cloud Engineer',
    category: 'Software & Engineering',
    responsibilities: [
      'Architected high-throughput microservices using TypeScript, Node.js, and AWS cloud services.',
      'Optimized database indexing and caching layers, reducing query latency by 45%.',
      'Instituted automated CI/CD deployment pipelines and comprehensive unit test suites.',
      'Mentored junior engineers on clean code architecture and secure coding practices.'
    ]
  },
  {
    title: 'Operations & Project Manager',
    category: 'Management & Operations',
    responsibilities: [
      'Managed end-to-end delivery of complex enterprise projects on time and within budget.',
      'Streamlined cross-departmental workflows, reducing operational friction and cycle times.',
      'Facilitated client alignment workshops and executive KPI reporting dashboards.',
      'Negotiated vendor contracts and resource allocation schedules.'
    ]
  },
  {
    title: 'Healthcare & Nursing Professional',
    category: 'Healthcare & Care',
    responsibilities: [
      'Provided compassionate patient-centered care adhering to strict clinical protocols.',
      'Maintained meticulous electronic health records (EHR) and shift handover reports.',
      'Trained junior nursing staff on emergency response procedures and hygiene compliance.',
      'Coordinated interdisciplinary treatment plans with physicians and specialists.'
    ]
  },
  {
    title: 'Certified Logistics & Technical Specialist',
    category: 'Trades & Logistics',
    responsibilities: [
      'Executed preventative maintenance, safety inspections, and heavy equipment calibration.',
      'Optimized warehouse inventory flows and freight scheduling for zero downtime.',
      'Adhered strictly to international occupational health and safety (OHS) regulations.',
      'Managed transport fleet logistics and driver route optimization.'
    ]
  }
];

function getSkillChipClass(_skillName: string, _index: number): string {
  return 'chip-muted';
}

const FEATURED_A4_TEMPLATES: Array<{
  id: TemplateId;
  label: string;
  tag: string;
}> = [
  { id: 'classic-clear', label: 'Classic Simple', tag: 'ATS Clean' },
  { id: 'modern-header', label: 'Modern Pro', tag: '2-Column' },
  { id: 'pro-executive', label: 'Compact Executive', tag: 'Executive' },
];

export const FormEditor: React.FC<FormEditorProps> = ({
  state,
  onChange,
  activeSection: controlledSection,
  onSectionChange,
  onSelectTemplate,
  onOpenTemplateModal,
  summaryPresets,
  onToast,
}) => {
  const [internalSection, setInternalSection] = useState<EditorSectionId>('personal');
  const activeSection = controlledSection ?? internalSection;
  const setActiveSection = (next: EditorSectionId) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };
  const [selectedCategoryLabel, setSelectedCategoryLabel] = useState<string>('');
  const [isJobTitleModalOpen, setIsJobTitleModalOpen] = useState(false);
  const [selectedJobMapItem, setSelectedJobMapItem] = useState(JOB_TITLE_RESPONSIBILITY_MAP[0]);
  const [checkedResponsibilities, setCheckedResponsibilities] = useState<Record<string, boolean>>({});
  const [summaryLangMode, setSummaryLangMode] = useState<'en' | 'bn'>('en');
  const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(null);
  const [hoveredSummaryId, setHoveredSummaryId] = useState<string | null>(null);
  const [showCustomSummaryBox, setShowCustomSummaryBox] = useState<boolean>(false);
  const [showBnSummary, setShowBnSummary] = useState(false);
  const [showBnExperience, setShowBnExperience] = useState(false);
  const [showBnSkills, setShowBnSkills] = useState(false);
  const [showQuickAddSkill, setShowQuickAddSkill] = useState(false);
  const [quickSkillInput, setQuickSkillInput] = useState('');
  const [showQuickAddLang, setShowQuickAddLang] = useState(false);
  const [newLanguageInput, setNewLanguageInput] = useState('');
  const [expandedAdvancedLangIds, setExpandedAdvancedLangIds] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillItem['category']>('digital');
  const [newSkillDomain, setNewSkillDomain] = useState(DIGITAL_SKILL_AREAS[0]);
  const [newSkillLevel, setNewSkillLevel] = useState(4);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handleSelectJobCategory = (selection: JobCategorySelection) => {
    setSelectedCategoryLabel(selection.label);
    onChange((prev) => buildCVWithJobCategory(prev, selection, createId));
    onToast?.(
      `Applied "${selection.label}" — Summary, Skills & Experience auto-filled cleanly.`
    );
  };

  const navItems: Array<{
    id: EditorSectionId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'personal', label: 'Personal', icon: <User className="w-3.5 h-3.5" /> },
    { id: 'summary', label: 'Summary', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'experience', label: 'Experience', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'education', label: 'Education', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'languages', label: 'Languages', icon: <Languages className="w-3.5 h-3.5" /> },
    { id: 'skills', label: 'Skills', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'extras', label: 'Extras', icon: <FolderGit2 className="w-3.5 h-3.5" /> },
  ];

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid PNG, JPG, or WebP image.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      onChange((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          photoDataUrl: dataUrl,
          photoRemoved: false,
          hidePhoto: false,
        },
      }));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to process photo.');
    } finally {
      e.target.value = '';
    }
  };

  const togglePresetLanguage = (langName: string) => {
    onChange((prev) => {
      const existing = prev.languages.foreignLanguages.find(
        (x) => x.name.trim().toLowerCase() === langName.toLowerCase()
      );
      if (existing) {
        return {
          ...prev,
          languages: {
            ...prev.languages,
            foreignLanguages: prev.languages.foreignLanguages.filter(
              (x) => x.id !== existing.id
            ),
          },
        };
      }
      const item: ForeignLanguageItem = {
        id: createId('lang'),
        name: langName,
        listening: 'B2',
        reading: 'B2',
        spokenInteraction: 'B2',
        spokenProduction: 'B2',
        writing: 'B2',
      };
      return {
        ...prev,
        languages: {
          ...prev.languages,
          foreignLanguages: [...prev.languages.foreignLanguages, item],
        },
      };
    });
  };

  const handleAddCustomLanguage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newLanguageInput.trim();
    if (!trimmed) return;
    const exists = state.languages.foreignLanguages.some(
      (x) => x.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setNewLanguageInput('');
      return;
    }
    const item: ForeignLanguageItem = {
      id: createId('lang'),
      name: trimmed,
      listening: 'B2',
      reading: 'B2',
      spokenInteraction: 'B2',
      spokenProduction: 'B2',
      writing: 'B2',
    };
    onChange((prev) => ({
      ...prev,
      languages: {
        ...prev.languages,
        foreignLanguages: [...prev.languages.foreignLanguages, item],
      },
    }));
    setNewLanguageInput('');
  };

  const setLanguageProficiency = (langId: string, lvl: LanguageProficiencyLevel) => {
    onChange((prev) => ({
      ...prev,
      languages: {
        ...prev.languages,
        foreignLanguages: prev.languages.foreignLanguages.map((x) =>
          x.id === langId
            ? {
                ...x,
                listening: lvl,
                reading: lvl,
                spokenInteraction: lvl,
                spokenProduction: lvl,
                writing: lvl,
              }
            : x
        ),
      },
    }));
  };

  const addExperience = () => {
    const item: WorkExperienceItem = {
      id: createId('exp'),
      jobTitle: '',
      employer: '',
      city: '',
      country: '',
      startDate: '',
      endDate: '',
      isPresent: false,
      highlights: '',
    };
    onChange((prev) => ({ ...prev, experience: [item, ...prev.experience] }));
  };

  const addEducation = () => {
    const item: EducationItem = {
      id: createId('edu'),
      degree: '',
      institution: '',
      location: '',
      startDate: '',
      endDate: '',
      isOngoing: false,
      grade: '',
      highlights: '',
    };
    onChange((prev) => ({ ...prev, education: [item, ...prev.education] }));
  };

  const addLanguage = () => {
    const item: ForeignLanguageItem = {
      id: createId('lang'),
      name: '',
      listening: 'B2',
      reading: 'B2',
      spokenInteraction: 'B1',
      spokenProduction: 'B1',
      writing: 'B1',
    };
    onChange((prev) => ({
      ...prev,
      languages: {
        ...prev.languages,
        foreignLanguages: [...prev.languages.foreignLanguages, item],
      },
    }));
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    const item: SkillItem = {
      id: createId('sk'),
      name: trimmed,
      category: newSkillCategory,
      skillDomain: newSkillCategory === 'digital' ? newSkillDomain : undefined,
      level: newSkillLevel,
    };
    onChange((prev) => ({ ...prev, skills: [...prev.skills, item] }));
    setNewSkillName('');
  };

  const addProject = () => {
    const item: ProjectItem = {
      id: createId('proj'),
      name: '',
      role: '',
      period: '',
      link: '',
      description: '',
    };
    onChange((prev) => ({ ...prev, projects: [item, ...prev.projects] }));
  };

  const addCertification = () => {
    const item: CertificationItem = {
      id: createId('cert'),
      name: '',
      issuer: '',
      date: '',
      credentialId: '',
    };
    onChange((prev) => ({ ...prev, certifications: [item, ...prev.certifications] }));
  };

  const addAward = () => {
    const item: AwardItem = {
      id: createId('awd'),
      title: '',
      issuer: '',
      date: '',
      description: '',
    };
    onChange((prev) => ({ ...prev, awards: [item, ...prev.awards] }));
  };

  const addPublication = () => {
    const item: PublicationItem = {
      id: createId('pub'),
      title: '',
      venue: '',
      date: '',
      link: '',
      summary: '',
    };
    onChange((prev) => ({
      ...prev,
      publications: [item, ...(prev.publications ?? [])],
    }));
  };

  const addVolunteering = () => {
    const item: VolunteeringItem = {
      id: createId('vol'),
      role: '',
      organization: '',
      location: '',
      period: '',
      description: '',
    };
    onChange((prev) => ({
      ...prev,
      volunteering: [item, ...(prev.volunteering ?? [])],
    }));
  };

  const addReference = () => {
    const item: ReferenceItem = {
      id: createId('ref'),
      name: '',
      roleAndOrg: '',
      contact: '',
    };
    onChange((prev) => ({
      ...prev,
      settings: { ...prev.settings, referencesAvailableOnRequest: false },
      references: [...prev.references, item],
    }));
  };

  return (
    <div className="flex flex-col h-full">
      {/* Light-Olive Single-Row Section Switcher */}
      <div className="border-b border-[var(--border-warm)] bg-gradient-to-b from-[#F2ECF8] to-[#F3F4EB] px-4 py-2">
        <div className="overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 min-w-max">
            {navItems.map((tab) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'btn-mb-matcha'
                      : 'text-[#544B7D] border border-transparent hover:bg-white/45 hover:text-[#2B207E]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section Editor Content */}
      <div className="flex-1 overflow-y-auto workspace-scroll p-4 sm:p-5 space-y-4">
        {/* ==================== 1. BENTO CONTROL STUDIO (MODULES 1–4 + PHOTO & CONTACT) ==================== */}
        {activeSection === 'personal' && (
          <div className="space-y-4">
            {/* Tactile Reverse-Gradient AI Resume Agent Pill */}
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('bento-ai-suggestions');
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="raycast-pill w-full rounded-full px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer group"
            >
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2B207E] min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[#6D428F] shrink-0" />
                <span className="truncate">
                  <strong className="text-[#6D428F]">AI Resume Agent</strong>
                  <span className="text-[#748066] mx-1.5">&bull;</span>
                  <span>
                    5 tailored suggestions generated for{' '}
                    {(state.personal.jobTitle || '').trim()
                      ? state.personal.jobTitle.trim()
                      : 'your profile'}
                  </span>
                </span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6D428F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
            </button>

            {/* MODULE 1: IDENTITY & ROLE */}
            <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-baseline gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#6D428F]">
                    01.
                  </span>
                  <h2 className="font-editorial text-base sm:text-lg font-semibold text-[#2B207E]">
                    Identity &amp; Role
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsJobTitleModalOpen(true);
                    const initialChecks: Record<string, boolean> = {};
                    selectedJobMapItem.responsibilities.forEach((_, i) => {
                      initialChecks[i] = true;
                    });
                    setCheckedResponsibilities(initialChecks);
                  }}
                  className="btn-mb-matcha h-8 pl-3 pr-1 rounded-[10px] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Role Bullets</span>
                  <span className="chevron-pill h-6 w-6 rounded-[7px] inline-flex items-center justify-center shrink-0">
                    <ChevronDown className="w-3.5 h-3.5 text-[#2B207E]" />
                  </span>
                </button>
              </div>

              <div>
                <label className={LABEL_CLASS} htmlFor="cv-fullname">
                  Full Name
                </label>
                <input
                  id="cv-fullname"
                  type="text"
                  value={state.personal.fullName}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, fullName: e.target.value },
                    }))
                  }
                  placeholder="SHIKKAT HOSSAIN SHUVO"
                  className={`${INPUT_CLASS} font-bold tracking-wide`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS} htmlFor="cv-role-dropdown">
                  Role Preset Dropdown
                </label>
                <div className="relative flex items-center">
                  <select
                    id="cv-role-dropdown"
                    value={
                      JOB_TITLE_RESPONSIBILITY_MAP.some((r) => r.title === state.personal.jobTitle)
                        ? state.personal.jobTitle
                        : '__custom__'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') return;
                      const found = JOB_TITLE_RESPONSIBILITY_MAP.find((r) => r.title === val);
                      if (found) setSelectedJobMapItem(found);
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, jobTitle: val },
                      }));
                      onToast?.(`Active role updated: ${val}`);
                    }}
                    className={`${INPUT_CLASS} appearance-none h-[42px] py-0 pr-10 font-semibold cursor-pointer`}
                  >
                    {JOB_TITLE_RESPONSIBILITY_MAP.map((role) => (
                      <option key={role.title} value={role.title} className="bg-[#FCFBF5] text-[#2B207E]">
                        {role.title}
                      </option>
                    ))}
                    {!JOB_TITLE_RESPONSIBILITY_MAP.some((r) => r.title === state.personal.jobTitle) && (
                      <option value="__custom__" className="bg-[#FCFBF5] text-[#2B207E]">
                        {state.personal.jobTitle || 'Custom Headline'}
                      </option>
                    )}
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none chevron-pill absolute right-1.5 h-7 w-7 rounded-lg inline-flex items-center justify-center"
                  >
                    <ChevronDown className="w-4 h-4 text-[#2B207E]" />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="cv-jobtitle">
                    Custom Headline
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="cv-jobtitle"
                      type="text"
                      value={state.personal.jobTitle}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          personal: { ...prev.personal, jobTitle: e.target.value },
                        }))
                      }
                      placeholder="Proprietor / CEO — Operations & Management"
                      className={`${INPUT_CLASS} h-[42px] py-0 pr-10 font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsJobTitleModalOpen(true);
                        const initialChecks: Record<string, boolean> = {};
                        selectedJobMapItem.responsibilities.forEach((_, i) => {
                          initialChecks[i] = true;
                        });
                        setCheckedResponsibilities(initialChecks);
                      }}
                      className="chevron-pill absolute right-1.5 h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer"
                      title="Open Job Titles & Responsibilities Drawer"
                    >
                      <ChevronDown className="w-4 h-4 text-[#2B207E]" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Job Category Auto-Fill</label>
                  <JobCategorySelector
                    compact
                    selectedLabel={selectedCategoryLabel || state.personal.jobTitle}
                    onSelect={handleSelectJobCategory}
                  />
                </div>
              </div>
            </div>

            {/* MODULE 2: 5 AI SUGGESTIONS */}
            <div
              id="bento-ai-suggestions"
              className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-baseline gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#734A22]">
                    02.
                  </span>
                  <h2 className="font-editorial text-base sm:text-lg font-semibold text-[#2B207E]">
                    5 AI Summary Suggestions
                  </h2>
                </div>

                {/* Tactile EN | বাংলা Segmented Toggle */}
                <div
                  role="group"
                  aria-label="Toggle summary language helper"
                  className="ef-subplate-gray inline-flex items-center gap-[2px] p-[3px] rounded-[12px]"
                >
                  <button
                    type="button"
                    onClick={() => setSummaryLangMode('en')}
                    aria-pressed={summaryLangMode === 'en'}
                    className={`h-7 px-3 rounded-[9px] text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      summaryLangMode === 'en'
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] hover:text-[#2B207E]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryLangMode('bn')}
                    aria-pressed={summaryLangMode === 'bn'}
                    className={`h-7 px-3 rounded-[9px] text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      summaryLangMode === 'bn'
                        ? 'btn-mb-matcha'
                        : 'text-[#544B7D] hover:text-[#2B207E]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {getSummarySuggestionsForRole(state.personal.jobTitle, summaryPresets).map((choice, idx) => {
                  const isApplied =
                    state.summary.trim() === choice.en.trim() ||
                    (!state.summary.trim() && idx === 0);
                  const isExpanded =
                    isApplied || expandedSummaryId === choice.id || hoveredSummaryId === choice.id;
                  return (
                    <div
                      key={choice.id}
                      onMouseEnter={() => setHoveredSummaryId(choice.id)}
                      onMouseLeave={() =>
                        setHoveredSummaryId((prev) => (prev === choice.id ? null : prev))
                      }
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                        e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
                      }}
                      onClick={() => {
                        onChange((prev) => ({ ...prev, summary: choice.en }));
                        setExpandedSummaryId(choice.id);
                        onToast?.(`Applied Summary: ${choice.title}`);
                      }}
                      role="radio"
                      aria-checked={isApplied}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onChange((prev) => ({ ...prev, summary: choice.en }));
                          setExpandedSummaryId(choice.id);
                          onToast?.(`Applied Summary: ${choice.title}`);
                        }
                      }}
                      className={`ai-summary-card rounded-[15px] border cursor-pointer ${
                        isApplied
                          ? 'ai-summary-card-active p-4'
                          : 'px-3.5 py-3'
                      }`}
                    >
                      <div className="relative z-10 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {/* Tactile Radio Indicator */}
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isApplied
                                ? 'border-[#6D428F] bg-[#DCE8CC]'
                                : 'border-[#8D997D] bg-[#FCFBF5]'
                            }`}
                          >
                            {isApplied && (
                              <span className="w-2 h-2 rounded-full bg-[#6D428F]" />
                            )}
                          </span>
                          <span className="font-mono-tabular text-[11px] font-bold text-[#6D428F] shrink-0">
                            0{idx + 1}.
                          </span>
                          <span className="text-xs font-bold text-[#2B207E] truncate">
                            {choice.title}
                          </span>
                          <span className="hidden sm:inline text-[11px] text-[#544B7D] truncate">
                            &bull; {choice.angle}
                          </span>
                        </div>

                        {isApplied ? (
                          <span className="inline-flex items-center gap-1 rounded-[8px] bg-gradient-to-t from-[#C2CF9E] to-[#F2F5DC] border border-[#96A870] px-2 py-0.5 text-[10px] font-extrabold text-[#2B207E] shrink-0">
                            <Check className="w-3 h-3" />
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-[#734A22] shrink-0">
                            Click to Apply
                          </span>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="relative z-10 bn-reveal mt-2.5 pt-2.5 border-t border-[var(--border-warm)] space-y-1.5">
                          <p className="text-xs text-[#544B7D] leading-relaxed">
                            {choice.en}
                          </p>
                          {summaryLangMode === 'bn' && (
                            <p className="text-[11px] font-medium text-[#2B207E] leading-relaxed pt-1.5 border-t border-[var(--border-warm)]">
                              <span className="font-bold text-[#6D428F] mr-1">বাংলা:</span>
                              {choice.bn}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-1 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setShowCustomSummaryBox((v) => !v)}
                  className="btn-mb-honey w-full h-10 rounded-[12px] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {showCustomSummaryBox ? 'Hide Custom Summary Editor' : '+ Customize Your Own'}
                  </span>
                </button>

                {showCustomSummaryBox && (
                  <div className="bn-reveal space-y-1.5">
                    <label className={LABEL_CLASS} htmlFor="bento-custom-summary">
                      Custom Career Summary
                    </label>
                    <textarea
                      id="bento-custom-summary"
                      rows={3}
                      value={state.summary}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, summary: e.target.value }))
                      }
                      placeholder="Write or refine your bespoke executive summary..."
                      className={`${INPUT_CLASS} leading-relaxed`}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* MODULE 3: CORE SKILLS & LANGUAGES (GRADIENT PILL CHIPS) */}
            <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-baseline gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#6D428F]">
                    03.
                  </span>
                  <h2 className="font-editorial text-base sm:text-lg font-semibold text-[#2B207E]">
                    Core Skills &amp; Languages
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickAddSkill((v) => !v)}
                  className="btn-mb-matcha h-8 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Skill</span>
                </button>
              </div>

              {/* Uniform Muted Skill Pill Chips */}
              <div className="flex flex-wrap gap-2">
                {state.skills.map((skill, idx) => (
                  <span
                    key={skill.id}
                    className={`h-8 inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${getSkillChipClass(
                      skill.name,
                      idx
                    )}`}
                  >
                    <span>{skill.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          skills: prev.skills.filter((x) => x.id !== skill.id),
                        }))
                      }
                      className="text-[#544B7D] hover:text-[#2B207E] cursor-pointer"
                      aria-label={`Remove ${skill.name}`}
                      title={`Remove ${skill.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {showQuickAddSkill && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = quickSkillInput.trim();
                    if (!trimmed) return;
                    onChange((prev) => ({
                      ...prev,
                      skills: [
                        ...prev.skills,
                        { id: createId('sk'), name: trimmed, category: 'technical', level: 5 },
                      ],
                    }));
                    setQuickSkillInput('');
                    setShowQuickAddSkill(false);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={quickSkillInput}
                    onChange={(e) => setQuickSkillInput(e.target.value)}
                    placeholder="Add skill (e.g. Strategic Planning)..."
                    className="flex-1 h-9 rounded-xl border border-[var(--border-warm)] ef-input px-3 text-xs focus:outline-none focus:border-[#6D428F]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="btn-mb-lemon h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              )}

              {/* Languages Row */}
              <div className="pt-3 border-t border-[var(--border-warm)] space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#544B7D]">
                  Languages
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(state.languages.motherTongues || 'Bengali')
                    .split(',')
                    .map((m) => m.trim())
                    .filter(Boolean)
                    .map((nativeLang) => (
                      <span
                        key={nativeLang}
                        className="chip-muted h-8 inline-flex items-center rounded-full px-3 text-xs font-semibold"
                      >
                        {nativeLang} (Native)
                      </span>
                    ))}

                  {state.languages.foreignLanguages.map((lang) => (
                    <span
                      key={lang.id}
                      className="chip-muted h-8 inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-semibold"
                    >
                      <span>
                        {lang.name}{' '}
                        {lang.spokenInteraction === 'C2'
                          ? '(Native)'
                          : lang.spokenInteraction === 'C1'
                          ? '(Fluent)'
                          : `(${lang.spokenInteraction})`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            languages: {
                              ...prev.languages,
                              foreignLanguages: prev.languages.foreignLanguages.filter(
                                (x) => x.id !== lang.id
                              ),
                            },
                          }))
                        }
                        className="text-[#544B7D] hover:text-[#2B207E] cursor-pointer"
                        aria-label={`Remove ${lang.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  <button
                    type="button"
                    onClick={() => setShowQuickAddLang((v) => !v)}
                    className="btn-mb-matcha h-8 inline-flex items-center gap-1 rounded-full px-3.5 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {showQuickAddLang && (
                  <form
                    onSubmit={(e) => {
                      handleAddCustomLanguage(e);
                      setShowQuickAddLang(false);
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={newLanguageInput}
                      onChange={(e) => setNewLanguageInput(e.target.value)}
                      placeholder="Add language (e.g. German, French, Arabic)..."
                      className="flex-1 h-9 rounded-xl border border-[var(--border-warm)] ef-input px-3 text-xs focus:outline-none focus:border-[#6D428F]"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="btn-mb-lemon h-9 px-3.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Save
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* MODULE 4: FLOWCV TEMPLATE DRAWER (3 TRUE-TO-SCALE MINI A4 THUMBNAILS) */}
            <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-baseline gap-2">
                    <span className="font-mono-tabular text-xs font-bold text-[#734A22]">
                      04.
                    </span>
                    <h2 className="font-editorial text-base sm:text-lg font-semibold text-[#2B207E]">
                      FlowCV Template Drawer
                    </h2>
                  </div>
                  <p className="text-[11px] text-[#544B7D] mt-0.5">
                    Click any true-to-scale A4 layout to update the right stage live
                  </p>
                </div>
                {onOpenTemplateModal && (
                  <button
                    type="button"
                    onClick={onOpenTemplateModal}
                    className="btn-mb-lemon h-8 px-3 rounded-[9px] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    All 32 Layouts
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                {FEATURED_A4_TEMPLATES.map((tpl) => {
                  const isActive = state.settings.template === tpl.id;
                  return (
                    <div key={tpl.id} className="flex flex-col min-w-0">
                      <div className="a4-stack-card">
                        <button
                          type="button"
                          onClick={() => {
                            if (onSelectTemplate) {
                              onSelectTemplate(tpl.id);
                            } else {
                              onChange((prev) => ({
                                ...prev,
                                settings: { ...prev.settings, template: tpl.id },
                              }));
                            }
                          }}
                          aria-pressed={isActive}
                          aria-label={tpl.label}
                          className={`w-full overflow-hidden rounded-[2px] border p-0 bg-white cursor-pointer transition-colors duration-150 ${
                            isActive
                              ? 'border-[#6D428F] ring-2 ring-[#6D428F]/45'
                              : 'border-[#2B207E]/18 hover:border-[#6D428F]/65'
                          }`}
                        >
                          <LiveTemplateThumbnail templateId={tpl.id} state={state} flush />
                        </button>
                      </div>
                      <span
                        className={`mt-2 block w-full text-center text-[11px] font-bold whitespace-nowrap overflow-hidden text-ellipsis ${
                          isActive ? 'text-[#6D428F]' : 'text-[#2B207E]'
                        }`}
                      >
                        {tpl.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Profile Photo Control */}
            <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative shrink-0">
                  {state.personal.photoDataUrl ? (
                    <div
                      className={`w-20 h-20 overflow-hidden border border-[var(--border-warm)] bg-[#EEF2E4] ${
                        state.personal.photoShape === 'circle'
                          ? 'rounded-full'
                          : state.personal.photoShape === 'square'
                          ? 'rounded-none'
                          : 'rounded-lg'
                      } ${state.personal.hidePhoto ? 'opacity-40 grayscale' : ''}`}
                    >
                      <img
                        src={state.personal.photoDataUrl}
                        alt="Profile preview"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${
                          state.personal.photoFocus === 'bottom'
                            ? 'object-bottom'
                            : state.personal.photoFocus === 'center'
                            ? 'object-center'
                            : 'object-top'
                        }`}
                        style={
                          (state.personal.photoZoom ?? 1) > 1
                            ? {
                                transform: `scale(${state.personal.photoZoom})`,
                                transformOrigin:
                                  state.personal.photoFocus === 'top'
                                    ? 'top center'
                                    : state.personal.photoFocus === 'bottom'
                                    ? 'bottom center'
                                    : 'center center',
                              }
                            : undefined
                        }
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-lg border border-dashed border-[var(--border-warm)] bg-[#FFFFF6] flex flex-col items-center justify-center text-[#544B7D] text-[11px]">
                      <ImagePlus className="w-5 h-5 mb-0.5 text-[#544B7D]" />
                      No photo
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-[200px] space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="btn-mb-lemon inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {state.personal.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}
                    </button>
                    {state.personal.photoDataUrl !== DEFAULT_PROFILE_PHOTO_URL && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              photoDataUrl: DEFAULT_PROFILE_PHOTO_URL,
                              photoZoom: 1,
                              photoFocus: 'top',
                              hidePhoto: false,
                              photoRemoved: false,
                            },
                          }))
                        }
                        className="btn-mb-slate inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Use Default Photo
                      </button>
                    )}
                    {state.personal.photoDataUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, hidePhoto: !prev.personal.hidePhoto },
                            }))
                          }
                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer ${
                            state.personal.hidePhoto
                              ? 'btn-mb-honey'
                              : 'btn-mb-slate'
                          }`}
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          {state.personal.hidePhoto ? 'Photo Hidden' : 'Hide on CV'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              personal: {
                                ...prev.personal,
                                photoDataUrl: '',
                                photoZoom: 1,
                                hidePhoto: false,
                                photoRemoved: true,
                              },
                            }))
                          }
                          className="btn-mb-slate inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </>
                    )}
                  </div>

                  {state.personal.photoDataUrl && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1 text-xs">
                          <span className="text-[#544B7D] mr-1">Shape:</span>
                          {(['rounded', 'square', 'circle'] as PhotoShape[]).map((shape) => (
                            <button
                              key={shape}
                              type="button"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, photoShape: shape },
                                }))
                              }
                              className={`px-2 py-1 rounded text-xs font-semibold capitalize cursor-pointer transition-colors ${
                                state.personal.photoShape === shape
                                  ? 'btn-mb-matcha'
                                  : 'bg-[#FFFFF6] text-[#544B7D] border border-[var(--border-warm)] hover:text-[#2B207E]'
                              }`}
                            >
                              {shape}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1 text-xs">
                          <span className="text-[#544B7D] mr-1">Crop Fit:</span>
                          {(['top', 'center', 'bottom'] as PhotoFocus[]).map((focus) => (
                            <button
                              key={focus}
                              type="button"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, photoFocus: focus },
                                }))
                              }
                              className={`px-2 py-1 rounded text-xs font-semibold capitalize cursor-pointer transition-colors ${
                                state.personal.photoFocus === focus
                                  ? 'btn-mb-matcha'
                                  : 'bg-[#FFFFF6] text-[#544B7D] border border-[var(--border-warm)] hover:text-[#2B207E]'
                              }`}
                            >
                              {focus}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Photo Zoom Framing Control */}
                      <div className="flex items-center gap-2.5 text-xs">
                        <label htmlFor="cv-photo-zoom" className="text-[#544B7D] whitespace-nowrap">
                          Zoom:
                        </label>
                        <input
                          id="cv-photo-zoom"
                          type="range"
                          min={1}
                          max={1.8}
                          step={0.05}
                          value={state.personal.photoZoom ?? 1}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: {
                                ...prev.personal,
                                photoZoom: parseFloat(e.target.value),
                              },
                            }))
                          }
                          className="w-32 accent-[#0F4E77] cursor-pointer"
                        />
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#2B207E]">
                          {Math.round((state.personal.photoZoom ?? 1) * 100)}%
                        </span>
                      </div>
                    </div>
                  )}

                  {photoError && <p className="text-xs text-red-700">{photoError}</p>}
                </div>
              </div>
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-email">
                  Email Address
                </label>
                <input
                  id="cv-email"
                  type="email"
                  value={state.personal.email}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, email: e.target.value },
                    }))
                  }
                  placeholder="name@domain.eu"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-phone">
                  Phone Number
                </label>
                <input
                  id="cv-phone"
                  type="tel"
                  value={state.personal.phone}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, phone: e.target.value },
                    }))
                  }
                  placeholder="+49 89 4120 8834"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS} htmlFor="cv-address">
                  Street Address (Optional)
                </label>
                <input
                  id="cv-address"
                  type="text"
                  value={state.personal.address}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, address: e.target.value },
                    }))
                  }
                  placeholder="Leopoldstrasse 114"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-city">
                  City
                </label>
                <input
                  id="cv-city"
                  type="text"
                  value={state.personal.city}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, city: e.target.value },
                    }))
                  }
                  placeholder="Munich"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-country">
                  Country
                </label>
                <input
                  id="cv-country"
                  type="text"
                  value={state.personal.country}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, country: e.target.value },
                    }))
                  }
                  placeholder="Germany"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-dob">
                  Date of Birth
                </label>
                <input
                  id="cv-dob"
                  type="date"
                  value={state.personal.dateOfBirth}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, dateOfBirth: e.target.value },
                    }))
                  }
                  className={`${INPUT_CLASS} font-mono-tabular`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-nationality">
                  Nationality
                </label>
                <input
                  id="cv-nationality"
                  type="text"
                  value={state.personal.nationality}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, nationality: e.target.value },
                    }))
                  }
                  placeholder="e.g. Swedish / German"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-linkedin">
                  LinkedIn Profile
                </label>
                <input
                  id="cv-linkedin"
                  type="text"
                  value={state.personal.linkedin}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, linkedin: e.target.value },
                    }))
                  }
                  placeholder="linkedin.com/in/your-name"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-website">
                  Portfolio / Website
                </label>
                <input
                  id="cv-website"
                  type="text"
                  value={state.personal.website}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, website: e.target.value },
                    }))
                  }
                  placeholder="yourportfolio.eu"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-github">
                  GitHub Profile
                </label>
                <input
                  id="cv-github"
                  type="text"
                  value={state.personal.github}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, github: e.target.value },
                    }))
                  }
                  placeholder="github.com/username"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-behance">
                  Behance / Dribbble (Optional)
                </label>
                <input
                  id="cv-behance"
                  type="text"
                  value={state.personal.behance}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, behance: e.target.value },
                    }))
                  }
                  placeholder="behance.net/username"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-twitter">
                  X / Twitter (Optional)
                </label>
                <input
                  id="cv-twitter"
                  type="text"
                  value={state.personal.twitter}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, twitter: e.target.value },
                    }))
                  }
                  placeholder="x.com/handle"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-availability">
                  Availability / Notice Period
                </label>
                <input
                  id="cv-availability"
                  type="text"
                  value={state.personal.availability}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, availability: e.target.value },
                    }))
                  }
                  placeholder="e.g. Immediate / 1 Month Notice"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#4A5568]" htmlFor="cv-gender">
                    Gender (Optional)
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#0E7C86] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.personal.showGenderOnCV}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          personal: { ...prev.personal, showGenderOnCV: e.target.checked },
                        }))
                      }
                      className="accent-[#25B9C5]"
                    />
                    Show on CV
                  </label>
                </div>
                <input
                  id="cv-gender"
                  type="text"
                  value={state.personal.gender}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, gender: e.target.value },
                    }))
                  }
                  placeholder="e.g. Female / Male / Non-binary"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Optional ID / Passport Reference (Privacy-Gated) */}
            <div className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold ef-ink">
                    <ShieldCheck className="w-3.5 h-3.5 ef-ink-amber" />
                    Identity Document Reference (Optional)
                  </div>
                  <p className="text-[11px] ef-ink-muted mt-0.5">
                    Hidden from your CV by default for privacy. Enable only when an employer or
                    application form requests it.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold ef-ink-amber cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={state.personal.showDocumentNumberOnCV}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: {
                          ...prev.personal,
                          showDocumentNumberOnCV: e.target.checked,
                        },
                      }))
                    }
                    className="accent-[#92400E]"
                  />
                  Show on CV
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="cv-doc-type">
                    Document Type
                  </label>
                  <div className="relative flex items-center">
                    <select
                      id="cv-doc-type"
                      value={state.personal.documentType}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          personal: {
                            ...prev.personal,
                            documentType: e.target.value as 'Passport' | 'NID',
                          },
                        }))
                      }
                      className={`${INPUT_CLASS} appearance-none h-[42px] py-0 pr-10 cursor-pointer`}
                    >
                      <option value="Passport">Passport</option>
                      <option value="NID">National ID (NID)</option>
                    </select>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none chevron-pill absolute right-1.5 h-7 w-7 rounded-lg inline-flex items-center justify-center"
                    >
                      <ChevronDown className="w-4 h-4 text-[#2B207E]" />
                    </span>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS} htmlFor="cv-doc-number">
                    Document Number
                  </label>
                  <input
                    id="cv-doc-number"
                    type="text"
                    value={state.personal.documentNumber}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, documentNumber: e.target.value },
                      }))
                    }
                    placeholder="Auto-filled via Scan NID / Passport or enter manually"
                    className={`${INPUT_CLASS} font-mono-tabular`}
                  />
                </div>
              </div>
            </div>

            {/* Clean Language Options */}
            <div className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3.5 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold ef-ink">
                    Language Options
                  </span>
                  <p className="text-[11px] ef-ink-muted">
                    Set your native language and quick-select spoken languages with proficiency levels.
                  </p>
                </div>
                {state.languages.foreignLanguages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveSection('languages')}
                    className="text-xs font-bold ef-ink-amber hover:underline cursor-pointer"
                  >
                    Full View
                  </button>
                )}
              </div>

              <div>
                <label className={LABEL_CLASS} htmlFor="cv-personal-mother-tongue">
                  Mother Tongue(s)
                </label>
                <input
                  id="cv-personal-mother-tongue"
                  type="text"
                  value={state.languages.motherTongues}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      languages: { ...prev.languages, motherTongues: e.target.value },
                    }))
                  }
                  placeholder="e.g. Bengali, English"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="text-[11px] font-semibold ef-ink-slate mb-1.5">
                  Quick Add Languages
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_LANGUAGES.map((langName) => {
                    const selected = state.languages.foreignLanguages.some(
                      (x) => x.name.trim().toLowerCase() === langName.toLowerCase()
                    );
                    return (
                      <button
                        key={langName}
                        type="button"
                        onClick={() => togglePresetLanguage(langName)}
                        className={`btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          selected
                            ? 'bg-[#DCEFFB] text-[#1C1917] border-[#60A5FA]'
                            : 'ef-subtle ef-ink-slate border-[#DCD3E8] hover:border-[#92400E]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-[#1C1917]" />}
                        <span>{langName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLanguageInput}
                  onChange={(e) => setNewLanguageInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomLanguage();
                    }
                  }}
                  placeholder="Add custom language (e.g. Portuguese, Japanese)..."
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => handleAddCustomLanguage()}
                  className="h-10 inline-flex items-center gap-1 rounded-xl border border-[#F2C96B] bg-[#FFE8B3] px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#ffdf94] shadow-[0_2px_4px_rgba(15,23,42,0.1)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {state.languages.foreignLanguages.length > 0 && (
                <div className="space-y-2 pt-1">
                  {state.languages.foreignLanguages.map((lang) => (
                    <div
                      key={lang.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A] truncate">
                          {lang.name || 'Unnamed Language'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              languages: {
                                ...prev.languages,
                                foreignLanguages: prev.languages.foreignLanguages.filter(
                                  (x) => x.id !== lang.id
                                ),
                              },
                            }))
                          }
                          className="p-1 rounded hover:bg-red-50 text-[#64748B] hover:text-red-600 cursor-pointer"
                          title="Remove language"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {SIMPLE_PROFICIENCY_OPTIONS.map((opt) => {
                          const active = lang.spokenInteraction === opt.level;
                          return (
                            <button
                              key={opt.level}
                              type="button"
                              onClick={() => setLanguageProficiency(lang.id, opt.level)}
                              className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#E8EBCB] text-[#0F172A] border-[#9EB270] shadow-[0_1px_3px_rgba(15,23,42,0.1)]'
                                  : 'bg-white text-[#475569] border-[#CBD5E1] hover:text-[#0F172A]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== 2. PROFESSIONAL SUMMARY ==================== */}
        {activeSection === 'summary' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#2B207E]">
                  Professional Summary
                </h2>
                <p className="text-xs text-[#544B7D] mt-0.5">
                  Select from 5 curated suggestions or refine your career overview below.
                </p>
              </div>
              <div
                role="group"
                aria-label="Toggle summary language helper"
                className="ef-subplate-gray inline-flex items-center gap-[2px] p-[3px] rounded-[12px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSummaryLangMode('en');
                    setShowBnSummary(false);
                  }}
                  aria-pressed={summaryLangMode === 'en'}
                  className={`h-7 px-3 rounded-[9px] text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    summaryLangMode === 'en'
                      ? 'btn-mb-lemon'
                      : 'text-[#544B7D] hover:text-[#2B207E]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSummaryLangMode('bn');
                    setShowBnSummary(true);
                  }}
                  aria-pressed={summaryLangMode === 'bn'}
                  className={`h-7 px-3 rounded-[9px] text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    summaryLangMode === 'bn'
                      ? 'btn-mb-matcha'
                      : 'text-[#544B7D] hover:text-[#2B207E]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>

            {showBnSummary && (
              <div className="bn-reveal ef-subplate-mint rounded-2xl p-3.5 space-y-1">
                <div className="text-xs font-bold text-[#2B207E]">
                  বাংলা অর্থ ও নির্দেশিকা
                </div>
                <p className="text-xs text-[#544B7D] leading-relaxed">
                  পেশাগত সারাংশ হলো আপনার সিভি-র প্রথম আকর্ষণ। নিচে দেওয়া ৫টি প্রস্তাবনা থেকে আপনার পেশার সাথে মানানসই সারাংশটি বেছে নিন বা নিজের মতো সম্পাদনা করুন।
                </p>
              </div>
            )}

            {/* 5 Role-Aware AI Summary Choices Quick-Pick Grid */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2B207E]">
                  5 AI Summary Suggestions
                </div>
                <span className="text-[11px] font-semibold text-[#6D428F]">
                  {state.personal.jobTitle.trim() || 'Role Tailored'}
                </span>
              </div>
              <div className="space-y-2">
                {getSummarySuggestionsForRole(state.personal.jobTitle, summaryPresets).map((choice, idx) => {
                  const isApplied =
                    state.summary.trim() === choice.en.trim() ||
                    (!state.summary.trim() && idx === 0);
                  const isExpanded = isApplied || expandedSummaryId === choice.id;
                  return (
                    <div
                      key={choice.id}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                        e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
                      }}
                      className={`ai-summary-card rounded-[14px] border ${
                        isApplied
                          ? 'ai-summary-card-active text-[#2B207E] p-4'
                          : 'px-3.5 py-2.5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isApplied) return;
                            setExpandedSummaryId((prev) =>
                              prev === choice.id ? null : choice.id
                            );
                          }}
                          className="flex-1 text-left flex items-center gap-2 min-w-0 cursor-pointer"
                        >
                          <span className="font-mono-tabular text-[11px] font-bold text-[#6D428F] shrink-0">
                            0{idx + 1}.
                          </span>
                          <span className="text-xs font-bold text-[#2B207E] truncate">
                            {choice.title}
                          </span>
                          <span className="hidden sm:inline text-[11px] text-[#544B7D] truncate">
                            · {choice.angle}
                          </span>
                        </button>

                        {isApplied ? (
                          <span className="inline-flex items-center gap-1 rounded-[8px] bg-gradient-to-t from-[#C2CF9E] to-[#F2F5DC] border border-[#96A870] px-2 py-0.5 text-[10px] font-extrabold text-[#2B207E] shrink-0">
                            <Check className="w-3 h-3" />
                            Active
                          </span>
                        ) : (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSummaryId((prev) =>
                                  prev === choice.id ? null : choice.id
                                )
                              }
                              className="text-[11px] font-medium text-[#544B7D] hover:text-[#2B207E] cursor-pointer"
                            >
                              {isExpanded ? 'Hide' : 'Read'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onChange((prev) => ({ ...prev, summary: choice.en }));
                                onToast?.(`Applied Summary: ${choice.title}`);
                              }}
                              className="btn-mb-slate rounded-[8px] px-2.5 py-0.5 text-[11px] font-bold cursor-pointer"
                            >
                              Use
                            </button>
                          </div>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="bn-reveal mt-2 pt-2 border-t border-[var(--border-warm)] space-y-1.5">
                          <p className="text-xs text-[#544B7D] leading-relaxed">
                            {choice.en}
                          </p>
                          {summaryLangMode === 'bn' && (
                            <p className="text-[11px] font-medium text-[#2B207E] leading-relaxed pt-1 border-t border-[var(--border-warm)]">
                              <span className="font-semibold text-[#6D428F] mr-1">বাংলা:</span>
                              {choice.bn}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <RichTextField
                id="cv-summary"
                label="Career Overview (supports Bold, Italic & Bullet lists)"
                rows={5}
                value={state.summary}
                onChange={(val) =>
                  onChange((prev) => ({ ...prev, summary: val }))
                }
                placeholder="Summarize your professional background, specializations, and target contribution..."
                helperRight={
                  <span className="text-[11px] text-[#64748B] font-mono-tabular">
                    {state.summary.trim()
                      ? `${state.summary.trim().split(/\s+/).length} words`
                      : '0 words'}
                  </span>
                }
              />
            </div>
          </div>
        )}

        {/* ==================== 3. WORK EXPERIENCE ==================== */}
        {activeSection === 'experience' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display text-base font-bold ef-ink">
                  Work Experience
                </h2>
                <p className="text-xs ef-ink-muted mt-0.5">
                  List positions in reverse chronological order. Enter each achievement on a new line.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBnExperience((prev) => !prev)}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#A7B86C] bg-[#E8EBCB] px-3 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#dfe4bc] cursor-pointer whitespace-nowrap"
                >
                  <Languages className="w-3.5 h-3.5 text-[#1C1917]" />
                  <span>{showBnExperience ? 'Hide BN 🇧🇩' : 'EN / BN Meaning 🇧🇩'}</span>
                </button>
                <button
                  type="button"
                  onClick={addExperience}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#D97706] bg-[#F5A000] px-3.5 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Role
                </button>
              </div>
            </div>

            {showBnExperience && (
              <div className="rounded-2xl border border-[#D4DAA8] bg-[#E8EBCB]/85 p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-[#3E461F]">
                  বাংলা অর্থ ও নির্দেশিকা (Bengali Meaning &amp; Guide):
                </div>
                <p className="text-xs text-[#3E461F] leading-relaxed">
                  কাজের অভিজ্ঞতা বা ওয়ার্ক এক্সপেরিয়েন্স আপনার পূর্ববর্তী চাকরি, দায়িত্ব এবং সফল অর্জনগুলো তুলে ধরে। প্রতি লাইনে একটি করে অর্জন (Achievement) যোগ করুন।
                </p>
              </div>
            )}

            {state.experience.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DCD3E8] ef-card p-8 text-center">
                <p className="text-sm font-medium ef-ink">No work experience added yet</p>
                <p className="text-xs ef-ink-muted mt-1">
                  Add full-time roles, internships, or research assistantships.
                </p>
                <button
                  type="button"
                  onClick={addExperience}
                  className="btn-tactile mt-4 inline-flex items-center gap-1.5 rounded-lg border-[#D97706] bg-[#F5A000] px-4 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Position
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {state.experience.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D6CEC2]">
                      <span className="text-xs font-semibold ef-ink truncate">
                        {item.jobTitle || item.employer || `Position ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              experience: moveItem(prev.experience, idx, -1),
                            }))
                          }
                          disabled={idx === 0}
                          className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#64748B] disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              experience: moveItem(prev.experience, idx, 1),
                            }))
                          }
                          disabled={idx === state.experience.length - 1}
                          className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#64748B] disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const copy = { ...item, id: createId('exp') };
                            onChange((prev) => {
                              const next = [...prev.experience];
                              next.splice(idx + 1, 0, copy);
                              return { ...prev, experience: next };
                            });
                          }}
                          className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#64748B] cursor-pointer"
                          title="Duplicate entry"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.filter((x) => x.id !== item.id),
                            }))
                          }
                          className="p-1.5 rounded hover:bg-red-50 text-[#64748B] hover:text-red-600 cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>Job Title</label>
                        <input
                          type="text"
                          value={item.jobTitle}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === item.id ? { ...x, jobTitle: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="e.g. Lead Product Engineer"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Employer / Organization</label>
                        <input
                          type="text"
                          value={item.employer}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === item.id ? { ...x, employer: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="e.g. Siemens Industrial Systems GmbH"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>City</label>
                        <input
                          type="text"
                          value={item.city}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === item.id ? { ...x, city: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Munich"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Country</label>
                        <input
                          type="text"
                          value={item.country}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === item.id ? { ...x, country: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Germany"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Start Date (MM/YYYY)</label>
                        <input
                          type="text"
                          value={item.startDate}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === item.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="03/2022"
                          className={`${INPUT_CLASS} font-mono-tabular`}
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-medium text-[#4A5568]">End Date</label>
                          <label className="inline-flex items-center gap-1.5 text-xs text-[#0E7C86] font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.isPresent}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  experience: prev.experience.map((x) =>
                                    x.id === item.id ? { ...x, isPresent: e.target.checked } : x
                                  ),
                                }))
                              }
                              className="accent-[#25B9C5]"
                            />
                            Present
                          </label>
                        </div>
                        <input
                          type="text"
                          disabled={item.isPresent}
                          value={item.isPresent ? 'Present' : item.endDate}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              experience: prev.experience.map((x) =>
                                x.id === item.id ? { ...x, endDate: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="02/2025"
                          className={`${INPUT_CLASS} font-mono-tabular disabled:bg-[#F4F6F8] disabled:text-[#64748B]`}
                        />
                      </div>
                    </div>

                    <RichTextField
                      label="Key Responsibilities & Achievements (Bold, Italic & Bullets)"
                      rows={4}
                      bulletMode
                      value={item.highlights}
                      onChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          experience: prev.experience.map((x) =>
                            x.id === item.id ? { ...x, highlights: val } : x
                          ),
                        }))
                      }
                      placeholder={'- Architected real-time telemetry system...\n- Reduced latency by **42%**...'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 4. EDUCATION & TRAINING ==================== */}
        {activeSection === 'education' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold ef-ink">
                  Education &amp; Training
                </h2>
                <p className="text-xs ef-ink-muted mt-0.5">
                  Include university degrees, academic diplomas, coursework, and exchange programs.
                </p>
              </div>
              <button
                type="button"
                onClick={addEducation}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#2B207E]/40 bg-[#FBD271] px-3.5 py-2 text-xs font-bold text-[#2B207E] hover:bg-[#F5C452] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Education
              </button>
            </div>

            {state.education.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DCD3E8] ef-card p-8 text-center">
                <p className="text-sm font-medium ef-ink">No education entries yet</p>
                <button
                  type="button"
                  onClick={addEducation}
                  className="btn-tactile mt-4 inline-flex items-center gap-1.5 rounded-lg border-[#D97706] bg-[#F5A000] px-4 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Degree or Qualification
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {state.education.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D6CEC2]">
                      <span className="text-xs font-semibold ef-ink truncate">
                        {item.degree || item.institution || `Qualification ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              education: moveItem(prev.education, idx, -1),
                            }))
                          }
                          disabled={idx === 0}
                          className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#64748B] disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              education: moveItem(prev.education, idx, 1),
                            }))
                          }
                          disabled={idx === state.education.length - 1}
                          className="p-1.5 rounded hover:bg-[#F4F6F8] text-[#64748B] disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.filter((x) => x.id !== item.id),
                            }))
                          }
                          className="p-1.5 rounded hover:bg-red-50 text-[#64748B] hover:text-red-600 cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Degree / Qualification / Diploma</label>
                        <input
                          type="text"
                          value={item.degree}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, degree: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="e.g. M.Sc. in Electrical Engineering"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Institution</label>
                        <input
                          type="text"
                          value={item.institution}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, institution: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="e.g. ETH Zurich"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Location</label>
                        <input
                          type="text"
                          value={item.location}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, location: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Zurich, Switzerland"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Start Date</label>
                        <input
                          type="text"
                          value={item.startDate}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="09/2016"
                          className={`${INPUT_CLASS} font-mono-tabular`}
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-medium text-[#4A5568]">End Date</label>
                          <label className="inline-flex items-center gap-1.5 text-xs text-[#0E7C86] font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.isOngoing}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  education: prev.education.map((x) =>
                                    x.id === item.id ? { ...x, isOngoing: e.target.checked } : x
                                  ),
                                }))
                              }
                              className="accent-[#25B9C5]"
                            />
                            Ongoing
                          </label>
                        </div>
                        <input
                          type="text"
                          disabled={item.isOngoing}
                          value={item.isOngoing ? 'Present' : item.endDate}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, endDate: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="06/2018"
                          className={`${INPUT_CLASS} font-mono-tabular disabled:bg-[#F4F6F8]`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>Final Grade / GPA (Optional)</label>
                        <input
                          type="text"
                          value={item.grade}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, grade: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="e.g. 3.85 / 4.00 or First Class Honors"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <RichTextField
                      label="Thesis, Key Coursework & Honors"
                      rows={3}
                      bulletMode
                      value={item.highlights}
                      onChange={(val) =>
                        onChange((prev) => ({
                          ...prev,
                          education: prev.education.map((x) =>
                            x.id === item.id ? { ...x, highlights: val } : x
                          ),
                        }))
                      }
                      placeholder="- Master Thesis title or relevant modules..."
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 5. LANGUAGES ==================== */}
        {activeSection === 'languages' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#2B207E]">
                  Language Options
                </h2>
                <p className="text-xs text-[#544B7D] mt-0.5">
                  Choose common languages or add custom ones with clean proficiency levels.
                </p>
              </div>
              <button
                type="button"
                onClick={addLanguage}
                className="btn-mb-lemon inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Language
              </button>
            </div>

            <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-4 space-y-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-mother-tongues">
                  Mother Tongue(s)
                </label>
                <input
                  id="cv-mother-tongues"
                  type="text"
                  value={state.languages.motherTongues}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      languages: { ...prev.languages, motherTongues: e.target.value },
                    }))
                  }
                  placeholder="e.g. Bengali, English"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-[#544B7D] mb-1.5">
                  Preset Languages
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_LANGUAGES.map((langName) => {
                    const selected = state.languages.foreignLanguages.some(
                      (x) => x.name.trim().toLowerCase() === langName.toLowerCase()
                    );
                    return (
                      <button
                        key={langName}
                        type="button"
                        onClick={() => togglePresetLanguage(langName)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'btn-mb-sea'
                            : 'btn-mb-slate'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                        <span>{langName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleAddCustomLanguage} className="flex gap-2">
                <input
                  type="text"
                  value={newLanguageInput}
                  onChange={(e) => setNewLanguageInput(e.target.value)}
                  placeholder="Type a custom language..."
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  className="btn-mb-lemon h-10 inline-flex items-center gap-1 rounded-xl px-3.5 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {state.languages.foreignLanguages.length === 0 ? (
              <div className="rounded-[18px] border border-dashed border-[var(--border-warm)] bento-plate p-6 text-center">
                <p className="text-sm font-medium text-[#2B207E]">No additional languages selected</p>
                <button
                  type="button"
                  onClick={addLanguage}
                  className="btn-mb-lemon mt-3 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Language
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {state.languages.foreignLanguages.map((lang) => {
                  const isAdvancedOpen = expandedAdvancedLangIds.includes(lang.id);
                  return (
                    <div
                      key={lang.id}
                      className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={lang.name}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              languages: {
                                ...prev.languages,
                                foreignLanguages: prev.languages.foreignLanguages.map((x) =>
                                  x.id === lang.id ? { ...x, name: e.target.value } : x
                                ),
                              },
                            }))
                          }
                          placeholder="Language (e.g. English, German, French)"
                          className={`${INPUT_CLASS} font-medium`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              languages: {
                                ...prev.languages,
                                foreignLanguages: prev.languages.foreignLanguages.filter(
                                  (x) => x.id !== lang.id
                                ),
                              },
                            }))
                          }
                          className="p-2 rounded-lg hover:bg-red-50 text-[#544B7D] hover:text-red-700 cursor-pointer shrink-0"
                          title="Remove language"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {SIMPLE_PROFICIENCY_OPTIONS.map((opt) => {
                            const active = lang.spokenInteraction === opt.level;
                            return (
                              <button
                                key={opt.level}
                                type="button"
                                onClick={() => setLanguageProficiency(lang.id, opt.level)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  active
                                    ? 'btn-mb-matcha'
                                    : 'btn-mb-slate'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAdvancedLangIds((prev) =>
                              prev.includes(lang.id)
                                ? prev.filter((id) => id !== lang.id)
                                : [...prev, lang.id]
                            )
                          }
                          className="text-[11px] font-semibold text-[#6D428F] hover:text-[#6D428F] cursor-pointer"
                        >
                          {isAdvancedOpen ? 'Hide Skill Breakdown' : 'Skill Breakdown'}
                        </button>
                      </div>

                      {isAdvancedOpen && (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[var(--border-warm)]">
                          {(
                            [
                              ['listening', 'Listening'],
                              ['reading', 'Reading'],
                              ['spokenInteraction', 'Spoken Inter.'],
                              ['spokenProduction', 'Spoken Prod.'],
                              ['writing', 'Writing'],
                            ] as const
                          ).map(([field, label]) => (
                            <div key={field}>
                              <label className="block text-[11px] font-medium text-[#544B7D] mb-1 truncate">
                                {label}
                              </label>
                              <div className="relative flex items-center">
                                <select
                                  value={lang[field]}
                                  onChange={(e) =>
                                    onChange((prev) => ({
                                      ...prev,
                                      languages: {
                                        ...prev.languages,
                                        foreignLanguages: prev.languages.foreignLanguages.map((x) =>
                                          x.id === lang.id
                                            ? { ...x, [field]: e.target.value as LanguageProficiencyLevel }
                                            : x
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-full appearance-none rounded-lg border border-[var(--border-warm)] ef-input pl-2 pr-7 py-1.5 font-mono-tabular text-xs font-semibold cursor-pointer focus:border-[#6D428F] focus:outline-none"
                                >
                                  {LANGUAGE_LEVELS.map((lvl) => (
                                    <option key={lvl} value={lvl} className="bg-[#FCFBF5] text-[#2B207E]">
                                      {lvl}
                                    </option>
                                  ))}
                                </select>
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none chevron-pill absolute right-1 h-5 w-5 rounded-[5px] inline-flex items-center justify-center"
                                >
                                  <ChevronDown className="w-3 h-3 text-[#2B207E]" />
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== 6. SKILLS (DIGITAL & CORE) ==================== */}
        {activeSection === 'skills' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display text-base font-bold ef-ink">
                  Core Skills &amp; Competencies
                </h2>
                <p className="text-xs ef-ink-muted mt-0.5">
                  Group competencies by digital areas, technical stack, and soft skills.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBnSkills((prev) => !prev)}
                className="btn-mb-matcha inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{showBnSkills ? 'Hide বাংলা' : 'বাংলা Guide'}</span>
              </button>
            </div>

            {showBnSkills && (
              <div className="ef-subplate-mint rounded-2xl p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-[#2B207E]">
                  বাংলা অর্থ ও নির্দেশিকা (Bengali Meaning &amp; Guide):
                </div>
                <p className="text-xs text-[#544B7D] leading-relaxed">
                  দক্ষতা বা স্কিলস অংশে আপনার প্রযুক্তিগত দক্ষতা (Technical Skills), ডিজিটাল দক্ষতা এবং ব্যক্তিগত গুণাবলী (Soft Skills) যুক্ত করতে পারেন।
                </p>
              </div>
            )}

            {/* Uniform Muted Chips Sub-Plate */}
            {state.skills.length > 0 && (
              <div className="ef-subplate-mint rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2B207E]">
                  Active Core Skills
                </div>
                <div className="flex flex-wrap gap-2">
                  {state.skills.map((skill, idx) => (
                    <span
                      key={skill.id}
                      className={`h-8 inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${getSkillChipClass(
                        skill.name,
                        idx
                      )}`}
                    >
                      <span>{skill.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            skills: prev.skills.filter((x) => x.id !== skill.id),
                          }))
                        }
                        className="text-[#544B7D] hover:text-[#2B207E] cursor-pointer"
                        aria-label={`Remove ${skill.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Add Skill Form */}
            <form
              onSubmit={addSkill}
              className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <div className="relative flex items-center">
                    <select
                      value={newSkillCategory}
                      onChange={(e) =>
                        setNewSkillCategory(e.target.value as SkillItem['category'])
                      }
                      className={`${INPUT_CLASS} appearance-none h-[42px] py-0 pr-10 cursor-pointer`}
                    >
                      <option value="digital">Digital Skills</option>
                      <option value="technical">Technical Skills</option>
                      <option value="soft">Organisational &amp; Soft Skills</option>
                    </select>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none chevron-pill absolute right-1.5 h-7 w-7 rounded-lg inline-flex items-center justify-center"
                    >
                      <ChevronDown className="w-4 h-4 text-[#2B207E]" />
                    </span>
                  </div>
                </div>

                {newSkillCategory === 'digital' ? (
                  <div>
                    <label className={LABEL_CLASS}>Digital Competency Area</label>
                    <div className="relative flex items-center">
                      <select
                        value={newSkillDomain}
                        onChange={(e) => setNewSkillDomain(e.target.value)}
                        className={`${INPUT_CLASS} appearance-none h-[42px] py-0 pr-10 cursor-pointer`}
                      >
                        {DIGITAL_SKILL_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none chevron-pill absolute right-1.5 h-7 w-7 rounded-lg inline-flex items-center justify-center"
                      >
                        <ChevronDown className="w-4 h-4 text-[#2B207E]" />
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className={LABEL_CLASS}>Proficiency Level (1–5)</label>
                    <div className="relative flex items-center">
                      <select
                        value={newSkillLevel}
                        onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                        className={`${INPUT_CLASS} appearance-none h-[42px] py-0 pr-10 font-mono-tabular cursor-pointer`}
                      >
                        <option value={5}>5 — Expert</option>
                        <option value={4}>4 — Advanced</option>
                        <option value={3}>3 — Proficient</option>
                        <option value={2}>2 — Intermediate</option>
                        <option value={1}>1 — Basic</option>
                      </select>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none chevron-pill absolute right-1.5 h-7 w-7 rounded-lg inline-flex items-center justify-center"
                      >
                        <ChevronDown className="w-4 h-4 text-[#2B207E]" />
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="Enter skill (e.g. TypeScript, Cloud Architecture, Agile Leadership)"
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border-[#D97706] bg-[#F5A000] px-4 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Skill
                </button>
              </div>
            </form>

            {/* Skill Groups List */}
            {(['digital', 'technical', 'soft'] as const).map((cat) => {
              const items = state.skills.filter((s) => s.category === cat);
              const heading =
                cat === 'digital'
                  ? 'Digital Skills'
                  : cat === 'technical'
                  ? 'Technical Skills'
                  : 'Organisational & Soft Skills';

              return (
                <div key={cat} className="rounded-xl border border-[#DCD3E8] ef-card p-4 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-xs font-bold ef-ink uppercase tracking-wide">
                      {heading}
                    </h3>
                    <span className="font-mono-tabular text-xs ef-ink-muted">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-[#544B7D]">No skills in this category yet.</p>
                  ) : (
                    <div className="divide-y divide-[#F1F5F9]">
                      {items.map((skill) => (
                        <div
                          key={skill.id}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-[#141B24] truncate">
                              {skill.name}
                            </div>
                            {skill.skillDomain && (
                              <div className="text-[11px] text-[#64748B]">
                                {skill.skillDomain}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((lvl) => (
                                <button
                                  key={lvl}
                                  type="button"
                                  onClick={() =>
                                    onChange((prev) => ({
                                      ...prev,
                                      skills: prev.skills.map((x) =>
                                        x.id === skill.id ? { ...x, level: lvl } : x
                                      ),
                                    }))
                                  }
                                  className={`w-4 h-2 rounded-xs transition-colors cursor-pointer ${
                                    lvl <= skill.level
                                      ? 'bg-[#25B9C5]'
                                      : 'bg-[#E2E8F0] hover:bg-[#CBD5E1]'
                                  }`}
                                  title={`Set proficiency to ${lvl}/5`}
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  skills: prev.skills.filter((x) => x.id !== skill.id),
                                }))
                              }
                              className="p-1 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Remove skill"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ==================== 7. PROJECTS, CERTIFICATIONS & REFERENCES ==================== */}
        {activeSection === 'extras' && (
          <div className="space-y-6">
            {/* Projects */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="w-4 h-4 text-[#0E7C86]" />
                  <h2 className="font-display text-sm font-bold text-[#141B24]">
                    Projects & Research
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addProject}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Project
                </button>
              </div>

              {state.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={proj.name}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          projects: prev.projects.map((x) =>
                            x.id === proj.id ? { ...x, name: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Project or Research Title"
                      className={`${INPUT_CLASS} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          projects: prev.projects.filter((x) => x.id !== proj.id),
                        }))
                      }
                      className="p-2 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={proj.role}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          projects: prev.projects.map((x) =>
                            x.id === proj.id ? { ...x, role: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Role / Context"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={proj.period}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          projects: prev.projects.map((x) =>
                            x.id === proj.id ? { ...x, period: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="2023 – Present"
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    />
                    <input
                      type="text"
                      value={proj.link}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          projects: prev.projects.map((x) =>
                            x.id === proj.id ? { ...x, link: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="github.com/..."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        projects: prev.projects.map((x) =>
                          x.id === proj.id ? { ...x, description: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Concise project scope and measurable impact..."
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
            </div>

            {/* Certifications */}
            <div className="space-y-3 pt-4 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#0E7C86]" />
                  <h2 className="font-display text-sm font-bold text-[#141B24]">
                    Certifications
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addCertification}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Certificate
                </button>
              </div>

              {state.certifications.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          certifications: prev.certifications.map((x) =>
                            x.id === cert.id ? { ...x, name: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Certification Name"
                      className={`${INPUT_CLASS} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          certifications: prev.certifications.filter((x) => x.id !== cert.id),
                        }))
                      }
                      className="p-2 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          certifications: prev.certifications.map((x) =>
                            x.id === cert.id ? { ...x, issuer: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Issuing Organization"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={cert.date}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          certifications: prev.certifications.map((x) =>
                            x.id === cert.id ? { ...x, date: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="MM/YYYY"
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    />
                    <input
                      type="text"
                      value={cert.credentialId}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          certifications: prev.certifications.map((x) =>
                            x.id === cert.id ? { ...x, credentialId: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Credential ID (optional)"
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Honors & Awards */}
            <div className="space-y-3 pt-4 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#0E7C86]" />
                  <h2 className="font-display text-sm font-bold text-[#141B24]">
                    Honors & Awards
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addAward}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Award
                </button>
              </div>

              {state.awards.map((award) => (
                <div
                  key={award.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={award.title}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          awards: prev.awards.map((x) =>
                            x.id === award.id ? { ...x, title: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Award or Scholarship Title"
                      className={`${INPUT_CLASS} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          awards: prev.awards.filter((x) => x.id !== award.id),
                        }))
                      }
                      className="p-2 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={award.issuer}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          awards: prev.awards.map((x) =>
                            x.id === award.id ? { ...x, issuer: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Awarding Body"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={award.date}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          awards: prev.awards.map((x) =>
                            x.id === award.id ? { ...x, date: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="YYYY"
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    />
                  </div>
                  <input
                    type="text"
                    value={award.description}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        awards: prev.awards.map((x) =>
                          x.id === award.id ? { ...x, description: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Brief recognition context..."
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
            </div>

            {/* Publications */}
            <div className="space-y-3 pt-4 border-t border-[#CBD5E1]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#0F5C6E]" />
                  <h2 className="font-display text-sm font-bold text-[#141B24]">
                    Publications &amp; Papers
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addPublication}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Publication
                </button>
              </div>

              {(state.publications ?? []).map((pub) => (
                <div
                  key={pub.id}
                  className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={pub.title}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          publications: (prev.publications ?? []).map((x) =>
                            x.id === pub.id ? { ...x, title: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Paper, Book, or Article Title"
                      className={`${INPUT_CLASS} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          publications: (prev.publications ?? []).filter((x) => x.id !== pub.id),
                        }))
                      }
                      className="p-2 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={pub.venue}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          publications: (prev.publications ?? []).map((x) =>
                            x.id === pub.id ? { ...x, venue: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Journal / Publisher"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={pub.date}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          publications: (prev.publications ?? []).map((x) =>
                            x.id === pub.id ? { ...x, date: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="YYYY"
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    />
                    <input
                      type="text"
                      value={pub.link}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          publications: (prev.publications ?? []).map((x) =>
                            x.id === pub.id ? { ...x, link: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="DOI or URL"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <input
                    type="text"
                    value={pub.summary}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        publications: (prev.publications ?? []).map((x) =>
                          x.id === pub.id ? { ...x, summary: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="One-line summary or co-author role..."
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
            </div>

            {/* Volunteering & Community */}
            <div className="space-y-3 pt-4 border-t border-[#CBD5E1]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-[#0F5C6E]" />
                  <h2 className="font-display text-sm font-bold text-[#141B24]">
                    Volunteering &amp; Community
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addVolunteering}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Volunteering
                </button>
              </div>

              {(state.volunteering ?? []).map((vol) => (
                <div
                  key={vol.id}
                  className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={vol.role}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          volunteering: (prev.volunteering ?? []).map((x) =>
                            x.id === vol.id ? { ...x, role: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Volunteer Role"
                      className={`${INPUT_CLASS} font-medium`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          volunteering: (prev.volunteering ?? []).filter((x) => x.id !== vol.id),
                        }))
                      }
                      className="p-2 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={vol.organization}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          volunteering: (prev.volunteering ?? []).map((x) =>
                            x.id === vol.id ? { ...x, organization: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Organization"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={vol.location}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          volunteering: (prev.volunteering ?? []).map((x) =>
                            x.id === vol.id ? { ...x, location: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="City, Country"
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      value={vol.period}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          volunteering: (prev.volunteering ?? []).map((x) =>
                            x.id === vol.id ? { ...x, period: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="2022 – Present"
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    />
                  </div>
                  <input
                    type="text"
                    value={vol.description}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        volunteering: (prev.volunteering ?? []).map((x) =>
                          x.id === vol.id ? { ...x, description: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Community impact or mentorship highlights..."
                    className={INPUT_CLASS}
                  />
                </div>
              ))}
            </div>

            {/* References */}
            <div className="space-y-3 pt-4 border-t border-[#CBD5E1]">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0E7C86]" />
                  <h2 className="font-display text-sm font-bold text-[#141B24]">References</h2>
                </div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#4A5568] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.settings.referencesAvailableOnRequest}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          settings: {
                            ...prev.settings,
                            referencesAvailableOnRequest: e.target.checked,
                          },
                        }))
                      }
                      className="accent-[#25B9C5]"
                    />
                    Available on request
                  </label>
                  <button
                    type="button"
                    onClick={addReference}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Reference
                  </button>
                </div>
              </div>

              {!state.settings.referencesAvailableOnRequest &&
                state.references.map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ref.name}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            references: prev.references.map((x) =>
                              x.id === ref.id ? { ...x, name: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Referee Full Name"
                        className={`${INPUT_CLASS} font-medium`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            references: prev.references.filter((x) => x.id !== ref.id),
                          }))
                        }
                        className="p-2 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={ref.roleAndOrg}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            references: prev.references.map((x) =>
                              x.id === ref.id ? { ...x, roleAndOrg: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Role & Organization"
                        className={INPUT_CLASS}
                      />
                      <input
                        type="text"
                        value={ref.contact}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            references: prev.references.map((x) =>
                              x.id === ref.id ? { ...x, contact: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Email or Phone"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

      {/* Job Title & Responsibilities Drawer Modal */}
      {isJobTitleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsJobTitleModalOpen(false)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2B207E]/40 backdrop-blur-[4px] p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={
              {
                '--plate-c1': '#2B207E',
                '--plate-c2': '#6D428F',
                '--plate-c3': '#D74043',
                '--plate-radius': '20px',
              } as React.CSSProperties
            }
            className="modal-rim-plate w-full max-w-2xl my-auto max-h-[90vh]"
          >
            <div className="modal-rim-plate-inner">
            <div className="bg-gradient-to-r from-[#2B207E] via-[#3A2B8F] to-[#6D428F] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-white/15">
              <div>
                <h3 className="font-editorial text-lg font-semibold text-white">
                  Select Job Title &amp; Key Responsibilities
                </h3>
                <p className="text-xs text-white/90 mt-0.5">
                  Choose a professional headline and check achievement bullet options to populate your CV.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsJobTitleModalOpen(false)}
                className="rounded-[9px] p-1.5 text-white/90 hover:bg-white/15 hover:text-white cursor-pointer transition-colors"
                aria-label="Close job title selector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto workspace-scroll bg-[#FFFFF6]">
              <div>
                <label className={LABEL_CLASS}>Select Job Role / Headline</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {JOB_TITLE_RESPONSIBILITY_MAP.map((item) => {
                    const active = selectedJobMapItem.title === item.title;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          setSelectedJobMapItem(item);
                          const initialChecks: Record<string, boolean> = {};
                          item.responsibilities.forEach((_, i) => {
                            initialChecks[i] = true;
                          });
                          setCheckedResponsibilities(initialChecks);
                        }}
                        aria-pressed={active}
                        className={`ai-summary-card text-left p-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'ai-summary-card-active text-[#2B207E]'
                            : 'text-[#544B7D] border-[var(--border-warm)] hover:border-[#6D428F]/55'
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[#6D428F]">
                          {item.category}
                        </div>
                        <div className="mt-0.5 text-[#2B207E]">{item.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[var(--border-warm)]">
                <div className="text-xs font-bold uppercase tracking-wider text-[#2B207E]">
                  Key Responsibilities &amp; Achievements (Select Bullets)
                </div>
                <p className="text-xs text-[#544B7D]">
                  Checked items will be formatted as bullet points in your Work Experience highlights.
                </p>
                <div className="space-y-2">
                  {selectedJobMapItem.responsibilities.map((resp, idx) => {
                    const isChecked = checkedResponsibilities[idx] !== false;
                    return (
                      <label
                        key={idx}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                          isChecked
                            ? 'ef-subplate-mint border-[#6D428F]/60'
                            : 'border-[var(--border-warm)] ef-subtle hover:border-[#6D428F]/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            setCheckedResponsibilities((prev) => ({
                              ...prev,
                              [idx]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 w-4 h-4 accent-[#0F4E77]"
                        />
                        <span className="text-xs text-[#2B207E] leading-relaxed">{resp}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-b from-[#FCFBF5] to-[#F2ECF8] border-t border-[var(--border-warm)] px-5 py-3.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsJobTitleModalOpen(false)}
                className="btn-mb-slate h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosenBullets = selectedJobMapItem.responsibilities
                    .filter((_, idx) => checkedResponsibilities[idx] !== false)
                    .map((b) => `- ${b}`)
                    .join('\n');

                  onChange((prev) => {
                    const nextExp = [...prev.experience];
                    if (nextExp.length > 0) {
                      nextExp[0] = {
                        ...nextExp[0],
                        jobTitle: selectedJobMapItem.title,
                        highlights: chosenBullets || nextExp[0].highlights,
                      };
                    } else {
                      nextExp.push({
                        id: createId('exp'),
                        jobTitle: selectedJobMapItem.title,
                        employer: '[type here: Company Name]',
                        city: '[type here: City]',
                        country: '[type here: Country]',
                        startDate: '[type here: Start Date]',
                        endDate: '[type here: End Date]',
                        isPresent: true,
                        highlights: chosenBullets,
                      });
                    }
                    return {
                      ...prev,
                      personal: { ...prev.personal, jobTitle: selectedJobMapItem.title },
                      experience: nextExp,
                    };
                  });
                  setIsJobTitleModalOpen(false);
                  onToast?.(`Applied Job Title & responsibilities for "${selectedJobMapItem.title}"`);
                }}
                className="btn-mb-lemon h-9 px-5 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Apply Job Title &amp; Experience Bullets
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
