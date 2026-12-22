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
  Upload,
} from 'lucide-react';
import {
  ACCENT_PRESETS,
  CVState,
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORIES,
  TemplateCatalogItem,
  TemplateCategory,
  TemplateId,
} from '../../types/cv';
import { LiveTemplateThumbnail } from '../preview/LiveTemplateThumbnail';
import {
  JobCategorySelection,
  JobCategorySelector,
} from '../modals/JobCategoryDrawer';
import { getReadableTextOnBg } from '../../utils/colorContrast';

interface FrontShowcaseProps {
  state: CVState;
  readinessScore: number;
  selectedJobCategory?: string;
  onSelectTemplateAndEdit: (templateId: TemplateId) => void;
  onPreviewTemplateInHero: (templateId: TemplateId) => void;
  onSelectJobCategory: (selection: JobCategorySelection) => void;
  onChangeAccent: (hex: string) => void;
  onStartEditing: () => void;
  onOpenUpload: () => void;
  onOpenScanner: () => void;
  onOpenSocialAutoPlace: () => void;
  onOpenCoverLetter: () => void;
  onOpenSectionOrder: () => void;
  hiddenTemplateIds?: TemplateId[];
}

interface TemplateShelf {
  id: string;
  title: string;
  subtitle: string;
  templateIds: TemplateId[];
}

const RESOLVED_SHELVES: TemplateShelf[] = [
  {
    id: 'shelf-simple',
    title: 'Clean ATS & Timeless Single-Column',
    subtitle: 'Crisp single-column resumes with clear typographic hierarchy and high ATS readability.',
    templateIds: [
      'classic-clear',
      'true-blue',
      'minimal-corporate',
      'nordic-minimal',
      'vienna-classic',
      'slate-timeline',
      'stockholm-clean',
      'editorial-serif',
    ],
  },
  {
    id: 'shelf-pro',
    title: 'Modern Sidebar & Executive Layouts',
    subtitle: 'Balanced dual-column structures with clean skill rails, clear timelines, and sharp headers.',
    templateIds: [
      'classic-sidebar',
      'pro-executive',
      'sapphire-executive',
      'modern-header',
      'pacific-split',
      'oxford-academic',
      'dublin-tech',
      'skilled-hospitality',
    ],
  },
  {
    id: 'shelf-latest',
    title: 'Contemporary & Editorial Grids',
    subtitle: 'Modern studio layouts with crisp dividers, balanced proportions, and refined typography.',
    templateIds: [
      'clean-emerald',
      'berlin-modern',
      'toronto-corporate',
      'tokyo-minimal',
      'amber-compact',
      'swiss-grid',
      'executive-slate',
      'creative-horizon',
    ],
  },
  {
    id: 'shelf-photo-compact',
    title: 'Photo & Compact Single-Page Layouts',
    subtitle: 'Framed portrait headers, dense single-page resumes, and structured technical skill matrices.',
    templateIds: [
      'atlantic-blue',
      'mercury-flow',
      'corporate-two-tone',
      'metro-right-bar',
      'it-skill-matrix',
      'mono-compact',
      'academic-technical',
      'academic-research',
    ],
  },
];

