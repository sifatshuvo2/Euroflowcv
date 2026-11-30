import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileScan,
  FileText,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Link2,
  Sparkles,
} from 'lucide-react';
import {
  ACCENT_PRESETS,
  CVState,
  ROLE_PRESETS,
  RolePresetId,
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORIES,
  TemplateCatalogItem,
  TemplateCategory,
  TemplateId,
} from '../../types/cv';
import { LiveTemplateThumbnail } from '../preview/LiveTemplateThumbnail';

interface FrontShowcaseProps {
  state: CVState;
  readinessScore: number;
  onSelectTemplateAndEdit: (templateId: TemplateId) => void;
  onPreviewTemplateInHero: (templateId: TemplateId) => void;
  onApplyRolePreset: (presetId: RolePresetId) => void;
  onChangeAccent: (hex: string) => void;
  onStartEditing: () => void;
  onOpenScanner: () => void;
  onOpenSocialAutoPlace: () => void;
  onOpenCoverLetter: () => void;
  onOpenSectionOrder: () => void;
}

interface TemplateShelf {
  id: string;
  title: string;
  subtitle: string;
  templateIds: TemplateId[];
}

const RESOLVED_SHELVES: TemplateShelf[] = [
  {
    id: 'shelf-popular',
    title: 'Popular FlowCV Classics',
    subtitle: 'Most-chosen executive and modern templates with balanced typography and clean scannability.',
    templateIds: ['classic-clear', 'atlantic-blue', 'mercury-flow', 'true-blue'],
  },
  {
    id: 'shelf-europass',
    title: 'Official Europass & EU Mobility',
    subtitle: 'Structured for European Union hiring with CEFR language tables, DigComp skills, and licence spotlight.',
    templateIds: ['classic-sidebar', 'modern-header', 'europass-executive', 'skilled-hospitality'],
  },
  {
    id: 'shelf-modern-photo',
    title: 'Modern Editorial & Two-Column',
    subtitle: 'Executive right rails, architectural Swiss grids, and portrait-forward modern FlowCV layouts.',
    templateIds: ['swiss-grid', 'executive-slate', 'creative-horizon', 'metro-right-bar'],
  },
  {
    id: 'shelf-minimal-classic',
    title: 'Simple, Minimal & Classic Portrait',
    subtitle: 'Calm ATS-friendly layouts, publication serif elegance, and structured career timelines.',
    templateIds: ['minimal-corporate', 'nordic-minimal', 'editorial-serif', 'corporate-two-tone'],
  },
  {
    id: 'shelf-compact-academic',
    title: 'Compact, Technical & Academic Research',
    subtitle: 'Dense single-page power resumes, 3-column engineering matrices, and EQF research layouts.',
    templateIds: ['it-skill-matrix', 'mono-compact', 'academic-technical', 'academic-research'],
  },
];

const HERO_QUICK_PICKS: TemplateId[] = ['atlantic-blue', 'swiss-grid', 'classic-sidebar'];

