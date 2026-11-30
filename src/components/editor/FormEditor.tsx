import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Copy,
  EyeOff,
  FileScan,
  FileText,
  FolderGit2,
  GraduationCap,
  HeartHandshake,
  ImagePlus,
  Languages,
  Link2,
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
  CEFRLevel,
  CEFR_LEVELS,
  CVState,
  DIGCOMP_AREAS,
  DRIVING_LICENCE_OPTIONS,
  DrivingLicenceCategory,
  EQF_LEVEL_OPTIONS,
  EducationItem,
  ForeignLanguageItem,
  PhotoFocus,
  PhotoShape,
  ProjectItem,
  PublicationItem,
  ReferenceItem,
  SkillItem,
  VolunteeringItem,
  WorkExperienceItem,
  CertificationItem,
} from '../../types/cv';
import { createId } from '../../store/cvState';
import { RichTextField } from './RichTextField';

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
  onOpenScanner?: () => void;
  onOpenSocialAutoPlace?: () => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none focus:ring-2 focus:ring-[#25B9C5]/20 transition-colors';

const LABEL_CLASS = 'block text-xs font-semibold text-[#4A5568] mb-1.5';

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

export const FormEditor: React.FC<FormEditorProps> = ({
  state,
  onChange,
  activeSection: controlledSection,
  onSectionChange,
  onOpenScanner,
  onOpenSocialAutoPlace,
}) => {
  const [internalSection, setInternalSection] = useState<EditorSectionId>('personal');
  const activeSection = controlledSection ?? internalSection;
  const setActiveSection = (next: EditorSectionId) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };
  const [editorMode, setEditorMode] = useState<'direct' | 'wizard'>('direct');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillItem['category']>('digital');
  const [newSkillDigComp, setNewSkillDigComp] = useState(DIGCOMP_AREAS[0]);
  const [newSkillLevel, setNewSkillLevel] = useState(4);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const navItems: Array<{
    id: EditorSectionId;
    label: string;
    icon: React.ReactNode;
    wizardTip: string;
  }> = [
    {
      id: 'personal',
      label: 'Personal',
      icon: <User className="w-3.5 h-3.5" />,
      wizardTip: 'Add your identity, target role, photo framing, or use Scan NID / Passport (including PDF/DOC upload).',
    },
    {
      id: 'summary',
      label: 'Summary',
      icon: <FileText className="w-3.5 h-3.5" />,
      wizardTip: 'Summarize your experience, core domain, and 1 measurable career outcome in 3–4 lines.',
    },
    {
      id: 'experience',
      label: 'Experience',
      icon: <Briefcase className="w-3.5 h-3.5" />,
      wizardTip: 'List roles in reverse chronological order with action verbs and numbers (e.g., reduced costs by 18%).',
    },
    {
      id: 'education',
      label: 'Education',
      icon: <GraduationCap className="w-3.5 h-3.5" />,
      wizardTip: 'Include degrees, EQF levels (Level 6 Bachelor, Level 7 Master), and thesis or grade highlights.',
    },
    {
      id: 'languages',
      label: 'Languages',
      icon: <Languages className="w-3.5 h-3.5" />,
      wizardTip: 'Enter mother tongue(s) and official CEFR A1–C2 ratings for Listening, Reading, Speaking, and Writing.',
    },
    {
      id: 'skills',
      label: 'Skills',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      wizardTip: 'Group your Digital (DigComp), Technical, and Organisational skills for ATS & Europass clarity.',
    },
    {
      id: 'extras',
      label: 'Extras',
      icon: <FolderGit2 className="w-3.5 h-3.5" />,
      wizardTip: 'Add Projects, Certifications, Awards, Publications, Volunteering, and References.',
    },
  ];
  const currentStepIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeSection)
  );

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
        personal: { ...prev.personal, photoDataUrl: dataUrl },
      }));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to process photo.');
    } finally {
      e.target.value = '';
    }
  };

  const toggleDrivingLicence = (category: DrivingLicenceCategory) => {
    onChange((prev) => {
      const exists = prev.personal.drivingLicences.includes(category);
      const next = exists
        ? prev.personal.drivingLicences.filter((c) => c !== category)
        : [...prev.personal.drivingLicences, category];
      return {
        ...prev,
        personal: { ...prev.personal, drivingLicences: next },
      };
    });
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
      eqfLevel: 'EQF Level 6 (Bachelor / First Cycle)',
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
      digCompArea: newSkillCategory === 'digital' ? newSkillDigComp : undefined,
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
      {/* Section Switcher Bar + Direct / Guided Wizard Toggle */}
      <div className="border-b border-[#CBD5E1] bg-white px-4 py-2.5 flex items-center justify-between gap-2.5">
        <div className="overflow-x-auto no-scrollbar flex-1">
          <div className="flex items-center gap-1 min-w-max">
            {navItems.map((tab, idx) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#E6F7F8] text-[#0F5C6E] border border-[#25B9C5]/50'
                      : 'text-[#4A5568] border border-transparent hover:bg-[#E2E6EC]/70 hover:text-[#141B24]'
                  }`}
                >
                  {editorMode === 'wizard' ? (
                    <span className="font-mono-tabular text-[10px] font-bold">{idx + 1}.</span>
                  ) : (
                    tab.icon
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Direct Form vs Guided Wizard Segmented Toggle */}
        <div className="h-8 inline-flex items-center gap-0.5 bg-[#E2E6EC] p-0.5 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setEditorMode('direct')}
            className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              editorMode === 'direct'
                ? 'bg-white text-[#1E3A5F] shadow-xs'
                : 'text-[#4A5568] hover:text-[#141B24]'
            }`}
          >
            Direct
          </button>
          <button
            type="button"
            onClick={() => setEditorMode('wizard')}
            className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              editorMode === 'wizard'
                ? 'bg-white text-[#1E3A5F] shadow-xs'
                : 'text-[#4A5568] hover:text-[#141B24]'
            }`}
          >
            Wizard
          </button>
        </div>
      </div>

      {/* Guided Wizard Step Progress Banner */}
      {editorMode === 'wizard' && (
        <div className="bg-[#E8EBCB] border-b border-[#D4DAA8] px-4 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#2B4C3F]">
              Step {currentStepIndex + 1} of {navItems.length}: {navItems[currentStepIndex].label}
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#0F5C6E]">
              {Math.round(((currentStepIndex + 1) / navItems.length) * 100)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
            <div
              className="h-full bg-[#25B9C5] transition-all duration-200"
              style={{
                width: `${Math.round(((currentStepIndex + 1) / navItems.length) * 100)}%`,
              }}
            />
          </div>
          <p className="text-[11px] text-[#2B4C3F] leading-snug">
            {navItems[currentStepIndex].wizardTip}
          </p>
        </div>
      )}

      {/* Section Editor Content */}
      <div className="flex-1 overflow-y-auto workspace-scroll p-5 space-y-5">
        {/* ==================== 1. PERSONAL DETAILS ==================== */}
        {activeSection === 'personal' && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display text-base font-bold text-[#141B24]">
                  Personal Details
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Core Europass identity, photo framing, contact details, and EU driving licence categories.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {onOpenSocialAutoPlace && (
                  <button
                    type="button"
                    onClick={onOpenSocialAutoPlace}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F5C6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 text-[#25B9C5]" />
                    LinkedIn / Social Auto-Place
                  </button>
                )}
                {onOpenScanner && (
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EBCB] border border-[#D4DAA8] px-3 py-2 text-xs font-semibold text-[#2B4C3F] hover:bg-[#dfe4bc] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileScan className="w-3.5 h-3.5 text-[#0F5C6E]" />
                    Scan NID / Passport
                  </button>
                )}
              </div>
            </div>

            {/* Profile Photo Control */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative shrink-0">
                  {state.personal.photoDataUrl ? (
                    <div
                      className={`w-20 h-20 overflow-hidden border border-[#CBD5E1] bg-[#F4F6F8] ${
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
                    <div className="w-20 h-20 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F4F6F8] flex flex-col items-center justify-center text-[#64748B] text-[11px]">
                      <ImagePlus className="w-5 h-5 mb-0.5 text-[#94A3B8]" />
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {state.personal.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}
                    </button>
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
                          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            state.personal.hidePhoto
                              ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                              : 'border-[#CBD5E1] bg-white text-[#4A5568] hover:bg-[#F4F6F8]'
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
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#141B24] transition-colors cursor-pointer"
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
                          <span className="text-[#64748B] mr-1">Shape:</span>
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
                              className={`px-2 py-1 rounded text-xs font-medium capitalize cursor-pointer transition-colors ${
                                state.personal.photoShape === shape
                                  ? 'bg-[#E6F7F8] text-[#0E7C86] border border-[#25B9C5]/40'
                                  : 'bg-[#F4F6F8] text-[#4A5568] border border-transparent hover:text-[#141B24]'
                              }`}
                            >
                              {shape}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1 text-xs">
                          <span className="text-[#64748B] mr-1">Crop Fit:</span>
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
                              className={`px-2 py-1 rounded text-xs font-medium capitalize cursor-pointer transition-colors ${
                                state.personal.photoFocus === focus
                                  ? 'bg-[#E6F7F8] text-[#0E7C86] border border-[#25B9C5]/40'
                                  : 'bg-[#F4F6F8] text-[#4A5568] border border-transparent hover:text-[#141B24]'
                              }`}
                            >
                              {focus}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Photo Zoom Framing Control */}
                      <div className="flex items-center gap-2.5 text-xs">
                        <label htmlFor="cv-photo-zoom" className="text-[#64748B] whitespace-nowrap">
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
                          className="w-32 accent-[#25B9C5] cursor-pointer"
                        />
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#1E3A5F]">
                          {Math.round((state.personal.photoZoom ?? 1) * 100)}%
                        </span>
                      </div>
                    </div>
                  )}

                  {photoError && <p className="text-xs text-red-600">{photoError}</p>}
                </div>
              </div>
            </div>

            {/* Name & Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                  placeholder="e.g. Clara Lindholm"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="cv-jobtitle">
                  Target Job Title
                </label>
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
                  placeholder="e.g. Senior Systems & Product Engineer"
                  className={INPUT_CLASS}
                />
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
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141B24]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0E7C86]" />
                    Identity Document Reference (Optional)
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Hidden from your CV by default for GDPR privacy. Enable only when an employer or
                    mobility form requests it.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E7C86] cursor-pointer whitespace-nowrap">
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
                    className="accent-[#25B9C5]"
                  />
                  Show on CV
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="cv-doc-type">
                    Document Type
                  </label>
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
                    className={INPUT_CLASS}
                  >
                    <option value="Passport">Passport</option>
                    <option value="NID">National ID (NID)</option>
                  </select>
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

            {/* Driving Licence Selector */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div>
                  <span className="text-xs font-semibold text-[#141B24]">
                    Driving Licence Categories
                  </span>
                  <p className="text-[11px] text-[#64748B]">
                    Select all applicable European licence classes.
                  </p>
                </div>
                {state.personal.drivingLicences.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, drivingLicences: [] },
                      }))
                    }
                    className="text-xs font-medium text-[#64748B] hover:text-[#141B24] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DRIVING_LICENCE_OPTIONS.map((cat) => {
                  const selected = state.personal.drivingLicences.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleDrivingLicence(cat)}
                      className={`min-w-[40px] px-2.5 py-1.5 rounded-md font-mono-tabular text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#25B9C5] text-white border-[#1FA6B1]'
                          : 'bg-[#F4F6F8] text-[#4A5568] border-[#DCE2E8] hover:border-[#25B9C5]/60 hover:text-[#141B24]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 2. PROFESSIONAL SUMMARY ==================== */}
        {activeSection === 'summary' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#141B24]">
                Professional Summary / About Me
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                A concise 3–4 line overview of your core domain expertise and career direction.
              </p>
            </div>

            <div className="rounded-xl bg-[#E8EBCB] border border-[#D4DAA8] p-3.5 text-xs text-[#3E461F] leading-relaxed">
              <strong>Europass Tip:</strong> Lead with your years of experience, key technical or
              academic domain, and one concrete outcome. Keep it under 75 words for clean A4 visual balance.
            </div>

            <div>
              <RichTextField
                id="cv-summary"
                label="Career Overview (supports Bold, Italic & Bullet lists)"
                rows={6}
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
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#141B24]">
                  Work Experience
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  List positions in reverse chronological order. Enter each achievement on a new line.
                </p>
              </div>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </div>

            {state.experience.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#141B24]">No work experience added yet</p>
                <p className="text-xs text-[#64748B] mt-1">
                  Add full-time roles, internships, or research assistantships.
                </p>
                <button
                  type="button"
                  onClick={addExperience}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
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
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
                      <span className="text-xs font-semibold text-[#141B24] truncate">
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
                          placeholder="e.g. Siemens Mobility GmbH"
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
                <h2 className="font-display text-base font-bold text-[#141B24]">
                  Education & Training
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Include university degrees, EQF qualification levels, Erasmus+ exchanges, and vocational diplomas.
                </p>
              </div>
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Education
              </button>
            </div>

            {state.education.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#141B24]">No education entries yet</p>
                <button
                  type="button"
                  onClick={addEducation}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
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
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9]">
                      <span className="text-xs font-semibold text-[#141B24] truncate">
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
                      <div>
                        <label className={LABEL_CLASS}>EQF Level (Optional)</label>
                        <select
                          value={item.eqfLevel}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === item.id ? { ...x, eqfLevel: e.target.value } : x
                              ),
                            }))
                          }
                          className={INPUT_CLASS}
                        >
                          {EQF_LEVEL_OPTIONS.map((opt) => (
                            <option key={opt || 'none'} value={opt}>
                              {opt || 'Not specified'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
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
                          placeholder="e.g. 5.55 / 6.00"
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

        {/* ==================== 5. LANGUAGES (EUROPASS CEFR) ==================== */}
        {activeSection === 'languages' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#141B24]">
                  Language Passport (Europass CEFR)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Self-assess each foreign language across the 5 official European CEFR dimensions.
                </p>
              </div>
              <button
                type="button"
                onClick={addLanguage}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Language
              </button>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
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
                placeholder="e.g. Swedish, German"
                className={INPUT_CLASS}
              />
            </div>

            <div className="rounded-xl bg-[#E8EBCB] border border-[#D4DAA8] p-3.5 text-xs text-[#3E461F]">
              <strong>CEFR Scale:</strong>{' '}
              <span className="font-mono-tabular">A1–A2</span> Basic user ·{' '}
              <span className="font-mono-tabular">B1–B2</span> Independent user ·{' '}
              <span className="font-mono-tabular">C1–C2</span> Proficient user
            </div>

            {state.languages.foreignLanguages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center">
                <p className="text-sm font-medium text-[#141B24]">No foreign languages added</p>
                <button
                  type="button"
                  onClick={addLanguage}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Foreign Language
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {state.languages.foreignLanguages.map((lang) => {
                  const setAllLevels = (lvl: CEFRLevel) => {
                    onChange((prev) => ({
                      ...prev,
                      languages: {
                        ...prev.languages,
                        foreignLanguages: prev.languages.foreignLanguages.map((x) =>
                          x.id === lang.id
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

                  return (
                    <div
                      key={lang.id}
                      className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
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
                          className="p-2 rounded-lg hover:bg-red-50 text-[#64748B] hover:text-red-600 cursor-pointer shrink-0"
                          title="Remove language"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Quick Set All Row */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-[#64748B] mr-1">Set all to:</span>
                        {CEFR_LEVELS.map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setAllLevels(lvl)}
                            className="px-2 py-1 rounded bg-[#F4F6F8] hover:bg-[#E6F7F8] hover:text-[#0E7C86] font-mono-tabular font-semibold text-[#4A5568] border border-[#DCE2E8] transition-colors cursor-pointer"
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>

                      {/* 5 CEFR Selectors */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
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
                            <label className="block text-[11px] font-medium text-[#64748B] mb-1 truncate">
                              {label}
                            </label>
                            <select
                              value={lang[field]}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  languages: {
                                    ...prev.languages,
                                    foreignLanguages: prev.languages.foreignLanguages.map((x) =>
                                      x.id === lang.id
                                        ? { ...x, [field]: e.target.value as CEFRLevel }
                                        : x
                                    ),
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-[#DCE2E8] bg-white px-2 py-1.5 font-mono-tabular text-xs font-semibold text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                            >
                              {CEFR_LEVELS.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== 6. SKILLS (DIGCOMP & CORE) ==================== */}
        {activeSection === 'skills' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#141B24]">
                Digital Skills (DigComp) & Core Skills
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Group competencies by EU DigComp digital areas, technical stack, and soft skills.
              </p>
            </div>

            {/* Add Skill Form */}
            <form
              onSubmit={addSkill}
              className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <select
                    value={newSkillCategory}
                    onChange={(e) =>
                      setNewSkillCategory(e.target.value as SkillItem['category'])
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="digital">Digital Skills (EU DigComp)</option>
                    <option value="technical">Technical Skills</option>
                    <option value="soft">Organisational & Soft Skills</option>
                  </select>
                </div>

                {newSkillCategory === 'digital' ? (
                  <div>
                    <label className={LABEL_CLASS}>DigComp Competency Area</label>
                    <select
                      value={newSkillDigComp}
                      onChange={(e) => setNewSkillDigComp(e.target.value)}
                      className={INPUT_CLASS}
                    >
                      {DIGCOMP_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className={LABEL_CLASS}>Proficiency Level (1–5)</label>
                    <select
                      value={newSkillLevel}
                      onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                      className={`${INPUT_CLASS} font-mono-tabular`}
                    >
                      <option value={5}>5 — Expert</option>
                      <option value={4}>4 — Advanced</option>
                      <option value={3}>3 — Proficient</option>
                      <option value={2}>2 — Intermediate</option>
                      <option value={1}>1 — Basic</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="Enter skill (e.g. TypeScript, GDPR Data Governance, Agile Leadership)"
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                  ? 'Digital Skills (DigComp)'
                  : cat === 'technical'
                  ? 'Technical Skills'
                  : 'Organisational & Soft Skills';

              return (
                <div key={cat} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-xs font-bold text-[#141B24] uppercase tracking-wide">
                      {heading}
                    </h3>
                    <span className="font-mono-tabular text-xs text-[#64748B]">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">No skills in this category yet.</p>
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
                            {skill.digCompArea && (
                              <div className="text-[11px] text-[#64748B]">
                                {skill.digCompArea}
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
      </div>

      {/* Guided Wizard Bottom Step Navigation */}
      {editorMode === 'wizard' && (
        <div className="border-t border-[#CBD5E1] bg-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            disabled={currentStepIndex === 0}
            onClick={() => setActiveSection(navItems[Math.max(0, currentStepIndex - 1)].id)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-[#E2E6EC] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous Step
          </button>
          <span className="font-mono-tabular text-[11px] text-[#64748B]">
            {currentStepIndex + 1} / {navItems.length}
          </span>
          <button
            type="button"
            disabled={currentStepIndex === navItems.length - 1}
            onClick={() =>
              setActiveSection(
                navItems[Math.min(navItems.length - 1, currentStepIndex + 1)].id
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5C6E] disabled:opacity-40 cursor-pointer"
          >
            Next Step
            <ChevronRight className="w-3.5 h-3.5 text-[#25B9C5]" />
          </button>
        </div>
      )}
    </div>
  );
};
