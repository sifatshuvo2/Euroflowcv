import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Briefcase,
  Check,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FileDown,
  GripVertical,
  LayoutTemplate,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  CVFontFamily,
  CVSnapshot,
  CVState,
  ColorZonesConfig,
  FONT_FAMILY_OPTIONS,
  FontScale,
  PaperFinish,
  RoleTone,
  SECTION_LABELS,
  SectionKey,
  SkillDisplayMode,
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  TemplateId,
} from '../../types/cv';
import { applyRolePreset, createId } from '../../store/cvState';
import { buildCVWithJobCategory } from '../../utils/roleSuggestions';
import {
  CURATED_PALETTES,
  DEFAULT_COLOR_ZONES,
  LIGHT_ACCENT_SWATCHES,
  assessHeadingOnWhite,
  buildLightZonesFromAccent,
  calcContrastRatio,
  ensureLegibleOnWhite,
  getReadableTextOnBg,
  normalizeHexInput,
} from '../../utils/colorContrast';
import { LiveTemplateThumbnail } from '../preview/LiveTemplateThumbnail';
import {
  JobCategorySelection,
  JobCategorySelector,
} from '../modals/JobCategoryDrawer';

interface DesignPanelProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
  onOpenTemplateModal?: () => void;
  hiddenTemplateIds?: TemplateId[];
}