export const FrontShowcase: React.FC<FrontShowcaseProps> = ({
  state,
  readinessScore,
  onSelectTemplateAndEdit,
  onPreviewTemplateInHero,
  onApplyRolePreset,
  onChangeAccent,
  onStartEditing,
  onOpenScanner,
  onOpenSocialAutoPlace,
  onOpenCoverLetter,
  onOpenSectionOrder,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory>('all');
  const [groupByCategory, setGroupByCategory] = useState<boolean>(true);

  const catalogById = useMemo(() => {
    const map = new Map<TemplateId, TemplateCatalogItem>();
    TEMPLATE_CATALOG.forEach((item) => map.set(item.id, item));
    return map;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<TemplateCategory, number> = {
      all: TEMPLATE_CATALOG.length,
      popular: 0,
      simple: 0,
      modern: 0,
      europass: 0,
      photo: 0,
      compact: 0,
    };
    TEMPLATE_CATALOG.forEach((tpl) => {
      tpl.categories.forEach((c) => {
        counts[c] += 1;
      });
    });
    return counts;
  }, []);

  const filteredTemplates = useMemo(() => {
    if (categoryFilter === 'all') return TEMPLATE_CATALOG;
    return TEMPLATE_CATALOG.filter((tpl) => tpl.categories.includes(categoryFilter));
  }, [categoryFilter]);

  const activeTemplateMeta =
    catalogById.get(state.settings.template) ?? TEMPLATE_CATALOG[0];

  const renderTemplateCard = (tpl: TemplateCatalogItem) => {
    const active = state.settings.template === tpl.id;
    return (
      <button
        key={tpl.id}
        type="button"
        onClick={() => onSelectTemplateAndEdit(tpl.id)}
        aria-pressed={active}
        className={`group text-left rounded-2xl border p-3 sm:p-3.5 transition-all duration-200 cursor-pointer flex flex-col bg-white ${
          active
            ? 'border-[#25B9C5] ring-2 ring-[#25B9C5]/35 shadow-[0_10px_24px_rgba(37,185,197,0.14)]'
            : 'border-[#CBD5E1]/90 shadow-[0_2px_8px_rgba(30,58,95,0.04)] hover:border-[#0F5C6E]/70 hover:shadow-[0_14px_28px_rgba(30,58,95,0.11)] hover:-translate-y-0.5'
        }`}
      >
        <div className="relative w-full">
          <LiveTemplateThumbnail templateId={tpl.id} state={state} />
          {active ? (
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-[#1E3A5F] px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase text-white shadow-sm">
              <Check className="w-3 h-3 text-[#25B9C5]" />
              Active
            </span>
          ) : (
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded-lg bg-[#F5A000] px-3.5 py-1.5 text-xs font-bold text-[#141B24] shadow-md whitespace-nowrap">
              Use Template
            </span>
          )}
        </div>

        <div className="mt-3 px-0.5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold tracking-wider uppercase text-[#1E3A5F] group-hover:text-[#0F5C6E] transition-colors truncate">
                {tpl.uppercaseTitle}
              </span>
              <span className="text-[11px] font-medium text-[#64748B] shrink-0">
                {tpl.categoryLabel}
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed line-clamp-2">
              {tpl.subtitle}
            </p>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto workspace-scroll bg-[#DCE0E5]">
      {/* =================================================================
          HERO SECTION: 80% GRAY BACKDROP FRAMING CRISP WHITE EXECUTIVE CARD
          ================================================================= */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-4">
        <div className="rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_8px_28px_rgba(30,58,95,0.06)] px-5 sm:px-8 lg:px-10 py-7 sm:py-9 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#0F5C6E] tracking-wide">
              <span>FlowCV Live Studio</span>
              <span className="text-[#94A3B8]" aria-hidden="true">·</span>
              <span>Official Europass CEFR &amp; DigComp</span>
              <span className="text-[#94A3B8]" aria-hidden="true">·</span>
              <span>Guest Edit + Account Sync</span>
            </div>

            <h1 className="font-display text-[1.75rem] sm:text-4xl xl:text-[2.65rem] font-bold tracking-tight text-[#1E3A5F] leading-[1.14] [text-wrap:balance] max-w-2xl">
              Craft an Executive Europass &amp; Modern CV with Live A4 Precision
            </h1>

            <p className="text-sm sm:text-[15px] text-[#4A5568] leading-relaxed max-w-xl">
              Pick from 20 curated FlowCV and Europass templates, scan NID/Passport or upload an
              existing PDF/DOC CV to render instantly, customize multi-zone colors, and export
              exact A4 PDFs.
            </p>

            {/* Primary & Quick-Start Actions — Clean Responsive Row / Full-Width Mobile Stack */}
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onStartEditing}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A000] px-5 py-2.5 text-sm font-bold text-[#141B24] hover:bg-[#DC8F00] shadow-xs hover:shadow-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <span>Open Live CV Editor</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenScanner}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#E8EBCB] px-4 py-2.5 text-sm font-bold text-[#2B4C3F] hover:bg-[#dfe4bc] transition-all whitespace-nowrap cursor-pointer"
              >
                <FileScan className="w-4 h-4 text-[#0F5C6E] shrink-0" />
                <span>Scan NID / Passport</span>
              </button>

              <button
                type="button"
                onClick={onOpenSocialAutoPlace}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E3A5F] hover:border-[#0F5C6E] hover:bg-[#F4F6F8] transition-all whitespace-nowrap cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-[#0F5C6E] shrink-0" />
                <span>LinkedIn Auto-Place</span>
              </button>
            </div>

            {/* Role / Job-Target Starter Presets */}
            <div className="pt-2 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Quick-Start Role Presets
              </div>
              <div className="flex flex-wrap gap-2">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyRolePreset(preset.id)}
                    className="h-9 inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#1E3A5F] hover:border-[#25B9C5] hover:bg-[#E6F7F8] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quiet Unboxed Proof & Readiness Strip */}
            <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-3 divide-x divide-[#E2E8F0] max-w-lg">
              <div className="pr-3">
                <div className="font-mono-tabular text-xl font-bold text-[#1E3A5F]">
                  {TEMPLATE_CATALOG.length}
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">Live A4 Templates</div>
              </div>
              <div className="px-4">
                <div className="font-mono-tabular text-xl font-bold text-[#0F5C6E]">
                  {readinessScore}%
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">Draft Readiness</div>
              </div>
              <div className="pl-4">
                <div className="font-mono-tabular text-xl font-bold text-[#2B4C3F]">A4 1:1</div>
                <div className="text-xs text-[#64748B] mt-0.5">Exact PDF Print</div>
              </div>
            </div>
          </div>

          {/* Right Live Interactive A4 Stage */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#CBD5E1] bg-[#E2E6EC] p-4 sm:p-5">
              {/* Stage Header */}
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#64748B]">
                    Live A4 Preview
                  </div>
                  <div className="font-display text-xs font-bold uppercase tracking-wider text-[#1E3A5F] truncate">
                    {activeTemplateMeta.uppercaseTitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStartEditing}
                  className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E3A5F] px-3.5 text-xs font-semibold text-white hover:bg-[#0F5C6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Edit This Design</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#25B9C5] shrink-0" />
                </button>
              </div>

              {/* Actual Scaled-Down Live A4 Miniature */}
              <div
                onClick={onStartEditing}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartEditing();
                  }
                }}
                className="cursor-pointer rounded-xl shadow-[0_16px_36px_rgba(30,58,95,0.14)] transition-transform duration-200 hover:scale-[1.01] max-w-[330px] mx-auto"
                title="Click to open live A4 editor"
              >
                <LiveTemplateThumbnail templateId={state.settings.template} state={state} />
              </div>

              {/* Symmetrical 3-Column Quick Preview Switcher */}
              <div className="mt-4 space-y-2">
                <div className="text-[11px] font-semibold text-[#64748B]">
                  Quick preview templates
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {HERO_QUICK_PICKS.map((tplId) => {
                    const meta = catalogById.get(tplId);
                    if (!meta) return null;
                    const active = state.settings.template === tplId;
                    return (
                      <button
                        key={tplId}
                        type="button"
                        onClick={() => onPreviewTemplateInHero(tplId)}
                        className={`h-8 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                          active
                            ? 'bg-[#1E3A5F] text-white shadow-xs'
                            : 'bg-white border border-[#CBD5E1] text-[#4A5568] hover:border-[#0F5C6E] hover:text-[#1E3A5F]'
                        }`}
                      >
                        {meta.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          CATEGORY-WISE FLOWCV LIVE A4 TEMPLATE GALLERY
          ================================================================= */}
      <section
        id="front-templates"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12 space-y-6"
      >
        {/* Section Header + Live Accent Swatches */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#1E3A5F]">
              Curated FlowCV &amp; Europass Templates
            </h2>
            <p className="text-sm text-[#4A5568] mt-1">
              Every miniature renders your actual CV live — click any card to apply and start editing without losing data.
            </p>
          </div>

          {/* Live Accent Palette Switcher */}
          <div className="h-10 inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 shrink-0 self-start md:self-auto shadow-[0_1px_4px_rgba(30,58,95,0.04)]">
            <span className="text-xs font-semibold text-[#4A5568] mr-1 whitespace-nowrap">Accent Color:</span>
            {ACCENT_PRESETS.map((preset) => {
              const active =
                state.settings.accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => onChangeAccent(preset.hex)}
                  title={preset.name}
                  aria-label={`Apply ${preset.name} accent color`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center shrink-0 ${
                    active
                      ? 'border-[#25B9C5] scale-110 shadow-xs'
                      : 'border-white ring-1 ring-[#CBD5E1] hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && <Check className="w-3 h-3 text-white drop-shadow-xs" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* FlowCV Category Filter Pill Bar + View Toggle — Clean Horizontal Scroll on Mobile */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#CBD5E1] rounded-2xl p-3 shadow-[0_2px_8px_rgba(30,58,95,0.04)]">
          <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="flex items-center gap-1.5 min-w-max md:min-w-0 md:flex-wrap">
              {TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-xs'
                        : 'bg-[#F4F6F8] text-[#4A5568] border-transparent hover:border-[#0F5C6E]/40 hover:text-[#1E3A5F] hover:bg-white'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#25B9C5]' : 'text-[#64748B]'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {categoryFilter === 'all' && (
            <div className="grid grid-cols-2 md:inline-flex items-center gap-1 bg-[#E2E6EC] p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setGroupByCategory(true)}
                className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  groupByCategory
                    ? 'bg-white text-[#1E3A5F] shadow-xs'
                    : 'text-[#4A5568] hover:text-[#141B24]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>By Category</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupByCategory(false)}
                className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  !groupByCategory
                    ? 'bg-white text-[#1E3A5F] shadow-xs'
                    : 'text-[#4A5568] hover:text-[#141B24]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>All Grid</span>
              </button>
            </div>
          )}
        </div>

        {/* Category-Wise Shelves OR Filtered Responsive Grid */}
        {categoryFilter === 'all' && groupByCategory ? (
          <div className="space-y-10">
            {RESOLVED_SHELVES.map((shelf, shelfIndex) => {
              const items = shelf.templateIds
                .map((id) => catalogById.get(id))
                .filter((x): x is TemplateCatalogItem => Boolean(x));
              return (
                <div key={shelf.id} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#DCE2E8] pb-2.5">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono-tabular text-xs font-bold text-[#0F5C6E]">
                        0{shelfIndex + 1}.
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#1E3A5F]">
                        {shelf.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#64748B]">{shelf.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                    {items.map(renderTemplateCard)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredTemplates.map(renderTemplateCard)}
          </div>
        )}
      </section>

      {/* =================================================================
          SMART WORKFLOW TOOLS STRIP (GRAY BACKDROP + ELEVATED WHITE CARDS)
          ================================================================= */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-12">
        <div className="mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A5F]">
            Built for Fast European &amp; International Applications
          </h2>
          <p className="text-sm text-[#4A5568] mt-1">
            Edit freely in Guest Mode, scan NID/Passport or import PDF/DOC resumes locally, then sign in to save &amp; export.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(30,58,95,0.04)] hover:shadow-[0_10px_24px_rgba(30,58,95,0.08)] transition-shadow">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#E8EBCB] text-[#2B4C3F] flex items-center justify-center">
                <FileScan className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#1E3A5F]">
                Scan NID / Passport &amp; PDF / DOC
              </h3>
              <p className="text-xs sm:text-[13px] text-[#4A5568] leading-relaxed">
                3-in-1 scanner: read NID cards, decode Passport MRZ lines, or upload a saved PDF/DOC CV to map and render immediately into any template.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C6E] hover:text-[#1E3A5F] transition-colors cursor-pointer"
              >
                <span>Open 3-in-1 Scanner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(30,58,95,0.04)] hover:shadow-[0_10px_24px_rgba(30,58,95,0.08)] transition-shadow">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#1E3A5F] text-[#25B9C5] flex items-center justify-center">
                <Link2 className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#1E3A5F]">
                LinkedIn &amp; Social Auto-Place
              </h3>
              <p className="text-xs sm:text-[13px] text-[#4A5568] leading-relaxed">
                Normalize LinkedIn, GitHub, Behance, and portfolio URLs or paste profile text to safely merge experience, education, and skills with zero overwrites.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onOpenSocialAutoPlace}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C6E] hover:text-[#1E3A5F] transition-colors cursor-pointer"
              >
                <span>Open Social Auto-Place</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(30,58,95,0.04)] hover:shadow-[0_10px_24px_rgba(30,58,95,0.08)] transition-shadow">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#E6F7F8] text-[#0F5C6E] flex items-center justify-center">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#1E3A5F]">
                Drag-and-Drop Order &amp; Cover Letter
              </h3>
              <p className="text-xs sm:text-[13px] text-[#4A5568] leading-relaxed">
                Reorder CV sections via drag-and-drop, customize 4 color zones with WCAG contrast checks, auto-draft a matching Cover Letter, and tailor to any job description.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[#E2E8F0] flex items-center gap-4">
              <button
                type="button"
                onClick={onOpenCoverLetter}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C6E] hover:text-[#1E3A5F] transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Cover Letter</span>
              </button>
              <button
                type="button"
                onClick={onOpenSectionOrder}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5C6E] hover:text-[#1E3A5F] transition-colors cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>Section Order</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
