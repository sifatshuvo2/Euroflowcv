import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  CircleAlert,
  CornerDownRight,
  Languages,
  LayoutTemplate,
  Plus,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import { CVState } from '../../types/cv';
import { createId } from '../../store/cvState';
import { analyzeCV, ReadinessCheckItem } from '../../utils/aiSuggestEngine';
import {
  RoleCategoryId,
  getSummarySuggestionsForRole,
  resolveRoleSuggestion,
} from '../../utils/roleSuggestions';
import {
  TypeHereOccurrence,
  findTypeHereOccurrences,
} from '../../utils/typeHereTracker';
import { renderFormattedInline, renderTextWithTypeHere } from '../../utils/markdown';
import {
  JobCategorySelection,
  JobCategorySelector,
} from '../modals/JobCategoryDrawer';

interface AISuggestPanelProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
  onJumpToSection: (section: ReadinessCheckItem['sectionHint']) => void;
  onJumpToNextTypeHere?: (occurrence: TypeHereOccurrence) => void;
  onToast: (message: string) => void;
}

const JD_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have', 'are', 'you',
  'our', 'who', 'can', 'all', 'not', 'but', 'work', 'team', 'role', 'years', 'experience',
  'strong', 'skills', 'ability', 'working', 'using', 'into', 'across', 'within', 'about',
  'more', 'than', 'their', 'they', 'been', 'also', 'such', 'other', 'must', 'should', 'would',
  'looking', 'seeking', 'candidate', 'company', 'position', 'responsibilities', 'requirements',
  'including', 'plus', 'preferred', 'required', 'minimum', 'knowledge', 'understanding',
]);