export const DesignPanel: React.FC<DesignPanelProps> = ({
  state,
  onChange,
  onOpenTemplateModal,
  hiddenTemplateIds = [],
}) => {
  const { settings } = state;
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory>('all');
  const [activeColorZone, setActiveColorZone] =
    useState<keyof ColorZonesConfig>('primary');
  const [hexDraft, setHexDraft] = useState<string>('');
  const [selectedCategoryLabel, setSelectedCategoryLabel] = useState<string>('');

  const colorZones: ColorZonesConfig = settings.colorZones ?? {
    primary: settings.accentColor,
    headerBg: settings.accentColor,
    headings: settings.accentColor,
    badges: settings.accentColor,
  };

  const updateZoneColor = (zone: keyof ColorZonesConfig, hex: string) => {
    const normalized = normalizeHexInput(hex);
    if (!normalized) return;
    onChange((prev) => {
      const currentZones: ColorZonesConfig = prev.settings.colorZones ?? {
        primary: prev.settings.accentColor,
        headerBg: prev.settings.accentColor,
        headings: prev.settings.accentColor,
        badges: prev.settings.accentColor,
      };
      const nextZones: ColorZonesConfig = { ...currentZones, [zone]: normalized };
      return {
        ...prev,
        settings: {
          ...prev.settings,
          accentColor: zone === 'primary' || zone === 'headerBg' ? normalized : prev.settings.accentColor,
          colorZones: nextZones,
        },
      };
    });
  };

  const applyCuratedPalette = (zones: ColorZonesConfig) => {
    onChange((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        accentColor: zones.primary,
        colorZones: { ...zones },
      },
    }));
    setHexDraft('');
  };

  const handleResetColors = () => {
    applyCuratedPalette(DEFAULT_COLOR_ZONES);
  };

  const handleSelectJobCategory = (selection: JobCategorySelection) => {
    setSelectedCategoryLabel(selection.label);
    onChange((prev) => {
      const updated = applyRolePreset(prev, selection.rolePresetId);
      return buildCVWithJobCategory(updated, selection, createId);
    });
  };

  const headingContrast = assessHeadingOnWhite(colorZones.headings);
  const headerTextColor = getReadableTextOnBg(colorZones.headerBg);
  const headerContrastRatio = calcContrastRatio(colorZones.headerBg, headerTextColor);

  const hiddenSet = new Set(hiddenTemplateIds);
  const activeCatalog = TEMPLATE_CATALOG.filter((t) => !hiddenSet.has(t.id));
  const safeCatalog = activeCatalog.length > 0 ? activeCatalog : TEMPLATE_CATALOG;
  const visibleTemplates =
    categoryFilter === 'all'
      ? safeCatalog
      : safeCatalog.filter((t) => t.categories.includes(categoryFilter));

  return (
    <div className="h-full overflow-y-auto workspace-scroll p-5 space-y-5">
      {/* Single Clean Job Category Selector -> Drawer */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-2.5 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ef-ink">
            <Briefcase className="w-3.5 h-3.5 ef-ink-amber" />
            Job Category Layout
          </div>
          <span className="text-[11px] ef-ink-muted">1-click layout + order</span>
        </div>
        <JobCategorySelector
          compact
          selectedLabel={selectedCategoryLabel || state.personal.jobTitle}
          onSelect={handleSelectJobCategory}
        />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold ef-ink">
            Modern Resume Templates ({safeCatalog.length})
          </h2>
          <p className="text-xs ef-ink-muted mt-0.5">
            Clean A4 layouts tailored with your active colors — switch anytime with zero data loss.
          </p>
        </div>
        {onOpenTemplateModal && (
          <button
            type="button"
            onClick={onOpenTemplateModal}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#0A3552] bg-[#0F4E77] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B3D5E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-[#FBD271]" />
            Full Gallery
          </button>
        )}
      </div>

      {/* Category Filter Bar inside Rounded Sub-Plate */}
      <div className="ef-subplate-gray flex flex-wrap items-center gap-1.5">
        {TEMPLATE_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#FBD271] text-[#372516] border-[#C99B3B]/80'
                  : 'bg-[#FAF8F5] text-[#6B5544] border-[#E0D5C5] hover:text-[#372516] hover:border-[#C8B9A6]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 2-Column Live Miniature A4 Template Grid */}
      <div className="grid grid-cols-2 gap-3">
        {visibleTemplates.map((tpl) => {
          const active = settings.template === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, template: tpl.id },
                }))
              }
              aria-pressed={active}
              className={`group text-left rounded-[14px] border p-2.5 transition-all cursor-pointer flex flex-col ${
                active
                  ? 'ef-subplate-lemon border-[#C99B3B] ring-2 ring-[#0F4E77]/35 shadow-sm'
                  : 'border-[#E0D5C5] ef-card hover:border-[#0F4E77]/60'
              }`}
            >
              <div className="relative w-full">
                <LiveTemplateThumbnail templateId={tpl.id} state={state} />
                {active && (
                  <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md border border-[#C99B3B] bg-[#FBD271] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#372516] shadow-xs">
                    <Check className="w-2.5 h-2.5 text-[#372516]" />
                    Active
                  </span>
                )}
              </div>
              <div className="mt-2.5 px-0.5">
                <div className={`font-display text-[11px] font-bold uppercase tracking-wider leading-snug ${active ? 'text-[#372516]' : 'ef-ink'}`}>
                  {tpl.uppercaseTitle}
                </div>
                <div className={`text-[10px] font-medium mt-0.5 truncate ${active ? 'text-[#5C4A3A]' : 'ef-ink-muted'}`}>
                  {tpl.categoryLabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Smart Layout Auto-Fit Toggle */}
      <div className="ef-subplate-mint rounded-xl p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-[#372516]">
            Smart Layout (Auto-Fit A4 &amp; Hide Empty Sections)
          </div>
          <p className="text-xs text-[#372516]/85 mt-0.5">
            Automatically omits blank sections and tightens spacing if content slightly overflows one A4 page.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.smartLayout}
          onClick={() =>
            onChange((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                smartLayout: !prev.settings.smartLayout,
              },
            }))
          }
          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
            settings.smartLayout ? 'bg-[#0F4E77]' : 'bg-[#C8BFB2]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
              settings.smartLayout ? 'translate-x-5.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Font Family Selector */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide ef-ink">
          CV Font Pairing
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FONT_FAMILY_OPTIONS.map((font) => {
            const active = settings.fontFamily === font.id;
            return (
              <button
                key={font.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, fontFamily: font.id as CVFontFamily },
                  }))
                }
                style={{ fontFamily: font.cssValue }}
                className={`btn-tactile text-left px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  active
                    ? 'bg-[#FEF9C3] text-[#0F172A] border-[#EAB308]'
                    : 'ef-subtle ef-ink border-[#D6CEC2] hover:border-[#D97706]'
                }`}
              >
                {font.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Advanced Custom Color Engine: Multi-Zone + Spectrum/HEX + WCAG Contrast Helper */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ef-ink">
            <Palette className="w-3.5 h-3.5 ef-ink-amber" />
            Advanced Custom Color Engine
          </div>
          <button
            type="button"
            onClick={handleResetColors}
            className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#C8BFB2] ef-subtle px-2.5 py-1 text-[11px] font-semibold ef-ink-slate hover:border-[#92400E] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to Default
          </button>
        </div>

        {/* Fresh Light Accent Quick Swatches (Dark Slate Checkmarks, Zero Dark Swatches) */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-[#475569]">
            Light Accent Swatches (Fresh &amp; Readable)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {LIGHT_ACCENT_SWATCHES.map((swatch) => {
              const active =
                colorZones.primary.toLowerCase() === swatch.hex.toLowerCase();
              const ink = getReadableTextOnBg(swatch.hex);
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => applyCuratedPalette(buildLightZonesFromAccent(swatch.hex))}
                  title={`${swatch.name} (${swatch.hex})`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'border-[#0F172A] ring-2 ring-[#25B9C5]/40'
                      : 'border-[#CBD5E1] hover:border-[#64748B]'
                  }`}
                  style={{ backgroundColor: swatch.hex, color: ink }}
                >
                  {active && <Check className="w-3 h-3 stroke-[2.5]" style={{ color: ink }} />}
                  <span>{swatch.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6 Curated Light Multi-Zone Palettes */}
        <div className="space-y-1.5 pt-2 border-t border-[#F1F5F9]">
          <div className="text-[11px] font-semibold text-[#475569]">
            Curated Light Multi-Zone Palettes
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CURATED_PALETTES.map((palette) => {
              const active =
                colorZones.headerBg.toLowerCase() === palette.zones.headerBg.toLowerCase() &&
                colorZones.headings.toLowerCase() === palette.zones.headings.toLowerCase() &&
                colorZones.badges.toLowerCase() === palette.zones.badges.toLowerCase();
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => applyCuratedPalette(palette.zones)}
                  className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#25B9C5] bg-[#E6F7F8]/80'
                      : 'border-[#DCE2E8] bg-white hover:border-[#25B9C5]/70'
                  }`}
                >
                  <div className="flex items-center gap-1 mb-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#0F172A]/20"
                      style={{ backgroundColor: palette.zones.primary }}
                      title="Primary Accent"
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#0F172A]/20"
                      style={{ backgroundColor: palette.zones.headerBg }}
                      title="Header / Sidebar Tint"
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#0F172A]/20"
                      style={{ backgroundColor: palette.zones.badges }}
                      title="Skill & Badge Tint"
                    />
                  </div>
                  <div className="text-[11px] font-bold text-[#0F172A] truncate">
                    {palette.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Zone Color Targeting Controls */}
        <div className="space-y-2.5 pt-2 border-t border-[#F1F5F9]">
          <div className="text-[11px] font-semibold text-[#475569]">
            Multi-Zone Color Targeting (Color Wheel &amp; HEX)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                ['primary', 'Primary Accent'],
                ['headerBg', 'Header / Sidebar'],
                ['headings', 'Section Headings'],
                ['badges', 'Skill / Badge Tint'],
              ] as Array<[keyof ColorZonesConfig, string]>
            ).map(([zoneKey, label]) => {
              const selected = activeColorZone === zoneKey;
              return (
                <button
                  key={zoneKey}
                  type="button"
                  onClick={() => {
                    setActiveColorZone(zoneKey);
                    setHexDraft(colorZones[zoneKey]);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#25B9C5] bg-[#D8F3F5] text-[#0F172A]'
                      : 'border-[#DCE2E8] bg-[#F8FAFC] text-[#334155] hover:border-[#25B9C5]/60'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-[#0F172A]/25"
                    style={{ backgroundColor: colorZones[zoneKey] }}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Spectrum Picker + Direct HEX Input for Active Zone */}
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="color"
                  aria-label={`Choose color for ${activeColorZone}`}
                  value={colorZones[activeColorZone]}
                  onChange={(e) => {
                    updateZoneColor(activeColorZone, e.target.value);
                    setHexDraft(e.target.value.toUpperCase());
                  }}
                  className="w-9 h-9 rounded-lg border border-[#CBD5E1] bg-white p-0.5 cursor-pointer"
                />
              </label>
              <div>
                <div className="text-[11px] font-bold text-[#1E3A5F] capitalize">
                  {activeColorZone === 'headerBg'
                    ? 'Header / Sidebar Background'
                    : activeColorZone === 'badges'
                    ? 'Badges, Skill Bars & Links'
                    : activeColorZone === 'headings'
                    ? 'Section Headings'
                    : 'Primary Accent'}
                </div>
                <div className="text-[10px] text-[#64748B]">
                  Pick from spectrum or type any 6-digit HEX code
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                aria-label="HEX color code"
                value={hexDraft || colorZones[activeColorZone]}
                onChange={(e) => {
                  const val = e.target.value;
                  setHexDraft(val);
                  const normalized = normalizeHexInput(val);
                  if (normalized) {
                    updateZoneColor(activeColorZone, normalized);
                  }
                }}
                onBlur={() => setHexDraft(colorZones[activeColorZone])}
                placeholder="#1E3A5F"
                maxLength={7}
                className="w-24 rounded-lg border border-[#DCE2E8] bg-white px-2.5 py-1.5 font-mono-tabular text-xs font-semibold text-[#141B24] uppercase focus:border-[#25B9C5] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const current = colorZones[activeColorZone];
                  applyCuratedPalette({
                    primary: current,
                    headerBg: current,
                    headings: current,
                    badges: current,
                  });
                }}
                className="rounded-lg border border-[#DCE2E8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1E3A5F] hover:bg-[#E6F7F8] transition-colors whitespace-nowrap cursor-pointer"
                title="Sync this color across all 4 zones"
              >
                Sync All
              </button>
            </div>
          </div>
        </div>

        {/* Live WCAG 2.1 Contrast & Readability Helper */}
        <div
          className={`rounded-lg border p-3 space-y-2 ${
            headingContrast.level === 'Low'
              ? 'border-[#F5A000] bg-[#FFF8E6]'
              : 'border-[#D4DAA8] bg-[#E8EBCB]/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
              {headingContrast.level === 'Low' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#145343]" />
              )}
              <span>Contrast &amp; Readability Check</span>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold text-[#0F172A]">
              <span>Headings {headingContrast.ratio}:1 ({headingContrast.level})</span>
              <span className="text-[#94A3B8]">·</span>
              <span>Header {headerContrastRatio}:1</span>
            </div>
          </div>

          {headingContrast.level === 'Low' ? (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-[11px] text-[#7A4F00] leading-snug flex-1">
                Section Headings ({colorZones.headings}) are light on white A4 paper. Click Auto-Fix to ensure sharp charcoal-tinted print legibility while keeping your light header &amp; badge tints intact.
              </p>
              <button
                type="button"
                onClick={() => {
                  const fixedHeadings = ensureLegibleOnWhite(colorZones.headings);
                  onChange((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      colorZones: {
                        ...colorZones,
                        headings: fixedHeadings,
                      },
                    },
                  }));
                  setHexDraft('');
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#F5A000] px-2.5 py-1 text-[11px] font-bold text-[#0F172A] hover:bg-[#DC8F00] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                Auto-Fix Heading Ink
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#1E293B] leading-snug">
              WCAG AA/AAA readable on white A4 paper. Light header &amp; badge fills automatically use{' '}
              <strong>{headerTextColor === '#0F172A' ? 'dark slate (#0F172A)' : 'crisp white'}</strong> text for effortless clarity.
            </p>
          )}
        </div>
      </div>

      {/* Density & Skill Presentation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wide ef-ink">
            Spacing Density
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['compact', 'Compact'],
                ['normal', 'Balanced'],
                ['spacious', 'Spacious'],
              ] as Array<[FontScale, string]>
            ).map(([scale, label]) => (
              <button
                key={scale}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, fontSize: scale },
                  }))
                }
                className={`btn-tactile py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  settings.fontSize === scale
                    ? 'bg-[#FEF9C3] text-[#0F172A] border-[#EAB308]'
                    : 'ef-subtle ef-ink-slate border-[#D6CEC2] hover:border-[#D97706]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wide ef-ink">
            Skills Style
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['structured', 'tags', 'bars'] as SkillDisplayMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, skillDisplay: mode },
                  }))
                }
                className={`btn-tactile py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  settings.skillDisplay === mode
                    ? 'bg-[#FEF9C3] text-[#0F172A] border-[#EAB308]'
                    : 'ef-subtle ef-ink-slate border-[#D6CEC2] hover:border-[#D97706]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Paper Finish & Role Tone Switcher */}
        <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-3.5 sm:col-span-2">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide ef-ink">
              Paper Finish (Preview Surface)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['crisp', 'Crisp Studio Paper'],
                  ['matte', 'Matte Archival Paper'],
                ] as Array<[PaperFinish, string]>
              ).map(([finish, label]) => {
                const active = (settings.paperFinish ?? 'crisp') === finish;
                return (
                  <button
                    key={finish}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, paperFinish: finish },
                      }))
                    }
                    className={`btn-tactile py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#FEF9C3] text-[#0F172A] border-[#EAB308]'
                        : 'ef-subtle ef-ink-slate border-[#D6CEC2] hover:border-[#D97706]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#D6CEC2]">
            <div className="text-xs font-bold uppercase tracking-wide ef-ink">
              Role Tone &amp; Heading Style
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {(
                [
                  ['international-standard', 'Modern Standard'],
                  ['international-corporate', 'Executive Corporate'],
                  ['academic-research', 'Academic / Research'],
                ] as Array<[RoleTone, string]>
              ).map(([tone, label]) => {
                const active = (settings.roleTone ?? 'international-standard') === tone;
                return (
                  <button
                    key={tone}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          roleTone: tone,
                          showHeaderBanner: false,
                        },
                      }))
                    }
                    className={`btn-tactile py-2 px-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#FBD271] text-[#372516] border-[#372516]/45'
                        : 'ef-subtle ef-ink-slate border-[#D6CEC2] hover:border-[#0F4E77]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   SECTIONS ORDER & VISIBILITY MANAGER
   ========================================================================= */
interface SectionsPanelProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
}

const DEFAULT_ORDER: SectionKey[] = [
  'summary',
  'experience',
  'education',
  'languages',
  'skills',
  'projects',
  'certifications',
  'awards',
  'publications',
  'volunteering',
  'references',
];

export const SectionsPanel: React.FC<SectionsPanelProps> = ({ state, onChange }) => {
  const { sectionOrder, sectionVisibility } = state.settings;
  const [draggedKey, setDraggedKey] = useState<SectionKey | null>(null);
  const [dragOverKey, setDragOverKey] = useState<SectionKey | null>(null);

  const reorderSections = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= sectionOrder.length ||
      toIndex >= sectionOrder.length
    ) {
      return;
    }
    const next = [...sectionOrder];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onChange((prev) => ({
      ...prev,
      settings: { ...prev.settings, sectionOrder: next },
    }));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    reorderSections(index, index + delta);
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, key: SectionKey) => {
    setDraggedKey(key);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', key);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, key: SectionKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverKey !== key) {
      setDragOverKey(key);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetKey: SectionKey) => {
    e.preventDefault();
    const sourceKey =
      draggedKey || (e.dataTransfer.getData('text/plain') as SectionKey);
    if (sourceKey && sourceKey !== targetKey) {
      const fromIndex = sectionOrder.indexOf(sourceKey);
      const toIndex = sectionOrder.indexOf(targetKey);
      reorderSections(fromIndex, toIndex);
    }
    setDraggedKey(null);
    setDragOverKey(null);
  };

  const handleDragEnd = () => {
    setDraggedKey(null);
    setDragOverKey(null);
  };

  const toggleVisibility = (key: SectionKey) => {
    onChange((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        sectionVisibility: {
          ...prev.settings.sectionVisibility,
          [key]: !prev.settings.sectionVisibility[key],
        },
      },
    }));
  };

  const resetOrder = () => {
    onChange((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        sectionOrder: [...DEFAULT_ORDER],
        sectionVisibility: {
          summary: true,
          experience: true,
          education: true,
          languages: true,
          skills: true,
          projects: true,
          certifications: true,
          awards: true,
          publications: true,
          volunteering: true,
          references: true,
        },
      },
    }));
  };

  return (
    <div className="h-full overflow-y-auto workspace-scroll p-5 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold ef-ink">
            Section Order &amp; Visibility
          </h2>
          <p className="text-xs ef-ink-muted mt-0.5">
            Drag and drop any section row or use the up/down arrows — your live A4 template preview updates immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={resetOrder}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border-[#C8BFB2] ef-card px-3 py-1.5 text-xs font-semibold ef-ink-slate hover:border-[#92400E] cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      <div className="rounded-xl border border-[#C8BFB2] ef-card divide-y divide-[#D6CEC2] overflow-hidden shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        {sectionOrder.map((key, idx) => {
          const visible = sectionVisibility[key];
          const isDragging = draggedKey === key;
          const isDropTarget = dragOverKey === key && draggedKey !== key;
          return (
            <div
              key={key}
              draggable
              onDragStart={(e) => handleDragStart(e, key)}
              onDragOver={(e) => handleDragOver(e, key)}
              onDragLeave={() => {
                if (dragOverKey === key) setDragOverKey(null);
              }}
              onDrop={(e) => handleDrop(e, key)}
              onDragEnd={handleDragEnd}
              className={`px-3.5 py-3 flex items-center justify-between gap-3 transition-all select-none ${
                isDragging
                  ? 'opacity-45 ef-subtle'
                  : isDropTarget
                  ? 'bg-[#FEF3C7]/70 ring-2 ring-inset ring-[#92400E]'
                  : 'ef-card'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="p-1 rounded ef-ink-muted hover:ef-ink cursor-grab active:cursor-grabbing shrink-0"
                  title="Drag to reorder section"
                  aria-hidden="true"
                >
                  <GripVertical className="w-4 h-4" />
                </span>
                <span className="font-mono-tabular text-xs font-semibold ef-ink-amber w-5 shrink-0">
                  0{idx + 1}
                </span>
                <span
                  className={`text-sm font-medium truncate ${
                    visible ? 'ef-ink' : 'ef-ink-muted line-through'
                  }`}
                >
                  {SECTION_LABELS[key]}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded ef-ink-muted hover:ef-ink disabled:opacity-30 cursor-pointer"
                  title="Move section up"
                  aria-label={`Move ${SECTION_LABELS[key]} up`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === sectionOrder.length - 1}
                  className="p-1.5 rounded ef-ink-muted hover:ef-ink disabled:opacity-30 cursor-pointer"
                  title="Move section down"
                  aria-label={`Move ${SECTION_LABELS[key]} down`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleVisibility(key)}
                  className={`btn-tactile ml-1 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    visible
                      ? 'bg-[#FEF3C7] text-[#1C1917] border-[#92400E]/60'
                      : 'ef-subtle ef-ink-muted border-[#C8BFB2]'
                  }`}
                >
                  {visible ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Shown
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hidden
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/85 px-4 py-3 text-xs text-[#2B4C3F] leading-relaxed">
        <strong>Live Sync:</strong> Single-column, timeline, academic, and skill-matrix layouts follow your exact section order top-to-bottom. Sidebar and two-column layouts preserve your relative priority within their main and sidebar columns.
      </div>
    </div>
  );
};

/* =========================================================================
   DATA, JSON BACKUP & LOCAL SNAPSHOTS PANEL
   ========================================================================= */
interface BackupPanelProps {
  snapshots: CVSnapshot[];
  lastSavedAt: string;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onExportHTML: () => void;
  onExportWord?: () => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshot: CVSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onLoadSample: () => void;
  onRequestClearAll: () => void;
}

export const BackupPanel: React.FC<BackupPanelProps> = ({
  snapshots,
  lastSavedAt,
  onExportJSON,
  onImportJSON,
  onExportHTML,
  onExportWord,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onLoadSample,
  onRequestClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [snapshotLabel, setSnapshotLabel] = useState('');

  const handleSaveSnap = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSnapshot(snapshotLabel);
    setSnapshotLabel('');
  };

  return (
    <div className="h-full overflow-y-auto workspace-scroll p-5 space-y-5">
      <div>
        <h2 className="font-display text-base font-bold ef-ink">
          Backup &amp; Snapshots
        </h2>
        <p className="text-xs ef-ink-muted mt-0.5">
          All edits auto-save in your browser ({lastSavedAt ? `last saved ${lastSavedAt}` : 'active'}). Export JSON, MS Word (.doc), or standalone HTML anytime.
        </p>
      </div>

      {/* JSON, MS Word & Standalone HTML Actions */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="text-xs font-bold uppercase tracking-wide ef-ink">
          Portable Backup &amp; Export
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onExportJSON}
            className="btn-tactile h-9 inline-flex items-center justify-center gap-2 rounded-xl border-[#372516]/40 bg-[#FBD271] px-4 text-xs font-bold text-[#372516] hover:bg-[#F5C452] cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-tactile h-9 inline-flex items-center justify-center gap-2 rounded-xl border-[#372516]/35 bg-[#E7BD8B] px-4 text-xs font-bold text-[#372516] hover:bg-[#DFB079] cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJSON(file);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {onExportWord && (
            <button
              type="button"
              onClick={onExportWord}
              className="btn-tactile h-9 inline-flex items-center justify-center gap-2 rounded-xl border-[#0A3552] bg-[#0F4E77] px-4 text-xs font-bold text-white hover:bg-[#0B3D5E] cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-[#FBD271] shrink-0" />
              <span>Download MS Word (.doc)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportHTML}
            className={`btn-tactile h-9 inline-flex items-center justify-center gap-2 rounded-xl border-[#372516]/35 bg-[#89A377] px-4 text-xs font-bold text-[#372516] hover:bg-[#7A9468] cursor-pointer ${
              onExportWord ? '' : 'sm:col-span-2'
            }`}
          >
            <FileCode2 className="w-4 h-4 text-[#372516] shrink-0" />
            <span>Standalone Printable HTML</span>
          </button>
        </div>
      </div>

      {/* Local Snapshots */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="text-xs font-bold uppercase tracking-wide ef-ink">
          Manual Save Snapshots
        </div>
        <form
          onSubmit={handleSaveSnap}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <input
            type="text"
            value={snapshotLabel}
            onChange={(e) => setSnapshotLabel(e.target.value)}
            placeholder="Snapshot label (e.g. Munich Role)"
            className="min-w-0 w-full flex-1 h-9 rounded-xl border border-[#C8BFB2] ef-input px-3 text-xs placeholder:text-[#78716C] focus:border-[#92400E] focus:outline-none"
          />
          <button
            type="submit"
            className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#A7B86C] bg-[#E8EBCB] px-3.5 text-xs font-bold text-[#1C1917] hover:bg-[#dfe4bc] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Save Snapshot</span>
          </button>
        </form>

        {snapshots.length === 0 ? (
          <p className="text-xs ef-ink-muted">
            No snapshots saved yet. Create snapshots to keep tailored versions for different roles.
          </p>
        ) : (
          <div className="divide-y divide-[#D6CEC2]">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold ef-ink truncate">
                    {snap.label}
                  </div>
                  <div className="text-[11px] ef-ink-muted font-mono-tabular">
                    {new Date(snap.savedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestoreSnapshot(snap)}
                    className="btn-tactile h-8 rounded-lg border-[#93C5FD] bg-[#DCEFFB] px-2.5 text-xs font-bold text-[#1C1917] hover:bg-[#c7e4f8] cursor-pointer"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="p-1.5 rounded ef-ink-muted hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete snapshot"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Data Utilities */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-2.5 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="text-xs font-bold uppercase tracking-wide ef-ink">
          Quick Reset &amp; Demo Data
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#C8BFB2] ef-subtle px-3.5 text-xs font-bold ef-ink hover:border-[#92400E] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 ef-ink-amber" />
            <span>Load Sample CV</span>
          </button>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-red-300 bg-red-50 px-3.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Fields</span>
          </button>
        </div>
      </div>
    </div>
  );
};
