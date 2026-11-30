import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Briefcase,
  Check,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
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
  ROLE_PRESETS,
  RolePresetId,
  SECTION_LABELS,
  SectionKey,
  SkillDisplayMode,
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
} from '../../types/cv';
import { applyRolePreset } from '../../store/cvState';
import {
  CURATED_PALETTES,
  DEFAULT_COLOR_ZONES,
  assessHeadingOnWhite,
  calcContrastRatio,
  ensureLegibleOnWhite,
  getReadableTextOnBg,
  normalizeHexInput,
} from '../../utils/colorContrast';
import { LiveTemplateThumbnail } from '../preview/LiveTemplateThumbnail';

interface DesignPanelProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
  onOpenTemplateModal?: () => void;
}

export const DesignPanel: React.FC<DesignPanelProps> = ({
  state,
  onChange,
  onOpenTemplateModal,
}) => {
  const { settings } = state;
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory>('all');
  const [activeColorZone, setActiveColorZone] =
    useState<keyof ColorZonesConfig>('primary');
  const [hexDraft, setHexDraft] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<RolePresetId | null>(null);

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

  const handleApplyRolePreset = (presetId: RolePresetId) => {
    setActivePresetId(presetId);
    onChange((prev) => applyRolePreset(prev, presetId));
  };

  const headingContrast = assessHeadingOnWhite(colorZones.headings);
  const badgeContrast = assessHeadingOnWhite(colorZones.badges);
  const headerTextColor = getReadableTextOnBg(colorZones.headerBg);
  const headerContrastRatio = calcContrastRatio(colorZones.headerBg, headerTextColor);

  const visibleTemplates =
    categoryFilter === 'all'
      ? TEMPLATE_CATALOG
      : TEMPLATE_CATALOG.filter((t) => t.categories.includes(categoryFilter));

  return (
    <div className="h-full overflow-y-auto workspace-scroll p-5 space-y-5">
      {/* Role / Job-Target Presets */}
      <div className="rounded-xl border border-[#DCE2E8] bg-white p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
            <Briefcase className="w-3.5 h-3.5 text-[#0F5C6E]" />
            Role &amp; Job-Target Presets
          </div>
          <span className="text-[11px] text-[#64748B]">1-click layout + order</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ROLE_PRESETS.map((preset) => {
            const isSelected =
              activePresetId === preset.id ||
              (settings.template === preset.template &&
                colorZones.primary.toLowerCase() === preset.accentColor.toLowerCase());
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyRolePreset(preset.id)}
                className={`text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#25B9C5] bg-[#E6F7F8]/70'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0F5C6E]/50 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E3A5F]">{preset.label}</span>
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: preset.accentColor }}
                  />
                </div>
                <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#1E3A5F]">
            FlowCV &amp; Europass Templates ({TEMPLATE_CATALOG.length})
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Live scaled A4 miniatures using your current data — switch anytime with zero data loss.
          </p>
        </div>
        {onOpenTemplateModal && (
          <button
            type="button"
            onClick={onOpenTemplateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5C6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-[#25B9C5]" />
            Full Gallery
          </button>
        )}
      </div>

      {/* Category Filter Pill Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {TEMPLATE_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-white text-[#4A5568] border-[#DCE2E8] hover:border-[#0F5C6E]/60 hover:text-[#1E3A5F]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 2-Column Live Miniature A4 Template Grid (Zero Fake Wireframes) */}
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
              className={`group text-left rounded-xl border p-2.5 transition-all duration-150 cursor-pointer flex flex-col ${
                active
                  ? 'border-[#25B9C5] bg-white ring-2 ring-[#25B9C5]/35 shadow-sm'
                  : 'border-[#DCE2E8] bg-white hover:border-[#0F5C6E]/60 hover:shadow-sm'
              }`}
            >
              <div className="relative w-full">
                <LiveTemplateThumbnail templateId={tpl.id} state={state} />
                {active && (
                  <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-[#1E3A5F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-xs">
                    <Check className="w-2.5 h-2.5 text-[#25B9C5]" />
                    Active
                  </span>
                )}
              </div>
              <div className="mt-2.5 px-0.5">
                <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#1E3A5F] leading-snug group-hover:text-[#0F5C6E]">
                  {tpl.uppercaseTitle}
                </div>
                <div className="text-[10px] text-[#64748B] font-medium mt-0.5 truncate">
                  {tpl.categoryLabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Smart Layout Auto-Fit Toggle */}
      <div className="rounded-xl border border-[#25B9C5]/35 bg-[#E6F7F8]/60 p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-[#141B24]">
            Smart Layout (Auto-Fit A4 &amp; Hide Empty Sections)
          </div>
          <p className="text-xs text-[#0E7C86] mt-0.5">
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
            settings.smartLayout ? 'bg-[#25B9C5]' : 'bg-[#CBD5E1]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
              settings.smartLayout ? 'translate-x-5.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Europass Standard Header Toggle */}
      <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/70 p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-[#141B24]">
            Europass Standard Header Badge
          </div>
          <p className="text-xs text-[#3E461F] mt-0.5">
            Displays the 12-star EU emblem and &quot;europass · Curriculum Vitae&quot; banner at the top of page 1.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.showEuropassBadge}
          onClick={() =>
            onChange((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                showEuropassBadge: !prev.settings.showEuropassBadge,
              },
            }))
          }
          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
            settings.showEuropassBadge ? 'bg-[#25B9C5]' : 'bg-[#CBD5E1]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
              settings.showEuropassBadge ? 'translate-x-5.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Font Family Selector */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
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
                className={`text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E6F7F8] text-[#0E7C86] border-[#25B9C5]'
                    : 'bg-[#F4F6F8] text-[#141B24] border-transparent hover:border-[#CBD5E1]'
                }`}
              >
                {font.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Advanced Custom Color Engine: Multi-Zone + Spectrum/HEX + WCAG Contrast Helper */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
            <Palette className="w-3.5 h-3.5 text-[#0F5C6E]" />
            Advanced Custom Color Engine
          </div>
          <button
            type="button"
            onClick={handleResetColors}
            className="inline-flex items-center gap-1 rounded-md border border-[#DCE2E8] bg-[#F4F6F8] px-2.5 py-1 text-[11px] font-semibold text-[#4A5568] hover:text-[#1E3A5F] hover:bg-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to Default
          </button>
        </div>

        {/* 6 Curated Multi-Zone Palettes */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-[#64748B]">
            Curated Multi-Zone Palettes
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
                      : 'border-[#DCE2E8] bg-white hover:border-[#0F5C6E]/60'
                  }`}
                >
                  <div className="flex items-center gap-1 mb-1">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: palette.zones.headerBg }}
                      title="Header / Sidebar"
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: palette.zones.headings }}
                      title="Headings"
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: palette.zones.badges }}
                      title="Badges & Links"
                    />
                  </div>
                  <div className="text-[11px] font-bold text-[#1E3A5F] truncate">
                    {palette.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Zone Color Targeting Controls */}
        <div className="space-y-2.5 pt-2 border-t border-[#F1F5F9]">
          <div className="text-[11px] font-semibold text-[#64748B]">
            Multi-Zone Color Targeting (Spectrum &amp; HEX)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                ['primary', 'Primary Accent'],
                ['headerBg', 'Header / Sidebar'],
                ['headings', 'Headings'],
                ['badges', 'Badges & Links'],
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
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-[#DCE2E8] bg-[#F8FAFC] text-[#4A5568] hover:border-[#0F5C6E]/50'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/70"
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
            headingContrast.level === 'Low' || badgeContrast.level === 'Low'
              ? 'border-[#F5A000] bg-[#FFF8E6]'
              : 'border-[#D4DAA8] bg-[#E8EBCB]/70'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A5F]">
              {headingContrast.level === 'Low' || badgeContrast.level === 'Low' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[#D98B00]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2B4C3F]" />
              )}
              <span>Contrast &amp; Print Readability Check</span>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold text-[#1E3A5F]">
              <span>Headings {headingContrast.ratio}:1 ({headingContrast.level})</span>
              <span className="text-[#94A3B8]">·</span>
              <span>Header {headerContrastRatio}:1</span>
            </div>
          </div>

          {(headingContrast.level === 'Low' || badgeContrast.level === 'Low') ? (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-[11px] text-[#7A4F00] leading-snug flex-1">
                {headingContrast.level === 'Low'
                  ? `Headings (${colorZones.headings}) are too light on white A4 paper.`
                  : `Badges & links (${colorZones.badges}) have low contrast on white paper.`}{' '}
                Darken slightly for crisp print &amp; recruiter legibility.
              </p>
              <button
                type="button"
                onClick={() => {
                  const fixedHeadings = ensureLegibleOnWhite(colorZones.headings);
                  const fixedBadges = ensureLegibleOnWhite(colorZones.badges);
                  onChange((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      colorZones: {
                        ...colorZones,
                        headings: fixedHeadings,
                        badges: fixedBadges,
                      },
                    },
                  }));
                  setHexDraft('');
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#F5A000] px-2.5 py-1 text-[11px] font-bold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                Auto-Fix Contrast
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#2B4C3F] leading-snug">
              WCAG AA/AAA readable on white A4 paper. Header text automatically adapts to{' '}
              {headerTextColor === '#FFFFFF' ? 'crisp white' : 'deep charcoal'} for optimal legibility.
            </p>
          )}
        </div>
      </div>

      {/* Density & Skill Presentation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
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
                className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  settings.fontSize === scale
                    ? 'bg-[#E6F7F8] text-[#0E7C86] border-[#25B9C5]'
                    : 'bg-[#F4F6F8] text-[#4A5568] border-transparent hover:text-[#141B24]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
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
                className={`py-2 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                  settings.skillDisplay === mode
                    ? 'bg-[#E6F7F8] text-[#0E7C86] border-[#25B9C5]'
                    : 'bg-[#F4F6F8] text-[#4A5568] border-transparent hover:text-[#141B24]'
                }`}
              >
                {mode}
              </button>
            ))}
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
          <h2 className="font-display text-base font-bold text-[#1E3A5F]">
            Section Order &amp; Visibility
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Drag and drop any section row or use the up/down arrows — your live A4 template preview updates immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={resetOrder}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE2E8] bg-white px-3 py-1.5 text-xs font-medium text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#1E3A5F] cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#F1F5F9] overflow-hidden">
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
                  ? 'opacity-45 bg-[#F4F6F8]'
                  : isDropTarget
                  ? 'bg-[#E6F7F8]/70 ring-2 ring-inset ring-[#0F5C6E]'
                  : 'bg-white hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="p-1 rounded text-[#94A3B8] hover:text-[#1E3A5F] cursor-grab active:cursor-grabbing shrink-0"
                  title="Drag to reorder section"
                  aria-hidden="true"
                >
                  <GripVertical className="w-4 h-4" />
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-[#0F5C6E] w-5 shrink-0">
                  0{idx + 1}
                </span>
                <span
                  className={`text-sm font-medium truncate ${
                    visible ? 'text-[#141B24]' : 'text-[#94A3B8] line-through'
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
                  className="p-1.5 rounded hover:bg-[#E6F7F8] text-[#4A5568] hover:text-[#0F5C6E] disabled:opacity-30 cursor-pointer"
                  title="Move section up"
                  aria-label={`Move ${SECTION_LABELS[key]} up`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === sectionOrder.length - 1}
                  className="p-1.5 rounded hover:bg-[#E6F7F8] text-[#4A5568] hover:text-[#0F5C6E] disabled:opacity-30 cursor-pointer"
                  title="Move section down"
                  aria-label={`Move ${SECTION_LABELS[key]} down`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleVisibility(key)}
                  className={`ml-1 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    visible
                      ? 'bg-[#E6F7F8] text-[#0F5C6E] border border-[#25B9C5]/45'
                      : 'bg-[#F4F6F8] text-[#64748B] border border-[#DCE2E8]'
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

      <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/70 px-4 py-3 text-xs text-[#2B4C3F] leading-relaxed">
        <strong>Live Sync:</strong> Single-column, timeline, academic, and skill-matrix layouts follow your exact section order top-to-bottom. Sidebar and two-column layouts preserve your relative priority within their main and sidebar columns.
      </div>
    </div>
  );
};

/* =========================================================================
   DATA, JSON BACKUP, SNAPSHOTS & SUPABASE SYNC PANEL
   ========================================================================= */
interface BackupPanelProps {
  snapshots: CVSnapshot[];
  lastSavedAt: string;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onExportHTML: () => void;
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
        <h2 className="font-display text-base font-bold text-[#141B24]">
          Backup, Snapshots &amp; Sync Readiness
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          All edits auto-save in your browser ({lastSavedAt ? `last saved ${lastSavedAt}` : 'active'}). Export JSON anytime for portable backup.
        </p>
      </div>

      {/* JSON & Standalone HTML Actions */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
          Portable Backup &amp; Export
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onExportJSON}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#F5A000] px-4 py-2.5 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#25B9C5] bg-[#E6F7F8] px-4 py-2.5 text-xs font-semibold text-[#0E7C86] hover:bg-[#25B9C5]/20 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import JSON Backup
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

        <button
          type="button"
          onClick={onExportHTML}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#DCE2E8] bg-[#F4F6F8] px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer"
        >
          <FileCode2 className="w-4 h-4 text-[#0E7C86]" />
          Download Standalone Printable HTML
        </button>
      </div>

      {/* Local Snapshots */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
          Manual Save Snapshots
        </div>
        <form onSubmit={handleSaveSnap} className="flex gap-2">
          <input
            type="text"
            value={snapshotLabel}
            onChange={(e) => setSnapshotLabel(e.target.value)}
            placeholder="Snapshot label (e.g. Munich Robotics Role)"
            className="flex-1 rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-xs text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE2E8] bg-[#F4F6F8] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#E8EBCB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save Snapshot
          </button>
        </form>

        {snapshots.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            No snapshots saved yet. Create snapshots to keep tailored versions for different roles.
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#141B24] truncate">
                    {snap.label}
                  </div>
                  <div className="text-[11px] text-[#64748B] font-mono-tabular">
                    {new Date(snap.savedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestoreSnapshot(snap)}
                    className="rounded-md border border-[#25B9C5]/50 bg-[#E6F7F8] px-2.5 py-1 text-xs font-semibold text-[#0E7C86] hover:bg-[#25B9C5]/20 cursor-pointer"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="p-1.5 rounded text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer"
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
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
          Quick Reset &amp; Demo Data
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE2E8] bg-[#F4F6F8] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#E8EBCB] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0E7C86]" />
            Load Sample CV
          </button>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Fields
          </button>
        </div>
      </div>

      {/* Supabase Architecture Readiness Note */}
      <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/70 p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#3E461F]">
          <Database className="w-4 h-4" />
          Supabase Cloud Sync Ready
        </div>
        <p className="text-xs text-[#3E461F] leading-relaxed">
          All CV and Cover Letter data lives in a centralized <code className="font-mono-tabular font-semibold">CVState</code> store
          with <code className="font-mono-tabular">loadState()</code>,{' '}
          <code className="font-mono-tabular">saveState()</code>,{' '}
          <code className="font-mono-tabular">applyOCRData()</code>, and{' '}
          <code className="font-mono-tabular">toSupabasePayload()</code> ready for PostgreSQL JSONB sync.
        </p>
      </div>
    </div>
  );
};