function extractJDKeywords(jobDescription: string): string[] {
  const cleaned = jobDescription
    .replace(/[^A-Za-z0-9+#./\-\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[-./]+|[-./]+$/g, ''))
    .filter((w) => w.length >= 3 && w.length <= 28);

  const counts = new Map<string, { label: string; count: number }>();
  for (const word of cleaned) {
    const lower = word.toLowerCase();
    if (JD_STOPWORDS.has(lower) || /^\d+$/.test(lower)) continue;
    const prev = counts.get(lower);
    if (prev) {
      prev.count += 1;
    } else {
      const label =
        word === word.toUpperCase() && word.length <= 6
          ? word
          : word[0].toUpperCase() + word.slice(1);
      counts.set(lower, { label, count: 1 });
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 14)
    .map((x) => x.label);
}

export const AISuggestPanel: React.FC<AISuggestPanelProps> = ({
  state,
  onChange,
  onJumpToSection,
  onJumpToNextTypeHere,
  onToast,
}) => {
  const analysis = useMemo(() => analyzeCV(state), [state]);
  const { layoutRecommendation } = analysis;
  const typeHereOccurrences = useMemo(() => findTypeHereOccurrences(state), [state]);

  const [selectedCategory, setSelectedCategory] = useState<RoleCategoryId>('executive-director');
  const [selectedCategoryLabel, setSelectedCategoryLabel] = useState<string>(
    () => state.personal.jobTitle || ''
  );
  const [customDesignation, setCustomDesignation] = useState<string>(
    () => state.personal.jobTitle || ''
  );
  const [guideLang, setGuideLang] = useState<'en' | 'bn'>('en');
  const [jobDescription, setJobDescription] = useState('');

  const handleSelectJobCategory = (selection: JobCategorySelection) => {
    setSelectedCategoryLabel(selection.label);
    if (selection.suggestionCategoryId && !selection.isCustom) {
      setSelectedCategory(selection.suggestionCategoryId);
      setCustomDesignation('');
    } else {
      setCustomDesignation(selection.label);
    }
  };

  const activePack = useMemo(
    () => resolveRoleSuggestion(customDesignation, selectedCategory),
    [customDesignation, selectedCategory]
  );

  const summaryOptions = useMemo(
    () => getSummarySuggestionsForRole(customDesignation || activePack.designation),
    [customDesignation, activePack.designation]
  );

  const handleUseSummary = (customText?: string) => {
    onChange((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        jobTitle: prev.personal.jobTitle.trim() || activePack.designation,
      },
      summary: customText || activePack.summary,
    }));
    onToast(`Applied suggested Summary for ${activePack.designation}.`);
  };

  const handleAddSkills = () => {
    let addedCount = 0;
    onChange((prev) => {
      const existing = new Set(prev.skills.map((s) => s.name.trim().toLowerCase()));
      const nextToAdd = activePack.skills
        .filter((s) => !existing.has(s.name.trim().toLowerCase()))
        .map((s) => ({ ...s, id: createId('sk') }));
      addedCount = nextToAdd.length;
      if (nextToAdd.length === 0) return prev;
      return {
        ...prev,
        skills: [...prev.skills, ...nextToAdd],
      };
    });
    onToast(
      addedCount > 0
        ? `Added ${addedCount} role-matched skills to your CV.`
        : 'All suggested skills for this role are already in your CV.'
    );
  };

  const handleInsertExperience = () => {
    const incoming = activePack.experience.map((exp) => ({
      ...exp,
      id: createId('exp'),
    }));
    onChange((prev) => ({
      ...prev,
      experience: [...incoming, ...prev.experience],
    }));
    onToast(
      `Inserted Work Experience template with [type here] date & company placeholders.`
    );
  };

  const handleApplyAllForRole = () => {
    onChange((prev) => {
      const existingSkills = new Set(prev.skills.map((s) => s.name.trim().toLowerCase()));
      const newSkills = activePack.skills
        .filter((s) => !existingSkills.has(s.name.trim().toLowerCase()))
        .map((s) => ({ ...s, id: createId('sk') }));
      const newExperience = activePack.experience.map((exp) => ({
        ...exp,
        id: createId('exp'),
      }));
      return {
        ...prev,
        personal: {
          ...prev.personal,
          jobTitle: customDesignation.trim() || activePack.designation,
        },
        summary: activePack.summary,
        skills: [...prev.skills, ...newSkills],
        experience: [...newExperience, ...prev.experience],
      };
    });
    onToast(
      `Applied Summary, Skills & Experience for ${activePack.designation}. Use "Jump to Next [type here]" to personalize.`
    );
  };

  const jdAnalysis = useMemo(() => {
    if (!jobDescription.trim()) return null;
    const keywords = extractJDKeywords(jobDescription);
    if (keywords.length === 0) return null;

    const cvCorpus = [
      state.personal.jobTitle,
      state.summary,
      ...state.skills.map((s) => s.name),
      ...state.experience.map((e) => `${e.jobTitle} ${e.highlights}`),
      ...state.projects.map((p) => `${p.name} ${p.description}`),
    ]
      .join(' ')
      .toLowerCase();

    const matched: string[] = [];
    const missing: string[] = [];
    for (const kw of keywords) {
      if (cvCorpus.includes(kw.toLowerCase())) {
        matched.push(kw);
      } else {
        missing.push(kw);
      }
    }
    const matchPercent = Math.round((matched.length / keywords.length) * 100);
    return { keywords, matched, missing, matchPercent };
  }, [jobDescription, state]);

  const handleAddMissingSkill = (keyword: string) => {
    onChange((prev) => {
      if (prev.skills.some((s) => s.name.toLowerCase() === keyword.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        skills: [
          ...prev.skills,
          { id: createId('sk'), name: keyword, category: 'technical', level: 4 },
        ],
      };
    });
    onToast(`Added "${keyword}" to your Skills.`);
  };

  const handleTailorSummary = () => {
    if (!jdAnalysis || jdAnalysis.missing.length === 0) return;
    const topThree = jdAnalysis.missing.slice(0, 3).join(', ');
    onChange((prev) => ({
      ...prev,
      summary: prev.summary.trim()
        ? `${prev.summary.trim()} Core focus areas include ${topThree}.`
        : `Results-driven ${prev.personal.jobTitle || 'specialist'} with strong expertise in ${topThree}.`,
    }));
    onToast(`Tailored your summary with: ${topThree}`);
  };

  return (
    <div className="h-full overflow-y-auto workspace-scroll p-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-base font-bold ef-ink">
            Smart Role Auto-Suggest &amp; AI Assistant
          </h2>
          <p className="text-xs ef-ink-muted mt-0.5">
            Select a job category or type any designation to auto-fill Summary, Skills, and Work Experience with light{' '}
            <span className="font-mono-tabular">[type here]</span> guides.
          </p>
        </div>

        {/* Bilingual EN | বাংলা Helper Toggle */}
        <div
          role="group"
          aria-label="Toggle guide language"
          className="ef-subplate-gray inline-flex items-center gap-[2px] p-[3px] rounded-[12px]"
        >
          <button
            type="button"
            onClick={() => setGuideLang('en')}
            aria-pressed={guideLang === 'en'}
            className={`h-7 px-3 rounded-[9px] text-[11px] font-bold cursor-pointer transition-all whitespace-nowrap ${
              guideLang === 'en'
                ? 'btn-mb-lemon'
                : 'text-[#544B7D] hover:text-[#2B207E]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setGuideLang('bn')}
            aria-pressed={guideLang === 'bn'}
            className={`h-7 px-3 rounded-[9px] text-[11px] font-bold cursor-pointer transition-all whitespace-nowrap ${
              guideLang === 'bn'
                ? 'btn-mb-matcha'
                : 'text-[#544B7D] hover:text-[#2B207E]'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>

      {/* [type here] Remaining Counter & Jump-to-Next Bar */}
      {typeHereOccurrences.length > 0 && (
        <div className="rounded-xl border border-[#D97706]/60 bg-[#FEF3C7]/85 p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_2px_4px_rgba(28,25,23,0.08)]">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
              <CornerDownRight className="w-3.5 h-3.5 text-[#92400E] shrink-0" />
              <span className="font-mono-tabular">{typeHereOccurrences.length}</span>
              <span>
                <code className="rounded bg-white px-1 py-0.5 text-[11px] font-normal text-[#57534E] border border-dashed border-[#DCD3E8]">
                  [type here]
                </code>{' '}
                placeholder{typeHereOccurrences.length > 1 ? 's' : ''} remaining
              </span>
            </div>
            <p className="text-[11px] text-[#57534E] mt-0.5 truncate">
              Next: <strong className="text-[#1C1917]">{typeHereOccurrences[0].fieldLabel}</strong> →{' '}
              <span className="italic text-[#57534E]">{typeHereOccurrences[0].token}</span>
            </p>
          </div>
          {onJumpToNextTypeHere && (
            <button
              type="button"
              onClick={() => onJumpToNextTypeHere(typeHereOccurrences[0])}
              className="btn-tactile h-8 inline-flex items-center gap-1.5 rounded-lg border-[#D97706] bg-[#F5A000] px-3 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] whitespace-nowrap cursor-pointer"
            >
              <span>Jump to Next [type here]</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* 0. SMART JOB CATEGORY & DESIGNATION AUTO-SUGGEST STUDIO */}
      <div className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3.5 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ef-ink">
            <Briefcase className="w-4 h-4 ef-ink-amber" />
            Job Category &amp; Designation Auto-Suggest
          </div>
          <span className="text-[11px] font-semibold ef-ink-muted">
            Instant Role Templates
          </span>
        </div>

        {/* Single Clean Job Category Selector Box -> Drawer (with Type your own) */}
        <JobCategorySelector
          compact
          selectedLabel={selectedCategoryLabel || customDesignation || activePack.categoryLabel}
          onSelect={handleSelectJobCategory}
        />

        {/* Bilingual Guidance Callout (Light Olive #E8EBCB + Dark Slate Ink) */}
        <div className="rounded-lg border border-[#D4DAA8] bg-[#E8EBCB]/80 px-3 py-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
            <Languages className="w-3.5 h-3.5 text-[#37471F] shrink-0" />
            <span>
              {guideLang === 'en'
                ? `Role Tip — ${activePack.designation}`
                : `বাংলা গাইড — ${activePack.designation}`}
            </span>
          </div>
          <p className="text-xs text-[#1E293B] leading-relaxed">
            {guideLang === 'en' ? activePack.guidance.en : activePack.guidance.bn}
          </p>
          <p className="text-[11px] text-[#37471F] font-medium">
            {guideLang === 'en'
              ? `Fields to replace: ${activePack.guidance.replaceHintEn}`
              : `যা পরিবর্তন করবেন: ${activePack.guidance.replaceHintBn}`}
          </p>
        </div>

        {/* Suggested Preview Blocks (Summary, Skills, Work Experience) */}
        <div className="space-y-2.5">
          {/* 5 AI Summary Options */}
          <div className="rounded-2xl border border-[#D8C7B2] ef-subtle p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#2B207E]">
                5 AI Summary Suggestions ({activePack.designation})
              </span>
              <span className="text-[10px] font-semibold text-[#6D428F]">Click to apply</span>
            </div>
            <div className="space-y-2">
              {summaryOptions.map((opt, idx) => {
                const isApplied = state.summary.trim() === opt.en.trim();
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleUseSummary(opt.en)}
                    aria-pressed={isApplied}
                    className={`ai-summary-card w-full text-left rounded-xl border px-3 py-2.5 cursor-pointer ${
                      isApplied
                        ? 'ai-summary-card-active text-[#2B207E]'
                        : 'border-[#DFD2C0] bg-[#FAF8F5] hover:border-[#6D428F]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#2B207E] flex items-center gap-1.5">
                        <span className="font-mono-tabular text-[#6D428F]">0{idx + 1}.</span>
                        <span>{opt.angle}</span>
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                          isApplied
                            ? 'bg-[#FBD271] border border-[#C99B3B] text-[#2B207E]'
                            : 'text-[#6D428F]'
                        }`}
                      >
                        {isApplied ? 'Selected' : 'Use'}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-relaxed text-[#4A3525] ${
                        guideLang === 'bn' ? 'bn-reveal' : ''
                      }`}
                    >
                      {guideLang === 'bn' ? opt.bn : opt.en}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skills Preview */}
          <div className="rounded-xl border border-[#D6CEC2] ef-subtle p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide ef-ink">
                Suggested Skills ({activePack.skills.length})
              </span>
              <button
                type="button"
                onClick={handleAddSkills}
                className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#86C7AE] bg-[#D1FAE5] px-2.5 py-1 text-[11px] font-bold text-[#1C1917] hover:bg-[#b5f5d6] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Add Skills
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activePack.skills.map((sk) => (
                <span
                  key={sk.name}
                  className="inline-block rounded-md border border-[#DCD3E8] ef-card px-2 py-0.5 text-[11px] font-medium ef-ink-slate"
                >
                  {sk.name}
                </span>
              ))}
            </div>
          </div>

          {/* Work Experience Preview */}
          <div className="rounded-xl border border-[#D6CEC2] ef-subtle p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide ef-ink">
                Suggested Work Experience Template
              </span>
              <button
                type="button"
                onClick={handleInsertExperience}
                className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#93C5FD] bg-[#DCEFFB] px-2.5 py-1 text-[11px] font-bold text-[#1C1917] hover:bg-[#c5e4f8] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Insert Experience
              </button>
            </div>
            {activePack.experience[0] && (
              <div className="text-xs ef-ink-slate space-y-1">
                <div className="font-bold ef-ink">
                  {renderTextWithTypeHere(activePack.experience[0].jobTitle)} ·{' '}
                  <span className="font-medium ef-ink-muted">
                    {renderTextWithTypeHere(activePack.experience[0].employer)}
                  </span>
                </div>
                <div className="font-mono-tabular text-[11px] ef-ink-muted">
                  {renderTextWithTypeHere(activePack.experience[0].startDate)} –{' '}
                  {renderTextWithTypeHere(activePack.experience[0].endDate)} ·{' '}
                  {renderTextWithTypeHere(activePack.experience[0].city)},{' '}
                  {renderTextWithTypeHere(activePack.experience[0].country)}
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] leading-snug pt-0.5">
                  {activePack.experience[0].highlights
                    .split('\n')
                    .map((line, idx) => (
                      <li key={idx}>
                        {renderFormattedInline(line.replace(/^-\s*/, ''))}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Apply All for Role Primary Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] ef-ink-muted">
            Inserts user-specific dates &amp; company names as light{' '}
            <span className="font-mono-tabular">[type here]</span> fields.
          </span>
          <button
            type="button"
            onClick={handleApplyAllForRole}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#2B207E]/40 bg-[#FBD271] px-4 py-2 text-xs font-bold text-[#2B207E] hover:bg-[#F5C452] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Apply All for Role
          </button>
        </div>
      </div>

      {/* Job Description Tailoring Helper */}
      <div className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ef-ink">
            <Target className="w-4 h-4 ef-ink-amber" />
            Job Description Tailoring Helper
          </div>
          {jdAnalysis && (
            <span className="font-mono-tabular text-xs font-bold text-[#1C1917] bg-[#DCEFFB] border border-[#93C5FD] px-2 py-0.5 rounded-md">
              {jdAnalysis.matchPercent}% ATS Match
            </span>
          )}
        </div>

        <textarea
          rows={3}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste a target job description here to inspect keyword coverage, missing skills, and tailor your CV summary..."
          className="w-full rounded-xl border border-[#DCD3E8] ef-input px-3 py-2 text-xs placeholder:text-[#78716C] focus:border-[#92400E] focus:outline-none"
        />

        {jdAnalysis && (
          <div className="space-y-2.5 pt-1">
            {jdAnalysis.missing.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold ef-ink-amber">
                  Missing Keywords (click to add to Skills):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {jdAnalysis.missing.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => handleAddMissingSkill(kw)}
                      className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#F2C96B] bg-[#FEF3C7] px-2 py-1 text-[11px] font-bold text-[#1C1917] hover:bg-[#F5A000] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {jdAnalysis.matched.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-semibold ef-ink-slate">
                  Already Matched in Your CV ({jdAnalysis.matched.length}):
                </div>
                <div className="flex flex-wrap gap-1">
                  {jdAnalysis.matched.map((kw) => (
                    <span
                      key={kw}
                      className="inline-block rounded-md border border-[#C6D1A0] bg-[#E8EBCB] px-2 py-0.5 text-[11px] font-semibold text-[#1C1917]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {jdAnalysis.missing.length > 0 && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleTailorSummary}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border-[#D97706] bg-[#F5A000] px-3 py-1.5 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Tailor Summary with Top Keywords
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1. Resume Readiness Progress Card */}
      <div className="rounded-xl border border-[#DCD3E8] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(43,32,126,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide ef-ink">
              Resume Completeness Check
            </div>
            <p className="text-xs ef-ink-muted mt-0.5">
              {analysis.passedCount} of {analysis.totalChecks} recommended resume sections complete
            </p>
          </div>
          <span className="font-mono-tabular text-lg font-bold text-[#6D428F]">
            {analysis.readinessScore}%
          </span>
        </div>

        {/* Sea Blue Progress Bar */}
        <div className="h-2 w-full rounded-full ef-inset overflow-hidden border border-[#DCD3E8]">
          <div
            className="h-full bg-[#6D428F] transition-all duration-200"
            style={{ width: `${analysis.readinessScore}%` }}
          />
        </div>

        {/* Checklist Items */}
        <div className="divide-y divide-[#D6CEC2] pt-1">
          {analysis.checks.map((item) => (
            <div
              key={item.id}
              className="py-2 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2 min-w-0">
                {item.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0E7C86] shrink-0 mt-0.5" />
                ) : (
                  <CircleAlert className="w-4 h-4 text-[#D98B00] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold ef-ink">
                    {item.label}
                  </div>
                  {!item.passed && (
                    <p className="text-[11px] ef-ink-muted mt-0.5 leading-snug">
                      {item.tip}
                    </p>
                  )}
                </div>
              </div>
              {!item.passed && (
                <button
                  type="button"
                  onClick={() => onJumpToSection(item.sectionHint)}
                  className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#93C5FD] bg-[#DCEFFB] px-2.5 py-1 text-[11px] font-bold text-[#1C1917] hover:bg-[#c5e4f8] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Fix
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 2. Template & Smart Layout Recommendation */}
      <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/85 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] uppercase tracking-wide">
            <LayoutTemplate className="w-4 h-4 shrink-0 text-[#37471F]" />
            Layout &amp; Density Auto-Suggestion
          </div>
          <span className="font-mono-tabular text-[11px] font-semibold text-[#37471F]">
            ~{layoutRecommendation.estimatedWords} words
          </span>
        </div>

        <p className="text-xs text-[#1E293B] leading-relaxed">
          Recommended: <strong>{layoutRecommendation.templateName}</strong> with{' '}
          <strong className="capitalize">{layoutRecommendation.recommendedFontSize}</strong>{' '}
          density. {layoutRecommendation.reason}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {layoutRecommendation.alreadyOptimal ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E293B]">
              <CheckCircle2 className="w-4 h-4 text-[#0E7C86]" />
              Current layout matches recommendation
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                onChange((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    template: layoutRecommendation.recommendedTemplate,
                    fontSize: layoutRecommendation.recommendedFontSize,
                    smartLayout: true,
                  },
                }));
                onToast(
                  `Applied ${layoutRecommendation.templateName} (${layoutRecommendation.recommendedFontSize}).`
                );
              }}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border-[#D97706] bg-[#F5A000] px-3.5 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Apply Recommended Layout
            </button>
          )}

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.smartLayout}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, smartLayout: e.target.checked },
                }))
              }
              className="accent-[#92400E]"
            />
            Smart Fit A4 Auto-Spacing
          </label>
        </div>
      </div>

      {/* 3. Actionable Content & Impact Suggestions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 ef-ink-amber" />
            <h3 className="font-display text-sm font-bold ef-ink">
              Content &amp; Impact Suggestions
            </h3>
          </div>
          <span className="font-mono-tabular text-xs ef-ink-muted">
            {analysis.contentSuggestions.length} actionable
          </span>
        </div>

        {analysis.contentSuggestions.length === 0 ? (
          <div className="rounded-xl border border-[#DCD3E8] ef-card p-5 text-center space-y-1.5">
            <CheckCircle2 className="w-6 h-6 text-[#0E7C86] mx-auto" />
            <div className="text-sm font-semibold ef-ink">
              Strong, quantified phrasing across your CV
            </div>
            <p className="text-xs ef-ink-muted">
              No weak passive openers or missing summaries detected. Add new work experience or project items anytime for fresh suggestions.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {analysis.contentSuggestions.map((sug) => (
              <div
                key={sug.id}
                className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/85 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#1C1917]">{sug.title}</div>
                    <p className="text-[11px] text-[#37471F] mt-0.5 leading-snug">
                      {sug.reason}
                    </p>
                  </div>
                </div>

                {sug.originalText && (
                  <div className="rounded-lg bg-white/85 border border-[#DCD3E8] px-3 py-2 text-xs text-[#57534E]">
                    <span className="font-semibold text-[#1C1917]">Current: </span>
                    <span className="line-through">{sug.originalText}</span>
                  </div>
                )}

                <div className="rounded-lg bg-white border border-[#92400E]/35 px-3 py-2 text-xs text-[#1C1917] leading-relaxed whitespace-pre-line">
                  <span className="font-semibold text-[#92400E]">Suggested: </span>
                  {sug.suggestedText}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onChange(sug.apply);
                      onToast(`Applied: ${sug.title}`);
                    }}
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border-[#D97706] bg-[#F5A000] px-3.5 py-1.5 text-xs font-bold text-[#1C1917] hover:bg-[#DC8F00] cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    {sug.applyLabel}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
