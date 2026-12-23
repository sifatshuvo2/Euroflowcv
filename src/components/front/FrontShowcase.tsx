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
  Pipette,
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
import { CustomColorPickerModal } from '../modals/CustomColorPickerModal';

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
  const [isColorPickerOpen, setIsColorPickerOpen] = useState<boolean>(false);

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
      <div key={tpl.id} className="flex flex-col min-w-0">
        <div className="a4-stack-card">
          <button
            type="button"
            onClick={() => onSelectTemplateAndEdit(tpl.id)}
            aria-pressed={active}
            aria-label={tpl.shortName}
            className={`w-full overflow-hidden rounded-[2px] border p-0 bg-white cursor-pointer ${
              active
                ? 'border-[#6D428F] ring-2 ring-[#6D428F]/50'
                : 'border-[#2B207E]/18 hover:border-[#6D428F]/65'
            }`}
          >
            <LiveTemplateThumbnail templateId={tpl.id} state={state} flush />
          </button>
        </div>
        <span
          className={`mt-2 block w-full text-center text-xs font-bold whitespace-nowrap overflow-hidden text-ellipsis ${
            active ? 'text-[#6D428F]' : 'text-[#2B207E]'
          }`}
        >
          {tpl.shortName}
        </span>
      </div>
    );
  };

  return (
    <div className="page-slide-right flex-1 overflow-y-auto workspace-scroll ef-workspace">
      {/* =================================================================
          HERO SECTION: LIGHT-OLIVE STUDIO TEMPLATE LAB
          ================================================================= */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-4">
        <div className="rounded-[20px] border border-[var(--border-warm)] bento-plate px-5 sm:px-9 lg:px-12 py-7 sm:py-9 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6D428F]">
                Editorial CV Studio · True-to-Scale A4 Template Lab
              </div>
              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-[#2B207E] leading-[1.14] [text-wrap:balance]">
                Craft a Refined Resume with Print-Exact Precision
              </h1>
              <p className="text-sm sm:text-[15px] text-[#544B7D] leading-relaxed max-w-xl">
                Choose from 32 clean FlowCV-style layouts, import an existing PDF or Word file, refine typography and accents, and export crisp A4 PDFs.
              </p>
            </div>

            {/* Proof Strip inside Rounded Sub-Plate */}
            <div className="ef-subplate-honey grid grid-cols-3 divide-x divide-[#BFA882]/50 rounded-2xl px-5 py-3.5 shrink-0 self-start lg:self-auto">
              <div className="pr-3 text-center">
                <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#2B207E]">
                  {activeCatalog.length}
                </div>
                <div className="text-[11px] font-semibold text-[#5F503C]">Layouts</div>
              </div>
              <div className="px-3 text-center">
                <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#6D428F]">
                  {readinessScore}%
                </div>
                <div className="text-[11px] font-semibold text-[#5F503C]">Readiness</div>
              </div>
              <div className="pl-3 text-center">
                <div className="font-mono-tabular text-lg sm:text-xl font-bold text-[#6D428F]">A4 1:1</div>
                <div className="text-[11px] font-semibold text-[#5F503C]">Print Exact</div>
              </div>
            </div>
          </div>

          {/* Primary & Quick-Start Actions + Job Category aligned in clean rounded sub-plates */}
          <div className="space-y-3 pt-1 max-w-xl">
            <div className="ef-subplate-gray rounded-[18px] p-1.5 flex flex-wrap items-center gap-2 w-full sm:w-fit">
              <button
                type="button"
                onClick={onStartEditing}
                className="btn-mb-lemon min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-extrabold whitespace-nowrap cursor-pointer"
              >
                <span>Open Draft Editor</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenUpload}
                className="btn-mb-matcha min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4.5 py-2 text-sm font-extrabold whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Upload CV</span>
              </button>

              <button
                type="button"
                onClick={onOpenSocialAutoPlace}
                className="btn-mb-lemon min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Link2 className="w-4 h-4 shrink-0" />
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
            <h2 className="font-editorial text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#2B207E]">
              Curated Studio Resume Templates
            </h2>
            <p className="text-sm text-[#544B7D] mt-1">
              Every miniature A4 card reflects your real profile at true document scale — click any layout to apply without losing data.
            </p>
          </div>

          {/* Live Accent Palette Switcher + Custom Color button directly below */}
          <div className="flex flex-col md:items-end gap-1.5 shrink-0 self-start md:self-auto">
            <div className="ef-subplate-honey h-10 inline-flex items-center gap-1.5 rounded-xl px-3">
              <span className="text-xs font-bold text-[#2B207E] mr-1 whitespace-nowrap">Accent:</span>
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
                        ? 'border-[#2B207E] scale-110 shadow-[0_0_0_2px_rgba(109,66,143,0.45)]'
                        : 'border-white/90 shadow-xs hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" style={{ color: checkColor }} />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setIsColorPickerOpen(true)}
              className="btn-mb-slate h-7 inline-flex items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold cursor-pointer self-start md:self-end"
            >
              <span
                className="w-3.5 h-3.5 rounded-[3px] border border-[#2B207E]/25 shrink-0"
                style={{ backgroundColor: state.settings.accentColor }}
              />
              <Pipette className="w-3 h-3 text-[#2B207E] shrink-0" />
              <span>Custom Color</span>
              <span className="font-mono-tabular text-[10px] text-[#544B7D] uppercase">
                {state.settings.accentColor}
              </span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar + View Toggle inside Rounded Sub-Plate */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bento-plate border border-[var(--border-warm)] rounded-[18px] p-3">
          <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="ef-subplate-gray rounded-[14px] p-1 flex items-center gap-1 min-w-max md:min-w-0 md:flex-wrap">
              {TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] border border-transparent hover:bg-white/55 hover:text-[#2B207E]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#2B207E]' : 'text-[#544B7D]'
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
                className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  groupByCategory
                    ? 'btn-mb-lemon'
                    : 'text-[#544B7D] hover:text-[#2B207E]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>By Category</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupByCategory(false)}
                className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  !groupByCategory
                    ? 'btn-mb-lemon'
                    : 'text-[#544B7D] hover:text-[#2B207E]'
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
                      <span className="font-mono-tabular text-xs font-bold text-[#6D428F]">
                        0{shelfIndex + 1}.
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#2B207E]">
                        {shelf.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#544B7D]">{shelf.subtitle}</p>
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
          <h2 className="font-editorial text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#2B207E]">
            Built for Fast, Effortless Applications
          </h2>
          <p className="text-sm text-[#544B7D] mt-1">
            Edit freely in Local Studio Cache, scan NID/Passport or import PDF/DOC resumes locally, and export clean A4 documents anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-6 flex flex-col justify-between gap-5 hover:border-[#6D428F]/60 transition-colors">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl btn-mb-matcha flex items-center justify-center">
                <FileScan className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#2B207E]">
                Scan NID / Passport &amp; PDF / DOC
              </h3>
              <p className="text-xs sm:text-[13px] text-[#544B7D] leading-relaxed">
                3-in-1 scanner: read NID cards, decode Passport MRZ lines, or upload a saved PDF/DOC CV to map and render immediately into any template.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[var(--border-warm)]">
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D428F] hover:text-[#6D428F] transition-colors cursor-pointer"
              >
                <span>Open 3-in-1 Scanner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-6 flex flex-col justify-between gap-5 hover:border-[#6D428F]/55 transition-colors">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl btn-mb-lemon flex items-center justify-center">
                <Link2 className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#2B207E]">
                LinkedIn &amp; Social Auto-Place
              </h3>
              <p className="text-xs sm:text-[13px] text-[#544B7D] leading-relaxed">
                Normalize LinkedIn, GitHub, Behance, and portfolio URLs or paste profile text to safely merge experience, education, and skills with zero overwrites.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[var(--border-warm)]">
              <button
                type="button"
                onClick={onOpenSocialAutoPlace}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D428F] hover:text-[#6D428F] transition-colors cursor-pointer"
              >
                <span>Open Social Auto-Place</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-6 flex flex-col justify-between gap-5 hover:border-[#BFA06C]/80 transition-colors">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl btn-mb-honey flex items-center justify-center">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#2B207E]">
                Drag-and-Drop Order &amp; Cover Letter
              </h3>
              <p className="text-xs sm:text-[13px] text-[#544B7D] leading-relaxed">
                Reorder CV sections via drag-and-drop, customize 4 color zones with WCAG contrast checks, auto-draft a matching Cover Letter, and tailor to any job description.
              </p>
            </div>
            <div className="pt-3.5 border-t border-[var(--border-warm)] flex items-center gap-4">
              <button
                type="button"
                onClick={onOpenCoverLetter}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D428F] hover:text-[#6D428F] transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Cover Letter</span>
              </button>
              <button
                type="button"
                onClick={onOpenSectionOrder}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D428F] hover:text-[#6D428F] transition-colors cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>Section Order</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <CustomColorPickerModal
        isOpen={isColorPickerOpen}
        initialHex={state.settings.accentColor}
        onLivePreview={onChangeAccent}
        onApply={(hex) => {
          onChangeAccent(hex);
          setIsColorPickerOpen(false);
        }}
        onCancel={() => setIsColorPickerOpen(false)}
      />
    </div>
  );
};
