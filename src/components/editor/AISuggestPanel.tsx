import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  LayoutTemplate,
  Plus,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';
import { CVState } from '../../types/cv';
import { createId } from '../../store/cvState';
import { analyzeCV, ReadinessCheckItem } from '../../utils/aiSuggestEngine';

interface AISuggestPanelProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
  onJumpToSection: (section: ReadinessCheckItem['sectionHint']) => void;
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
  onToast,
}) => {
  const analysis = useMemo(() => analyzeCV(state), [state]);
  const { layoutRecommendation } = analysis;
  const [jobDescription, setJobDescription] = useState('');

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
      <div>
        <h2 className="font-display text-base font-bold text-[#1E3A5F]">
          AI Auto-Suggest &amp; Job Tailoring Assistant
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Real-time client-side analysis of Europass completeness, bullet impact, ATS keyword match, and A4 template fit.
        </p>
      </div>

      {/* Job Description Tailoring Helper */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
            <Target className="w-4 h-4 text-[#0F5C6E]" />
            Job Description Tailoring Helper
          </div>
          {jdAnalysis && (
            <span className="font-mono-tabular text-xs font-bold text-[#0F5C6E] bg-[#E6F7F8] border border-[#25B9C5]/40 px-2 py-0.5 rounded-md">
              {jdAnalysis.matchPercent}% ATS Match
            </span>
          )}
        </div>

        <textarea
          rows={3}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste a target job description here to inspect keyword coverage, missing skills, and tailor your CV summary..."
          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none"
        />

        {jdAnalysis && (
          <div className="space-y-2.5 pt-1">
            {jdAnalysis.missing.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#7A4F00]">
                  Missing Keywords (click to add to Skills):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {jdAnalysis.missing.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => handleAddMissingSkill(kw)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#F2C96B] bg-[#FFF8E6] px-2 py-1 text-[11px] font-semibold text-[#7A4F00] hover:bg-[#F5A000] hover:text-[#141B24] transition-colors cursor-pointer"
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
                <div className="text-[11px] font-semibold text-[#2B4C3F]">
                  Already Matched in Your CV ({jdAnalysis.matched.length}):
                </div>
                <div className="flex flex-wrap gap-1">
                  {jdAnalysis.matched.map((kw) => (
                    <span
                      key={kw}
                      className="inline-block rounded-md border border-[#D4DAA8] bg-[#E8EBCB] px-2 py-0.5 text-[11px] font-medium text-[#2B4C3F]"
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3 py-1.5 text-xs font-bold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Tailor Summary with Top Keywords
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1. Europass Readiness Progress Card */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
              Europass Completeness Check
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              {analysis.passedCount} of {analysis.totalChecks} recommended Europass sections complete
            </p>
          </div>
          <span className="font-mono-tabular text-lg font-bold text-[#0E7C86]">
            {analysis.readinessScore}%
          </span>
        </div>

        {/* Cyan Progress Bar */}
        <div className="h-2 w-full rounded-full bg-[#F4F6F8] overflow-hidden border border-[#E2E8F0]">
          <div
            className="h-full bg-[#25B9C5] transition-all duration-200"
            style={{ width: `${analysis.readinessScore}%` }}
          />
        </div>

        {/* Checklist Items */}
        <div className="divide-y divide-[#F1F5F9] pt-1">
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
                  <div
                    className={`text-xs font-semibold ${
                      item.passed ? 'text-[#141B24]' : 'text-[#141B24]'
                    }`}
                  >
                    {item.label}
                  </div>
                  {!item.passed && (
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                      {item.tip}
                    </p>
                  )}
                </div>
              </div>
              {!item.passed && (
                <button
                  type="button"
                  onClick={() => onJumpToSection(item.sectionHint)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#25B9C5]/40 bg-[#E6F7F8] px-2.5 py-1 text-[11px] font-semibold text-[#0E7C86] hover:bg-[#25B9C5]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          <div className="flex items-center gap-2 text-xs font-bold text-[#3E461F] uppercase tracking-wide">
            <LayoutTemplate className="w-4 h-4 shrink-0" />
            Layout & Density Auto-Suggestion
          </div>
          <span className="font-mono-tabular text-[11px] font-semibold text-[#3E461F]">
            ~{layoutRecommendation.estimatedWords} words
          </span>
        </div>

        <p className="text-xs text-[#2E3516] leading-relaxed">
          Recommended: <strong>{layoutRecommendation.templateName}</strong> with{' '}
          <strong className="capitalize">{layoutRecommendation.recommendedFontSize}</strong>{' '}
          density. {layoutRecommendation.reason}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {layoutRecommendation.alreadyOptimal ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3E461F]">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Apply Recommended Layout
            </button>
          )}

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3E461F] cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.smartLayout}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, smartLayout: e.target.checked },
                }))
              }
              className="accent-[#25B9C5]"
            />
            Smart Fit A4 Auto-Spacing
          </label>
        </div>
      </div>

      {/* 3. Actionable Content & Impact Suggestions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#D98B00]" />
            <h3 className="font-display text-sm font-bold text-[#141B24]">
              Content & Impact Suggestions
            </h3>
          </div>
          <span className="font-mono-tabular text-xs text-[#64748B]">
            {analysis.contentSuggestions.length} actionable
          </span>
        </div>

        {analysis.contentSuggestions.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-center space-y-1.5">
            <CheckCircle2 className="w-6 h-6 text-[#0E7C86] mx-auto" />
            <div className="text-sm font-semibold text-[#141B24]">
              Strong, quantified phrasing across your CV
            </div>
            <p className="text-xs text-[#64748B]">
              No weak passive openers or missing summaries detected. Add new work experience or project items anytime for fresh suggestions.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {analysis.contentSuggestions.map((sug) => (
              <div
                key={sug.id}
                className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/65 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#141B24]">{sug.title}</div>
                    <p className="text-[11px] text-[#3E461F] mt-0.5 leading-snug">
                      {sug.reason}
                    </p>
                  </div>
                </div>

                {sug.originalText && (
                  <div className="rounded-lg bg-white/80 border border-[#E2E8F0] px-3 py-2 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#4A5568]">Current: </span>
                    <span className="line-through">{sug.originalText}</span>
                  </div>
                )}

                <div className="rounded-lg bg-white border border-[#25B9C5]/35 px-3 py-2 text-xs text-[#141B24] leading-relaxed whitespace-pre-line">
                  <span className="font-semibold text-[#0E7C86]">Suggested: </span>
                  {sug.suggestedText}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onChange(sug.apply);
                      onToast(`Applied: ${sug.title}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-1.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer"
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
