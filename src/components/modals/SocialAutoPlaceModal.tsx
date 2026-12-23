import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Globe,
  Link2,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { CVState, SocialAutoPlacePayload } from '../../types/cv';
import {
  SAMPLE_LINKEDIN_PROFILE_TEXT,
  SocialPlatform,
  detectPlatformFromUrl,
  normalizeSocialInput,
  parseSocialProfileText,
} from '../../utils/socialProfileParser';

interface SocialAutoPlaceModalProps {
  isOpen: boolean;
  currentState: CVState;
  onClose: () => void;
  onApply: (payload: SocialAutoPlacePayload, strategy: 'merge' | 'replace') => void;
}

type ModalTab = 'links' | 'profile-text';
type SectionChoice = 'personal' | 'summary' | 'experience' | 'education' | 'skills';

const INPUT_CLASS =
  'w-full rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-xs text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#0F5C6E] focus:outline-none focus:ring-2 focus:ring-[#25B9C5]/20 transition-colors';

export const SocialAutoPlaceModal: React.FC<SocialAutoPlaceModalProps> = ({
  isOpen,
  currentState,
  onClose,
  onApply,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('links');
  const [quickLinkInput, setQuickLinkInput] = useState('');

  const [socialInputs, setSocialInputs] = useState<Record<SocialPlatform, string>>({
    linkedin: currentState.personal.linkedin || '',
    github: currentState.personal.github || '',
    website: currentState.personal.website || '',
    behance: currentState.personal.behance || '',
    twitter: currentState.personal.twitter || '',
  });

  const [profileText, setProfileText] = useState('');
  const [strategy, setStrategy] = useState<'merge' | 'replace'>('merge');
  const [selectedSections, setSelectedSections] = useState<Record<SectionChoice, boolean>>({
    personal: true,
    summary: true,
    experience: true,
    education: true,
    skills: true,
  });

  const normalizedLinks = useMemo(
    () => ({
      linkedin: normalizeSocialInput('linkedin', socialInputs.linkedin),
      github: normalizeSocialInput('github', socialInputs.github),
      website: normalizeSocialInput('website', socialInputs.website),
      behance: normalizeSocialInput('behance', socialInputs.behance),
      twitter: normalizeSocialInput('twitter', socialInputs.twitter),
    }),
    [socialInputs]
  );

  const parsedFromText = useMemo(
    () => parseSocialProfileText(profileText),
    [profileText]
  );

  // Merge normalized social inputs with parsed text payload so user gets one unified preview
  const combinedPreview: SocialAutoPlacePayload = useMemo(() => {
    const personal: NonNullable<SocialAutoPlacePayload['personal']> = {
      ...(parsedFromText.personal ?? {}),
    };
    (Object.keys(normalizedLinks) as SocialPlatform[]).forEach((platform) => {
      const link = normalizedLinks[platform];
      if (link.valid) {
        personal[platform] = link.displayUrl;
      }
    });

    return {
      personal: Object.keys(personal).length > 0 ? personal : undefined,
      summary: parsedFromText.summary,
      experience: parsedFromText.experience,
      education: parsedFromText.education,
      skills: parsedFromText.skills,
    };
  }, [normalizedLinks, parsedFromText]);

  const conflicts = useMemo(() => {
    const list: string[] = [];
    if (
      selectedSections.personal &&
      combinedPreview.personal?.fullName &&
      currentState.personal.fullName.trim() &&
      currentState.personal.fullName.trim() !== combinedPreview.personal.fullName.trim()
    ) {
      list.push('Personal Details (Full Name / Job Title)');
    }
    if (
      selectedSections.summary &&
      combinedPreview.summary &&
      currentState.summary.trim()
    ) {
      list.push('Professional Summary');
    }
    if (
      selectedSections.experience &&
      combinedPreview.experience?.length &&
      currentState.experience.length > 0
    ) {
      list.push(`Work Experience (${currentState.experience.length} existing)`);
    }
    if (
      selectedSections.education &&
      combinedPreview.education?.length &&
      currentState.education.length > 0
    ) {
      list.push(`Education (${currentState.education.length} existing)`);
    }
    if (
      selectedSections.skills &&
      combinedPreview.skills?.length &&
      currentState.skills.length > 0
    ) {
      list.push(`Skills (${currentState.skills.length} existing)`);
    }
    return list;
  }, [combinedPreview, currentState, selectedSections]);

  if (!isOpen) return null;

  const handleQuickDetectAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickLinkInput.trim();
    if (!raw) return;
    const platform = detectPlatformFromUrl(raw);
    const normalized = normalizeSocialInput(platform, raw);
    setSocialInputs((prev) => ({
      ...prev,
      [platform]: normalized.displayUrl || raw,
    }));
    setQuickLinkInput('');
  };

  const handleLoadSampleLinkedIn = () => {
    setProfileText(SAMPLE_LINKEDIN_PROFILE_TEXT);
    const parsed = parseSocialProfileText(SAMPLE_LINKEDIN_PROFILE_TEXT);
    setSocialInputs((prev) => ({
      ...prev,
      linkedin: parsed.personal?.linkedin || prev.linkedin,
      github: parsed.personal?.github || prev.github,
      website: parsed.personal?.website || prev.website,
    }));
    setActiveTab('profile-text');
  };

  const toggleSection = (sec: SectionChoice) => {
    setSelectedSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const hasAnythingToPlace = Boolean(
    (selectedSections.personal && combinedPreview.personal) ||
      (selectedSections.summary && combinedPreview.summary) ||
      (selectedSections.experience && combinedPreview.experience?.length) ||
      (selectedSections.education && combinedPreview.education?.length) ||
      (selectedSections.skills && combinedPreview.skills?.length)
  );

  const handleConfirmAutoPlace = () => {
    const filtered: SocialAutoPlacePayload = {
      ...(selectedSections.personal && combinedPreview.personal
        ? { personal: combinedPreview.personal }
        : {}),
      ...(selectedSections.summary && combinedPreview.summary
        ? { summary: combinedPreview.summary }
        : {}),
      ...(selectedSections.experience && combinedPreview.experience?.length
        ? { experience: combinedPreview.experience }
        : {}),
      ...(selectedSections.education && combinedPreview.education?.length
        ? { education: combinedPreview.education }
        : {}),
      ...(selectedSections.skills && combinedPreview.skills?.length
        ? { skills: combinedPreview.skills }
        : {}),
    };
    onApply(filtered, strategy);
    onClose();
  };

  const sectionRows: Array<{
    key: SectionChoice;
    label: string;
    detail: string;
    available: boolean;
  }> = [
    {
      key: 'personal',
      label: 'Personal & Social Links',
      detail: combinedPreview.personal
        ? Object.entries(combinedPreview.personal)
            .filter(([, v]) => Boolean(v))
            .map(([k, v]) => `${k}: ${v}`)
            .join(' · ')
        : 'No personal/social links detected yet',
      available: Boolean(combinedPreview.personal),
    },
    {
      key: 'summary',
      label: 'Professional Summary',
      detail: combinedPreview.summary
        ? `${combinedPreview.summary.slice(0, 110)}${combinedPreview.summary.length > 110 ? '…' : ''}`
        : 'Paste an "About" block to populate summary',
      available: Boolean(combinedPreview.summary),
    },
    {
      key: 'experience',
      label: 'Work Experience',
      detail: combinedPreview.experience?.length
        ? `${combinedPreview.experience.length} role(s): ${combinedPreview.experience
            .map((e) => `${e.jobTitle}${e.employer ? ` @ ${e.employer}` : ''}`)
            .join(', ')}`
        : 'Paste an "Experience" section to auto-place roles',
      available: Boolean(combinedPreview.experience?.length),
    },
    {
      key: 'education',
      label: 'Education & Training',
      detail: combinedPreview.education?.length
        ? `${combinedPreview.education.length} qualification(s): ${combinedPreview.education
            .map((e) => e.degree)
            .join(', ')}`
        : 'Paste an "Education" section to auto-place degrees',
      available: Boolean(combinedPreview.education?.length),
    },
    {
      key: 'skills',
      label: 'Skills & Competencies',
      detail: combinedPreview.skills?.length
        ? `${combinedPreview.skills.length} skills: ${combinedPreview.skills
            .slice(0, 6)
            .map((s) => s.name)
            .join(', ')}${combinedPreview.skills.length > 6 ? '…' : ''}`
        : 'Paste a "Skills" list to auto-categorize skills',
      available: Boolean(combinedPreview.skills?.length),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="social-autoplace-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141B24]/45 p-3 sm:p-5 overflow-y-auto"
    >
      <div
        style={
          {
            '--plate-c1': '#2B207E',
            '--plate-c2': '#6D428F',
            '--plate-c3': '#D74043',
            '--plate-radius': '20px',
          } as React.CSSProperties
        }
        className="modal-rim-plate w-full max-w-3xl my-auto max-h-[92vh]"
      >
        <div className="modal-rim-plate-inner">
        {/* Cohesive Deep-Indigo Header */}
        <div className="bg-gradient-to-r from-[#2B207E] via-[#4A2E86] to-[#6D428F] px-5 py-4 flex items-start justify-between gap-4 text-white">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#25B9C5]/20 border border-[#25B9C5]/40 flex items-center justify-center shrink-0 mt-0.5">
              <Link2 className="w-4 h-4 text-[#25B9C5]" />
            </div>
            <div>
              <h2
                id="social-autoplace-title"
                className="font-display text-base font-bold tracking-tight"
              >
                LinkedIn &amp; Social Profile Auto-Place
              </h2>
              <p className="text-xs text-white/80 mt-0.5">
                Normalize social URLs or paste LinkedIn profile text to extract and safely place sections into your CV — 100% browser-local.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close Social Auto-Place"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="bg-white border-b border-[#E2E8F0] px-5 pt-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('links')}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'links'
                  ? 'border-[#0F5C6E] text-[#0F5C6E]'
                  : 'border-transparent text-[#4A5568] hover:text-[#141B24]'
              }`}
            >
              1. Social URLs &amp; Handles
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile-text')}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'profile-text'
                  ? 'border-[#0F5C6E] text-[#0F5C6E]'
                  : 'border-transparent text-[#4A5568] hover:text-[#141B24]'
              }`}
            >
              2. LinkedIn / Bio Text Parser
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadSampleLinkedIn}
            className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-[#D4DAA8] bg-[#E8EBCB] px-2.5 py-1 text-xs font-semibold text-[#2B4C3F] hover:bg-[#dfe4bc] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Try Sample LinkedIn Profile
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-5 space-y-4">
          {activeTab === 'links' && (
            <div className="space-y-4">
              {/* Instant Auto-Detector */}
              <form
                onSubmit={handleQuickDetectAdd}
                className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E3A5F]">
                    Smart URL / Handle Auto-Detector
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    Detects LinkedIn, GitHub, Behance, Dribbble, X, or Portfolio
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickLinkInput}
                    onChange={(e) => setQuickLinkInput(e.target.value)}
                    placeholder="Paste any profile URL (e.g. https://linkedin.com/in/your-id or github.com/handle)"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0F5C6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A5F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Detect &amp; Map
                  </button>
                </div>
              </form>

              {/* Individual Normalized Social Fields */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
                <div className="text-xs font-bold text-[#1E3A5F]">
                  Professional &amp; Social Profiles (Normalized Automatically)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        key: 'linkedin',
                        label: 'LinkedIn URL or Username / ID',
                        placeholder: 'shikkat-shuvo or linkedin.com/in/...',
                      },
                      {
                        key: 'github',
                        label: 'GitHub URL or Username',
                        placeholder: 'shikkat-shuvo or github.com/...',
                      },
                      {
                        key: 'website',
                        label: 'Portfolio / Personal Website',
                        placeholder: 'sanafcreative.com',
                      },
                      {
                        key: 'behance',
                        label: 'Behance or Dribbble',
                        placeholder: 'behance.net/username or dribbble.com/...',
                      },
                      {
                        key: 'twitter',
                        label: 'X / Twitter Handle',
                        placeholder: '@handle or x.com/handle',
                      },
                    ] as Array<{ key: SocialPlatform; label: string; placeholder: string }>
                  ).map((item) => {
                    const norm = normalizedLinks[item.key];
                    return (
                      <div key={item.key}>
                        <label className="block text-xs font-medium text-[#4A5568] mb-1">
                          {item.label}
                        </label>
                        <input
                          type="text"
                          value={socialInputs[item.key]}
                          onChange={(e) =>
                            setSocialInputs((prev) => ({
                              ...prev,
                              [item.key]: e.target.value,
                            }))
                          }
                          placeholder={item.placeholder}
                          className={INPUT_CLASS}
                        />
                        {norm.valid && (
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#0F5C6E] font-mono-tabular truncate">
                            <CheckCircle2 className="w-3 h-3 shrink-0 text-[#25B9C5]" />
                            <span className="truncate">{norm.displayUrl}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile-text' && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <div className="text-xs font-bold text-[#1E3A5F]">
                    Paste LinkedIn Profile Summary, Bio, or Export Text
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Copy-paste sections (About, Experience, Education, Skills) from LinkedIn or a JSON profile export. Everything is parsed locally in your browser with zero external requests.
                  </p>
                </div>
              </div>
              <textarea
                rows={8}
                value={profileText}
                onChange={(e) => setProfileText(e.target.value)}
                placeholder={`Paste LinkedIn profile text or JSON here...\n\nExample:\nFull Name\nSenior Engineer | Cloud & Systems\nBerlin, Germany\n\nAbout\n...\n\nExperience\nRole · Company · City, Country · 01/2022 - Present\n- Achievement bullet...`}
                className={`${INPUT_CLASS} font-mono-tabular leading-relaxed resize-y`}
              />
            </div>
          )}

          {/* Safe Field Placement Preview */}
          <div className="rounded-xl border border-[#DCE2E8] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#0F5C6E]" />
                <span className="text-xs font-bold text-[#1E3A5F]">
                  Auto-Place Preview &amp; Section Selection
                </span>
              </div>

              {/* Safe Merge vs Replace Toggle */}
              <div className="flex items-center gap-1 bg-[#F4F6F8] p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setStrategy('merge')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    strategy === 'merge'
                      ? 'bg-white text-[#0F5C6E] shadow-xs border border-[#25B9C5]/40'
                      : 'text-[#4A5568]'
                  }`}
                >
                  Merge Safely (Keep Existing)
                </button>
                <button
                  type="button"
                  onClick={() => setStrategy('replace')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    strategy === 'replace'
                      ? 'bg-[#1E3A5F] text-white shadow-xs'
                      : 'text-[#4A5568]'
                  }`}
                >
                  Replace Selected
                </button>
              </div>
            </div>

            {conflicts.length > 0 && (
              <div className="rounded-lg border border-[#D4DAA8] bg-[#E8EBCB]/80 px-3 py-2.5 flex items-start gap-2 text-xs text-[#2B4C3F]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D98B00]" />
                <div>
                  {strategy === 'merge' ? (
                    <span>
                      <strong>Safe Merge Active:</strong> Existing content in{' '}
                      <strong>{conflicts.join(', ')}</strong> will be preserved while adding new
                      social links and parsed entries.
                    </span>
                  ) : (
                    <span>
                      <strong>Replace Mode Active:</strong> Applying will overwrite existing data in{' '}
                      <strong>{conflicts.join(', ')}</strong>. You can always press Undo immediately
                      after.
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#F1F5F9]">
              {sectionRows.map((row) => {
                const checked = selectedSections[row.key] && row.available;
                return (
                  <button
                    key={row.key}
                    type="button"
                    disabled={!row.available}
                    onClick={() => toggleSection(row.key)}
                    className={`w-full py-2.5 flex items-start gap-2.5 text-left transition-colors ${
                      row.available ? 'cursor-pointer hover:bg-[#F8FAFC]' : 'opacity-50 cursor-not-allowed'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-[#0F5C6E] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#141B24]">{row.label}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5 break-words">
                        {row.detail}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-white border-t border-[#E2E8F0] px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[11px] text-[#64748B]">
            100% private client-side parsing · Undo supported
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#DCE2E8] bg-white px-4 py-2 text-xs font-semibold text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#141B24] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!hasAnythingToPlace}
              onClick={handleConfirmAutoPlace}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Place Selected into CV
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