export const FrontShowcase: React.FC<FrontShowcaseProps> = ({
  state,
  readinessScore,
  selectedJobCategory,
  onSelectTemplateAndEdit,
  onSelectJobCategory,
  onChangeAccent,
  onStartEditing,
  onOpenUpload,
  onOpenScanner,
  onOpenSocialAutoPlace,
  onOpenCoverLetter,
  onOpenSectionOrder,
  hiddenTemplateIds = [],
}) => {
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory>('all');
  const [groupByCategory, setGroupByCategory] = useState<boolean>(true);

  const activeCatalog = useMemo(() => {
    const hiddenSet = new Set(hiddenTemplateIds);
    const filtered = TEMPLATE_CATALOG.filter((item) => !hiddenSet.has(item.id));
    return filtered.length > 0 ? filtered : TEMPLATE_CATALOG;
  }, [hiddenTemplateIds]);

  const catalogById = useMemo(() => {
    const map = new Map<TemplateId, TemplateCatalogItem>();
    activeCatalog.forEach((item) => map.set(item.id, item));
    return map;
  }, [activeCatalog]);

  const categoryCounts = useMemo(() => {
    const counts: Record<TemplateCategory, number> = {
      all: activeCatalog.length,
      simple: 0,
      pro: 0,
      latest: 0,
      popular: 0,
      photo: 0,
      compact: 0,
    };
    activeCatalog.forEach((tpl) => {
      tpl.categories.forEach((c) => {
        if (counts[c] !== undefined) {
          counts[c] += 1;
        }
      });
    });
    return counts;
  }, [activeCatalog]);

  const filteredTemplates = useMemo(() => {
    if (categoryFilter === 'all') return activeCatalog;
    return activeCatalog.filter((tpl) => tpl.categories.includes(categoryFilter));
  }, [activeCatalog, categoryFilter]);

  const renderTemplateCard = (tpl: TemplateCatalogItem) => {
    const active = state.settings.template === tpl.id;
    return (
      <button
        key={tpl.id}
        type="button"
        onClick={() => onSelectTemplateAndEdit(tpl.id)}
        aria-pressed={active}
        className={`group text-left rounded-2xl border p-3 sm:p-3.5 transition-all duration-200 cursor-pointer flex flex-col ${
          active
            ? 'ef-subplate-lemon border-[#C99B3B] ring-2 ring-[#0F4E77]/20 shadow-[0_10px_26px_rgba(55,37,22,0.12)]'
            : 'ef-card border-[#E2D4C2] hover:border-[#0F4E77]/70 hover:shadow-[0_16px_32px_rgba(55,37,22,0.11)] hover:-translate-y-1'
        }`}
      >
        <div className="relative w-full">
          <LiveTemplateThumbnail templateId={tpl.id} state={state} />
          {active ? (
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-[#FBD271] border border-[#C99B3B] px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase text-[#372516] shadow-sm">
              <Check className="w-3 h-3 text-[#372516]" />
              Active
            </span>
          ) : (
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded-lg bg-[#0F4E77] border border-[#0A3856] px-3.5 py-1.5 text-xs font-bold text-white shadow-md whitespace-nowrap">
              Use Template
            </span>
          )}
        </div>

        <div className="mt-3 px-0.5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold tracking-wider uppercase text-[#372516] group-hover:text-[#0F4E77] transition-colors truncate">
                {tpl.uppercaseTitle}
              </span>
              <span className="text-[11px] font-semibold text-[#6B5544] shrink-0">
                {tpl.categoryLabel}
              </span>
            </div>
            <p className="text-xs text-[#6B5544] mt-1 leading-relaxed line-clamp-2">
              {tpl.subtitle}
            </p>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto workspace-scroll ef-workspace">
      {/* =================================================================
          HERO SECTION: BRIGHT LOW-GLARE WORKSPACE FRAMING ELEVATED CARD
          ================================================================= */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-4">
        <div className="rounded-2xl border border-[#DFD2C0] ef-card px-6 sm:px-9 lg:px-12 py-8 sm:py-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#0F4E77]">
                Light Editorial Atelier · True-to-Scale A4
              </div>
              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-[#372516] leading-[1.14] [text-wrap:balance]">
                Craft a Refined Resume with Print-Exact Precision
              </h1>
              <p className="text-sm sm:text-[15px] text-[#6B5544] leading-relaxed max-w-xl">
                Choose from 32 clean studio resume layouts, import an existing PDF or Word file, refine typography and accents, and export crisp A4 PDFs.
              </p>
            </div>

            {/* Quiet Proof Strip inside Rounded Sub-Plate */}
            <div className="ef-subplate-honey grid grid-cols-3 divide-x divide-[#D8C7B2] rounded-2xl px-5 py-3.5 shrink-0 self-start lg:self-auto">
              <div className="pr-3 text-center">
                <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#372516]">
                  {activeCatalog.length}
                </div>
                <div className="text-[11px] font-semibold text-[#6B5544]">Layouts</div>
              </div>
              <div className="px-3 text-center">
                <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#0F4E77]">
                  {readinessScore}%
                </div>
                <div className="text-[11px] font-semibold text-[#6B5544]">Readiness</div>
              </div>
              <div className="pl-3 text-center">
                <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#526E42]">A4 1:1</div>
                <div className="text-[11px] font-semibold text-[#6B5544]">Print Exact</div>
              </div>
            </div>
          </div>

          {/* Primary & Quick-Start Actions + Job Category aligned in clean rounded sub-plates */}
          <div className="space-y-3 pt-1 max-w-xl">
            <div className="ef-subplate-gray rounded-2xl p-1.5 flex flex-wrap items-center gap-2 w-full sm:w-fit shadow-[0_2px_6px_rgba(55,37,22,0.06)]">
              <button
                type="button"
                onClick={onStartEditing}
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border-[#C99B3B] bg-[#FBD271] px-5 py-2 text-sm font-bold text-[#372516] hover:bg-[#F5C553] whitespace-nowrap cursor-pointer"
              >
                <span>Open Live CV Editor</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenUpload}
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border-[#6F8B5D] bg-[#89A377] px-4.5 py-2 text-sm font-bold text-[#372516] hover:bg-[#7D976B] whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#372516] shrink-0" />
                <span>Upload CV</span>
              </button>

              <button
                type="button"
                onClick={onOpenSocialAutoPlace}
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border-[#0A3856] bg-[#0F4E77] px-4 py-2 text-sm font-bold text-white hover:bg-[#0B3C5C] whitespace-nowrap cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-white shrink-0" />
                <span>LinkedIn Auto-Place</span>
              </button>
            </div>

            {/* Single Clean Job Category Selector Box -> Drawer */}
            <JobCategorySelector
              selectedLabel={selectedJobCategory}
              onSelect={onSelectJobCategory}
            />
          </div>
        </div>
      </section>

      {/* =================================================================
          CATEGORY-WISE LIVE A4 TEMPLATE GALLERY
          ================================================================= */}
      <section
        id="front-templates"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12 space-y-6"
      >
        {/* Section Header + Live Accent Swatches */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#372516]">
              Curated Studio Resume Templates
            </h2>
            <p className="text-sm text-[#6B5544] mt-1">
              Every miniature A4 card reflects your real profile at true document scale — click any layout to apply without losing data.
            </p>
          </div>

          {/* Live Accent Palette Switcher inside Rounded Sub-Plate */}
          <div className="ef-subplate-honey h-10 inline-flex items-center gap-2 rounded-xl px-3.5 shrink-0 self-start md:self-auto shadow-[0_2px_6px_rgba(55,37,22,0.08)]">
            <span className="text-xs font-bold text-[#372516] mr-1 whitespace-nowrap">Accent:</span>
            {ACCENT_PRESETS.map((preset) => {
              const active =
                state.settings.accentColor.toLowerCase() === preset.hex.toLowerCase();
              const checkColor = getReadableTextOnBg(preset.hex);
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => onChangeAccent(preset.hex)}
                  title={preset.name}
                  aria-label={`Apply ${preset.name} accent color`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center shrink-0 ${
                    active
                      ? 'border-[#372516] scale-110 shadow-xs'
                      : 'border-white ring-1 ring-[#D8C7B2] hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" style={{ color: checkColor }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Filter Bar + View Toggle inside Rounded Sub-Plate */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 ef-card border rounded-2xl p-3 shadow-[0_2px_8px_rgba(55,37,22,0.06)]">
          <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="bg-[#EDE6DA] border border-[#D8C7B2]/80 rounded-[14px] p-1 flex items-center gap-1 min-w-max md:min-w-0 md:flex-wrap">
              {TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FBD271] text-[#372516] border border-[#C99B3B]/80'
                        : 'text-[#6B5544] border border-transparent hover:bg-[#FAF8F5] hover:text-[#372516]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#372516]' : 'text-[#6B5544]'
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
            <div className="ef-subplate-gray grid grid-cols-2 md:inline-flex items-center gap-1 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setGroupByCategory(true)}
                className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  groupByCategory
                    ? 'bg-[#FBD271] text-[#372516] border border-[#C99B3B] shadow-xs'
                    : 'text-[#6B5544] hover:text-[#372516]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>By Category</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupByCategory(false)}
                className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  !groupByCategory
                    ? 'bg-[#FBD271] text-[#372516] border border-[#C99B3B] shadow-xs'
                    : 'text-[#6B5544] hover:text-[#372516]'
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
              if (items.length === 0) return null;
              return (
                <div key={shelf.id} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[var(--border-warm)] pb-2.5">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono-tabular text-xs font-bold text-[#0F4E77]">
                        0{shelfIndex + 1}.
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#372516]">
                        {shelf.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#6B5544]">{shelf.subtitle}</p>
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
          SMART WORKFLOW TOOLS STRIP
          ================================================================= */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-12">
        <div className="mb-6">
          <h2 className="font-editorial text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#372516]">
            Built for Fast, Effortless Applications
          </h2>
          <p className="text-sm text-[#6B5544] mt-1">
            Edit freely in Guest Mode, scan NID/Passport or import PDF/DOC resumes locally, and export clean A4 documents anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          <div className="rounded-2xl border ef-card p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(55,37,22,0.06)] hover:shadow-[0_10px_24px_rgba(55,37,22,0.1)] transition-shadow">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#E7F0E2] border border-[#89A377] text-[#372516] flex items-center justify-center">
                <FileScan className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#372516]">
                Scan NID / Passport &amp; PDF / DOC
              </h3>
              <p className="text-xs sm:text-[13px] text-[#6B5544] leading-relaxed">
                3-in-1 scanner: read NID cards, decode Passport MRZ lines, or upload a saved PDF/DOC CV to map and render immediately into any template.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[var(--border-soft)]">
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4E77] hover:underline cursor-pointer"
              >
                <span>Open 3-in-1 Scanner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border ef-card p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(55,37,22,0.06)] hover:shadow-[0_10px_24px_rgba(55,37,22,0.1)] transition-shadow">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#0F4E77] border border-[#0A3856] text-white flex items-center justify-center">
                <Link2 className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#372516]">
                LinkedIn &amp; Social Auto-Place
              </h3>
              <p className="text-xs sm:text-[13px] text-[#6B5544] leading-relaxed">
                Normalize LinkedIn, GitHub, Behance, and portfolio URLs or paste profile text to safely merge experience, education, and skills with zero overwrites.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[var(--border-soft)]">
              <button
                type="button"
                onClick={onOpenSocialAutoPlace}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4E77] hover:underline cursor-pointer"
              >
                <span>Open Social Auto-Place</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border ef-card p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_rgba(55,37,22,0.06)] hover:shadow-[0_10px_24px_rgba(55,37,22,0.1)] transition-shadow">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#F7E8D4] border border-[#E7BD8B] text-[#372516] flex items-center justify-center">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#372516]">
                Drag-and-Drop Order &amp; Cover Letter
              </h3>
              <p className="text-xs sm:text-[13px] text-[#6B5544] leading-relaxed">
                Reorder CV sections via drag-and-drop, customize 4 color zones with WCAG contrast checks, auto-draft a matching Cover Letter, and tailor to any job description.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[var(--border-soft)] flex items-center gap-4">
              <button
                type="button"
                onClick={onOpenCoverLetter}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4E77] hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Cover Letter</span>
              </button>
              <button
                type="button"
                onClick={onOpenSectionOrder}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4E77] hover:underline cursor-pointer"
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
