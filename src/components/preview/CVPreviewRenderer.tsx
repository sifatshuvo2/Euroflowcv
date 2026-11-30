import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  CVState,
  FONT_FAMILY_OPTIONS,
  FontScale,
  ForeignLanguageItem,
  PhotoFocus,
  PhotoShape,
  SectionKey,
  SkillDisplayMode,
  SkillItem,
} from '../../types/cv';
import { renderFormattedBlock, renderFormattedInline } from '../../utils/markdown';
import { EuropassHeaderBadge } from './EuropassHeaderBadge';

const A4_PAGE_HEIGHT_PX = 1123;
const PhotoZoomContext = React.createContext<number>(1);

interface SmartBreakAlert {
  entryId: string;
  kind: 'experience' | 'education';
  label: string;
  topPx: number;
  startPage: number;
  endPage: number;
  forced: boolean;
}

interface CVPreviewRendererProps {
  state: CVState;
  /**
   * Smart Layout tightening tier (0 = normal, 1-3 = progressive gentle spacing compression
   * applied automatically when Smart Layout detects slight single-page A4 overflow).
   */
  smartTightenLevel?: 0 | 1 | 2 | 3;
  /**
   * When true (interactive A4 workspace canvas), inspects Work Experience & Education items
   * against A4 page boundaries and renders Smart Page Break suggestions.
   */
  showSmartBreakAlerts?: boolean;
  /**
   * Callback to toggle `break-before: page` on a specific Work Experience or Education item.
   */
  onToggleForceBreak?: (entryId: string) => void;
  /**
   * Reports how many Work Experience / Education entries currently straddle a page boundary.
   */
  onSmartBreakCountChange?: (count: number) => void;
}

interface ScaleTokens {
  base: string;
  lineHeight: number;
  name: string;
  role: string;
  sectionHeading: string;
  itemTitle: string;
  meta: string;
  sectionGap: string;
  itemGap: string;
  pagePad: string;
}

const FONT_SCALE_TOKENS: Record<FontScale, ScaleTokens> = {
  compact: {
    base: '9.2pt',
    lineHeight: 1.38,
    name: '18.5pt',
    role: '10.3pt',
    sectionHeading: '9.4pt',
    itemTitle: '9.7pt',
    meta: '8.2pt',
    sectionGap: '10px',
    itemGap: '7px',
    pagePad: '11.5mm',
  },
  normal: {
    base: '10pt',
    lineHeight: 1.44,
    name: '20.5pt',
    role: '11.4pt',
    sectionHeading: '10pt',
    itemTitle: '10.4pt',
    meta: '8.7pt',
    sectionGap: '14px',
    itemGap: '10px',
    pagePad: '14.5mm',
  },
  spacious: {
    base: '10.6pt',
    lineHeight: 1.5,
    name: '22.5pt',
    role: '12pt',
    sectionHeading: '10.8pt',
    itemTitle: '11pt',
    meta: '9.2pt',
    sectionGap: '18px',
    itemGap: '13px',
    pagePad: '16.5mm',
  },
};

function applySmartTightening(baseTokens: ScaleTokens, level: 0 | 1 | 2 | 3): ScaleTokens {
  if (level === 0) return baseTokens;
  if (level === 1) {
    return {
      ...baseTokens,
      lineHeight: Math.max(1.32, baseTokens.lineHeight - 0.06),
      sectionGap: '10px',
      itemGap: '7px',
      pagePad: '12mm',
    };
  }
  if (level === 2) {
    return {
      ...baseTokens,
      base: '9.3pt',
      lineHeight: 1.3,
      sectionGap: '8px',
      itemGap: '6px',
      pagePad: '10.5mm',
    };
  }
  return {
    ...baseTokens,
    base: '8.8pt',
    name: '18pt',
    role: '10pt',
    sectionHeading: '9pt',
    itemTitle: '9.3pt',
    meta: '8pt',
    lineHeight: 1.26,
    sectionGap: '7px',
    itemGap: '5px',
    pagePad: '9.5mm',
  };
}

function getFontFamilyCss(id: CVState['settings']['fontFamily']): string {
  return (
    FONT_FAMILY_OPTIONS.find((f) => f.id === id)?.cssValue ??
    FONT_FAMILY_OPTIONS[0].cssValue
  );
}

function getContrastTextColor(hex: string): '#FFFFFF' | '#141B24' {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#141B24' : '#FFFFFF';
}

function formatDateRange(start: string, end: string, ongoing: boolean): string {
  if (!start && !end && !ongoing) return '';
  if (ongoing) return `${start || 'Start'} – Present`;
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

function formatBirthDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return iso;
}

function getPhotoShapeClass(shape: PhotoShape): string {
  if (shape === 'circle') return 'rounded-full';
  if (shape === 'square') return 'rounded-none';
  return 'rounded-lg';
}

function getPhotoFocusClass(focus: PhotoFocus): string {
  if (focus === 'bottom') return 'object-bottom';
  if (focus === 'center') return 'object-center';
  return 'object-top';
}

const ProfilePhoto: React.FC<{
  src: string;
  name: string;
  shape: PhotoShape;
  focus: PhotoFocus;
  sizeClass: string;
  borderColor?: string;
}> = ({ src, name, shape, focus, sizeClass, borderColor }) => {
  const [failed, setFailed] = useState(false);
  const zoom = useContext(PhotoZoomContext);

  if (!src) return null;

  const initials = (name || 'CV')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  if (failed) {
    return (
      <div
        className={`${sizeClass} ${getPhotoShapeClass(
          shape
        )} shrink-0 flex items-center justify-center bg-[#E8EBCB] text-[#3E461F] font-display font-bold text-lg`}
        style={{ border: borderColor ? `2px solid ${borderColor}` : '1px solid #DCE2E8' }}
      >
        {initials || 'CV'}
      </div>
    );
  }

  const safeZoom = Math.min(1.8, Math.max(1, Number.isFinite(zoom) ? zoom : 1));
  const origin =
    focus === 'top' ? 'top center' : focus === 'bottom' ? 'bottom center' : 'center center';

  return (
    <div
      className={`${sizeClass} ${getPhotoShapeClass(shape)} shrink-0 overflow-hidden bg-[#F4F6F8]`}
      style={{ border: borderColor ? `2px solid ${borderColor}` : '1px solid rgba(20,27,36,0.12)' }}
    >
      <img
        src={src}
        alt={name ? `${name} profile photo` : 'Profile photo'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full ${getPhotoFocusClass(focus)} object-cover`}
        style={
          safeZoom > 1
            ? { transform: `scale(${safeZoom})`, transformOrigin: origin }
            : undefined
        }
      />
    </div>
  );
};

const CEFRTable: React.FC<{
  motherTongues: string;
  languages: ForeignLanguageItem[];
  accentColor: string;
  metaSize: string;
  compact?: boolean;
}> = ({ motherTongues, languages, accentColor, metaSize, compact = false }) => {
  if (!motherTongues.trim() && languages.length === 0) return null;

  return (
    <div className="cv-entry-avoid-break">
      {motherTongues.trim() && (
        <div className="mb-1.5" style={{ fontSize: metaSize }}>
          <span className="font-semibold text-[#141B24]">Mother tongue(s): </span>
          <span className="text-[#334155]">{motherTongues}</span>
        </div>
      )}
      {languages.length > 0 && (
        <div className="overflow-hidden border border-[#DCE2E8] rounded-sm">
          <table className="w-full border-collapse text-left" style={{ fontSize: metaSize }}>
            <thead>
              <tr style={{ backgroundColor: `${accentColor}12` }}>
                <th
                  rowSpan={2}
                  className={`border-b border-r border-[#DCE2E8] font-semibold text-[#141B24] ${
                    compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
                  }`}
                >
                  Language
                </th>
                <th
                  colSpan={2}
                  className="border-b border-r border-[#DCE2E8] text-center font-semibold text-[#141B24] px-1.5 py-0.5"
                >
                  Understanding
                </th>
                <th
                  colSpan={2}
                  className="border-b border-r border-[#DCE2E8] text-center font-semibold text-[#141B24] px-1.5 py-0.5"
                >
                  Speaking
                </th>
                <th
                  rowSpan={2}
                  className="border-b border-[#DCE2E8] text-center font-semibold text-[#141B24] px-1.5 py-0.5"
                >
                  Writing
                </th>
              </tr>
              <tr style={{ backgroundColor: `${accentColor}08` }}>
                <th className="border-b border-r border-[#DCE2E8] text-center font-medium text-[#4A5568] px-1 py-0.5">
                  Listening
                </th>
                <th className="border-b border-r border-[#DCE2E8] text-center font-medium text-[#4A5568] px-1 py-0.5">
                  Reading
                </th>
                <th className="border-b border-r border-[#DCE2E8] text-center font-medium text-[#4A5568] px-1 py-0.5">
                  Interaction
                </th>
                <th className="border-b border-r border-[#DCE2E8] text-center font-medium text-[#4A5568] px-1 py-0.5">
                  Production
                </th>
              </tr>
            </thead>
            <tbody>
              {languages.map((lang, idx) => (
                <tr
                  key={lang.id}
                  className={idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'}
                >
                  <td
                    className={`border-r border-[#E2E8F0] font-semibold text-[#141B24] ${
                      compact ? 'px-2 py-0.5' : 'px-2.5 py-1'
                    }`}
                  >
                    {lang.name || 'Language'}
                  </td>
                  <td className="border-r border-[#E2E8F0] text-center font-mono-tabular font-medium text-[#141B24] px-1 py-0.5">
                    {lang.listening}
                  </td>
                  <td className="border-r border-[#E2E8F0] text-center font-mono-tabular font-medium text-[#141B24] px-1 py-0.5">
                    {lang.reading}
                  </td>
                  <td className="border-r border-[#E2E8F0] text-center font-mono-tabular font-medium text-[#141B24] px-1 py-0.5">
                    {lang.spokenInteraction}
                  </td>
                  <td className="border-r border-[#E2E8F0] text-center font-mono-tabular font-medium text-[#141B24] px-1 py-0.5">
                    {lang.spokenProduction}
                  </td>
                  <td className="text-center font-mono-tabular font-medium text-[#141B24] px-1 py-0.5">
                    {lang.writing}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div
            className="px-2.5 py-1 bg-[#F8FAFC] border-t border-[#E2E8F0] text-[#64748B]"
            style={{ fontSize: '7.4pt' }}
          >
            Levels: A1/A2 Basic user · B1/B2 Independent user · C1/C2 Proficient user (CEFR)
          </div>
        </div>
      )}
    </div>
  );
};

const SkillsRenderer: React.FC<{
  skills: SkillItem[];
  displayMode: SkillDisplayMode;
  accentColor: string;
  metaSize: string;
  compact?: boolean;
}> = ({ skills, displayMode, accentColor, metaSize, compact = false }) => {
  if (skills.length === 0) return null;

  const rawGroups: Array<{ key: SkillItem['category']; label: string; items: SkillItem[] }> = [
    {
      key: 'digital',
      label: 'Digital Skills (DigComp)',
      items: skills.filter((s) => s.category === 'digital'),
    },
    {
      key: 'technical',
      label: 'Technical Skills',
      items: skills.filter((s) => s.category === 'technical'),
    },
    {
      key: 'soft',
      label: 'Organisational & Soft Skills',
      items: skills.filter((s) => s.category === 'soft'),
    },
  ];
  const groups = rawGroups.filter((g) => g.items.length > 0);

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {groups.map((group) => (
        <div key={group.key} className="cv-entry-avoid-break">
          <div
            className="font-semibold text-[#141B24] mb-0.5"
            style={{ fontSize: metaSize }}
          >
            {group.label}
          </div>

          {displayMode === 'tags' && (
            <div className="flex flex-wrap gap-1">
              {group.items.map((item) => (
                <span
                  key={item.id}
                  className="inline-block border border-[#DCE2E8] bg-[#F8FAFC] px-1.5 py-0.5 rounded text-[#1E293B]"
                  style={{ fontSize: metaSize }}
                >
                  {item.name}
                </span>
              ))}
            </div>
          )}

          {displayMode === 'bars' && (
            <div className="space-y-1">
              {group.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1" style={{ fontSize: metaSize }}>
                    <span className="text-[#1E293B] font-medium">{item.name}</span>
                    {item.digCompArea && !compact && (
                      <span className="text-[#64748B]"> · {item.digCompArea}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" aria-label={`Level ${item.level} of 5`}>
                    {[1, 2, 3, 4, 5].map((step) => (
                      <span
                        key={step}
                        className="inline-block w-3 h-1.5 rounded-xs"
                        style={{
                          backgroundColor: step <= item.level ? accentColor : '#E2E8F0',
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {displayMode === 'structured' && (
            <div className="space-y-0.5" style={{ fontSize: metaSize }}>
              {group.key === 'digital' ? (
                group.items.map((item) => (
                  <div key={item.id} className="text-[#334155] leading-snug">
                    {item.digCompArea ? (
                      <>
                        <span className="font-medium text-[#141B24]">{item.digCompArea}: </span>
                        <span>{item.name}</span>
                      </>
                    ) : (
                      <span>{item.name}</span>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-[#334155] leading-snug">
                  {group.items.map((item, i) => (
                    <React.Fragment key={item.id}>
                      <span>{item.name}</span>
                      {i < group.items.length - 1 && (
                        <span className="mx-1.5 text-[#94A3B8]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

function isCVBlank(state: CVState): boolean {
  return (
    !state.personal.fullName.trim() &&
    !state.personal.jobTitle.trim() &&
    !state.summary.trim() &&
    state.experience.length === 0 &&
    state.education.length === 0 &&
    state.skills.length === 0 &&
    state.languages.foreignLanguages.length === 0
  );
}

/**
 * Checks whether an individual section has real content so Smart Layout cleanly omits empty blocks.
 */
function hasSectionContent(key: SectionKey, state: CVState): boolean {
  switch (key) {
    case 'summary':
      return Boolean(state.summary.trim());
    case 'experience':
      return state.experience.some(
        (e) => e.jobTitle.trim() || e.employer.trim() || e.highlights.trim()
      );
    case 'education':
      return state.education.some(
        (e) => e.degree.trim() || e.institution.trim() || e.highlights.trim()
      );
    case 'languages':
      return Boolean(
        state.languages.motherTongues.trim() ||
          state.languages.foreignLanguages.some((l) => l.name.trim())
      );
    case 'skills':
      return state.skills.some((s) => s.name.trim());
    case 'projects':
      return state.projects.some((p) => p.name.trim() || p.description.trim());
    case 'certifications':
      return state.certifications.some((c) => c.name.trim() || c.issuer.trim());
    case 'awards':
      return state.awards.some((a) => a.title.trim() || a.description.trim());
    case 'publications':
      return (state.publications ?? []).some((p) => p.title.trim() || p.venue.trim());
    case 'volunteering':
      return (state.volunteering ?? []).some((v) => v.role.trim() || v.organization.trim());
    case 'references':
      return (
        state.settings.referencesAvailableOnRequest ||
        state.references.some((r) => r.name.trim())
      );
    default:
      return false;
  }
}

function renderSectionBlock(
  key: SectionKey,
  state: CVState,
  tokens: ScaleTokens,
  options: {
    headingStyle: 'underline' | 'bar' | 'academic';
    compact?: boolean;
    twoColTimeline?: boolean;
  }
): React.ReactNode {
  const { settings } = state;
  if (!settings.sectionVisibility[key]) return null;
  if (!hasSectionContent(key, state)) return null;

  const headingColor =
    settings.colorZones?.headings || settings.colorZones?.primary || settings.accentColor;
  const accent =
    settings.colorZones?.badges || settings.colorZones?.primary || settings.accentColor;
  const primaryBarColor = settings.colorZones?.primary || headingColor;

  const renderHeading = (title: string) => {
    if (options.headingStyle === 'bar') {
      return (
        <h2
          className="cv-section-heading font-display font-bold tracking-wide uppercase pb-1 mb-1.5 border-b-2"
          style={{
            fontSize: tokens.sectionHeading,
            color: headingColor,
            borderColor: primaryBarColor,
          }}
        >
          {title}
        </h2>
      );
    }
    if (options.headingStyle === 'academic') {
      return (
        <h2
          className="cv-section-heading font-display font-bold uppercase tracking-wider px-2 py-0.5 mb-1.5"
          style={{
            fontSize: tokens.sectionHeading,
            color: headingColor,
            backgroundColor: `${headingColor}12`,
            borderBottom: `1px solid ${headingColor}40`,
          }}
        >
          {title}
        </h2>
      );
    }
    return (
      <h2
        className="cv-section-heading font-display font-bold tracking-wide uppercase pb-1 mb-1.5 border-b border-[#CBD5E1]"
        style={{
          fontSize: tokens.sectionHeading,
          color: headingColor,
        }}
      >
        {title}
      </h2>
    );
  };

  switch (key) {
    case 'summary': {
      return (
        <section key="summary" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('About Me')}
          {renderFormattedBlock(state.summary)}
        </section>
      );
    }

    case 'experience': {
      const items = state.experience.filter(
        (e) => e.jobTitle.trim() || e.employer.trim() || e.highlights.trim()
      );
      const forcedIds = state.settings.pageBreakBeforeIds ?? [];
      return (
        <section key="experience" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Work Experience')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.itemGap }}>
            {items.map((item) => {
              const dateRange = formatDateRange(item.startDate, item.endDate, item.isPresent);
              const location = [item.city, item.country].filter(Boolean).join(', ');
              const isForcedBreak = forcedIds.includes(item.id);
              const entryLabel = item.jobTitle.trim() || item.employer.trim() || 'Work Experience';

              if (options.twoColTimeline) {
                return (
                  <div
                    key={item.id}
                    data-cv-entry-kind="experience"
                    data-cv-entry-id={item.id}
                    data-cv-entry-label={entryLabel}
                    className={`cv-entry-avoid-break grid grid-cols-[125px_1fr] gap-3 ${
                      isForcedBreak ? 'a4-page-break-before' : ''
                    }`}
                  >
                    <div
                      className="font-mono-tabular text-[#4A5568] pt-0.5 leading-snug"
                      style={{ fontSize: tokens.meta }}
                    >
                      <div>{dateRange}</div>
                      {location && <div className="text-[#64748B] mt-0.5">{location}</div>}
                    </div>
                    <div>
                      <div
                        className="font-display font-bold text-[#141B24] leading-snug"
                        style={{ fontSize: tokens.itemTitle }}
                      >
                        {item.jobTitle || 'Role Title'}
                      </div>
                      {item.employer && (
                        <div
                          className="font-medium mb-0.5"
                          style={{ color: accent, fontSize: tokens.meta }}
                        >
                          {item.employer}
                        </div>
                      )}
                      {item.highlights.trim() &&
                        renderFormattedBlock(item.highlights, { treatAllLinesAsBullets: true })}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  data-cv-entry-kind="experience"
                  data-cv-entry-id={item.id}
                  data-cv-entry-label={entryLabel}
                  className={`cv-entry-avoid-break ${
                    isForcedBreak ? 'a4-page-break-before' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <div
                      className="font-display font-bold text-[#141B24]"
                      style={{ fontSize: tokens.itemTitle }}
                    >
                      {item.jobTitle || 'Role Title'}
                    </div>
                    {dateRange && (
                      <span
                        className="font-mono-tabular text-[#4A5568] shrink-0"
                        style={{ fontSize: tokens.meta }}
                      >
                        {dateRange}
                      </span>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1.5 flex-wrap mb-0.5"
                    style={{ fontSize: tokens.meta }}
                  >
                    {item.employer && (
                      <span className="font-semibold" style={{ color: accent }}>
                        {item.employer}
                      </span>
                    )}
                    {item.employer && location && (
                      <span className="text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {location && <span className="text-[#4A5568]">{location}</span>}
                  </div>
                  {item.highlights.trim() &&
                    renderFormattedBlock(item.highlights, { treatAllLinesAsBullets: true })}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case 'education': {
      const items = state.education.filter(
        (e) => e.degree.trim() || e.institution.trim() || e.highlights.trim()
      );
      const forcedIds = state.settings.pageBreakBeforeIds ?? [];
      return (
        <section key="education" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Education & Training')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.itemGap }}>
            {items.map((item) => {
              const dateRange = formatDateRange(item.startDate, item.endDate, item.isOngoing);
              const isForcedBreak = forcedIds.includes(item.id);
              const entryLabel = item.degree.trim() || item.institution.trim() || 'Education';

              if (options.twoColTimeline) {
                return (
                  <div
                    key={item.id}
                    data-cv-entry-kind="education"
                    data-cv-entry-id={item.id}
                    data-cv-entry-label={entryLabel}
                    className={`cv-entry-avoid-break grid grid-cols-[125px_1fr] gap-3 ${
                      isForcedBreak ? 'a4-page-break-before' : ''
                    }`}
                  >
                    <div
                      className="font-mono-tabular text-[#4A5568] pt-0.5 leading-snug"
                      style={{ fontSize: tokens.meta }}
                    >
                      <div>{dateRange}</div>
                      {item.location && <div className="text-[#64748B] mt-0.5">{item.location}</div>}
                    </div>
                    <div>
                      <div
                        className="font-display font-bold text-[#141B24] leading-snug"
                        style={{ fontSize: tokens.itemTitle }}
                      >
                        {item.degree || 'Qualification'}
                      </div>
                      <div
                        className="flex items-center gap-1.5 flex-wrap mb-0.5"
                        style={{ fontSize: tokens.meta }}
                      >
                        {item.institution && (
                          <span className="font-medium" style={{ color: accent }}>
                            {item.institution}
                          </span>
                        )}
                        {item.eqfLevel && (
                          <>
                            <span className="text-[#94A3B8]" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono-tabular text-[#4A5568]">{item.eqfLevel}</span>
                          </>
                        )}
                        {item.grade && (
                          <>
                            <span className="text-[#94A3B8]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#4A5568]">Grade: {item.grade}</span>
                          </>
                        )}
                      </div>
                      {item.highlights.trim() &&
                        renderFormattedBlock(item.highlights, { treatAllLinesAsBullets: true })}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  data-cv-entry-kind="education"
                  data-cv-entry-id={item.id}
                  data-cv-entry-label={entryLabel}
                  className={`cv-entry-avoid-break ${
                    isForcedBreak ? 'a4-page-break-before' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <div
                      className="font-display font-bold text-[#141B24]"
                      style={{ fontSize: tokens.itemTitle }}
                    >
                      {item.degree || 'Qualification'}
                    </div>
                    {dateRange && (
                      <span
                        className="font-mono-tabular text-[#4A5568] shrink-0"
                        style={{ fontSize: tokens.meta }}
                      >
                        {dateRange}
                      </span>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1.5 flex-wrap mb-0.5"
                    style={{ fontSize: tokens.meta }}
                  >
                    {item.institution && (
                      <span className="font-semibold" style={{ color: accent }}>
                        {item.institution}
                      </span>
                    )}
                    {item.location && (
                      <>
                        <span className="text-[#94A3B8]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#4A5568]">{item.location}</span>
                      </>
                    )}
                    {item.eqfLevel && (
                      <>
                        <span className="text-[#94A3B8]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-tabular text-[#4A5568]">{item.eqfLevel}</span>
                      </>
                    )}
                    {item.grade && (
                      <>
                        <span className="text-[#94A3B8]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#4A5568]">Grade: {item.grade}</span>
                      </>
                    )}
                  </div>
                  {item.highlights.trim() &&
                    renderFormattedBlock(item.highlights, { treatAllLinesAsBullets: true })}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case 'languages': {
      return (
        <section key="languages" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Language Skills (CEFR)')}
          <CEFRTable
            motherTongues={state.languages.motherTongues}
            languages={state.languages.foreignLanguages.filter((l) => l.name.trim())}
            accentColor={accent}
            metaSize={tokens.meta}
            compact={options.compact}
          />
        </section>
      );
    }

    case 'skills': {
      return (
        <section key="skills" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Digital & Core Skills')}
          <SkillsRenderer
            skills={state.skills.filter((s) => s.name.trim())}
            displayMode={settings.skillDisplay}
            accentColor={accent}
            metaSize={tokens.meta}
            compact={options.compact}
          />
        </section>
      );
    }

    case 'projects': {
      const items = state.projects.filter((p) => p.name.trim() || p.description.trim());
      return (
        <section key="projects" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Projects & Research')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.itemGap }}>
            {items.map((proj) => (
              <div key={proj.id} className="cv-entry-avoid-break">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <div
                    className="font-display font-bold text-[#141B24]"
                    style={{ fontSize: tokens.itemTitle }}
                  >
                    {proj.name || 'Project Title'}
                  </div>
                  {proj.period && (
                    <span
                      className="font-mono-tabular text-[#4A5568] shrink-0"
                      style={{ fontSize: tokens.meta }}
                    >
                      {proj.period}
                    </span>
                  )}
                </div>
                {(proj.role || proj.link) && (
                  <div
                    className="flex items-center gap-1.5 flex-wrap mb-0.5"
                    style={{ fontSize: tokens.meta }}
                  >
                    {proj.role && (
                      <span className="font-medium" style={{ color: accent }}>
                        {proj.role}
                      </span>
                    )}
                    {proj.role && proj.link && (
                      <span className="text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {proj.link && <span className="text-[#4A5568]">{proj.link}</span>}
                  </div>
                )}
                {proj.description && (
                  <p className="text-[#334155] leading-snug">
                    {renderFormattedInline(proj.description)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'certifications': {
      const items = state.certifications.filter((c) => c.name.trim() || c.issuer.trim());
      return (
        <section key="certifications" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Certifications')}
          <div className="space-y-1">
            {items.map((cert) => (
              <div
                key={cert.id}
                className="cv-entry-avoid-break flex items-baseline justify-between gap-2 flex-wrap"
              >
                <div>
                  <span className="font-semibold text-[#141B24]">{cert.name}</span>
                  {cert.issuer && (
                    <span className="text-[#4A5568]" style={{ fontSize: tokens.meta }}>
                      {' '}
                      — {cert.issuer}
                    </span>
                  )}
                  {cert.credentialId && (
                    <span
                      className="font-mono-tabular text-[#64748B]"
                      style={{ fontSize: tokens.meta }}
                    >
                      {' '}
                      ({cert.credentialId})
                    </span>
                  )}
                </div>
                {cert.date && (
                  <span
                    className="font-mono-tabular text-[#4A5568] shrink-0"
                    style={{ fontSize: tokens.meta }}
                  >
                    {cert.date}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'awards': {
      const items = state.awards.filter((a) => a.title.trim() || a.description.trim());
      return (
        <section key="awards" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Honors & Awards')}
          <div className="space-y-1.5">
            {items.map((award) => (
              <div key={award.id} className="cv-entry-avoid-break">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <div>
                    <span className="font-semibold text-[#141B24]">{award.title}</span>
                    {award.issuer && (
                      <span className="text-[#4A5568]" style={{ fontSize: tokens.meta }}>
                        {' '}
                        — {award.issuer}
                      </span>
                    )}
                  </div>
                  {award.date && (
                    <span
                      className="font-mono-tabular text-[#4A5568] shrink-0"
                      style={{ fontSize: tokens.meta }}
                    >
                      {award.date}
                    </span>
                  )}
                </div>
                {award.description && (
                  <p className="text-[#334155] leading-snug" style={{ fontSize: tokens.meta }}>
                    {renderFormattedInline(award.description)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'publications': {
      const items = (state.publications ?? []).filter(
        (p) => p.title.trim() || p.venue.trim()
      );
      return (
        <section key="publications" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Publications')}
          <div className="space-y-1.5">
            {items.map((pub) => (
              <div key={pub.id} className="cv-entry-avoid-break">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <span
                    className="font-semibold text-[#141B24]"
                    style={{ fontSize: tokens.itemTitle }}
                  >
                    {pub.title || 'Publication'}
                  </span>
                  {pub.date && (
                    <span
                      className="font-mono-tabular text-[#4A5568] shrink-0"
                      style={{ fontSize: tokens.meta }}
                    >
                      {pub.date}
                    </span>
                  )}
                </div>
                {(pub.venue || pub.link) && (
                  <div
                    className="flex items-center gap-1.5 flex-wrap"
                    style={{ fontSize: tokens.meta }}
                  >
                    {pub.venue && (
                      <span className="font-medium" style={{ color: accent }}>
                        {pub.venue}
                      </span>
                    )}
                    {pub.venue && pub.link && (
                      <span className="text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {pub.link && <span className="text-[#4A5568]">{pub.link}</span>}
                  </div>
                )}
                {pub.summary && (
                  <p className="text-[#334155] leading-snug" style={{ fontSize: tokens.meta }}>
                    {renderFormattedInline(pub.summary)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'volunteering': {
      const items = (state.volunteering ?? []).filter(
        (v) => v.role.trim() || v.organization.trim()
      );
      return (
        <section key="volunteering" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('Volunteering & Community')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.itemGap }}>
            {items.map((vol) => (
              <div key={vol.id} className="cv-entry-avoid-break">
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <div
                    className="font-display font-bold text-[#141B24]"
                    style={{ fontSize: tokens.itemTitle }}
                  >
                    {vol.role || 'Volunteer Role'}
                  </div>
                  {vol.period && (
                    <span
                      className="font-mono-tabular text-[#4A5568] shrink-0"
                      style={{ fontSize: tokens.meta }}
                    >
                      {vol.period}
                    </span>
                  )}
                </div>
                {(vol.organization || vol.location) && (
                  <div
                    className="flex items-center gap-1.5 flex-wrap mb-0.5"
                    style={{ fontSize: tokens.meta }}
                  >
                    {vol.organization && (
                      <span className="font-semibold" style={{ color: accent }}>
                        {vol.organization}
                      </span>
                    )}
                    {vol.organization && vol.location && (
                      <span className="text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {vol.location && <span className="text-[#4A5568]">{vol.location}</span>}
                  </div>
                )}
                {vol.description && (
                  <p className="text-[#334155] leading-snug">
                    {renderFormattedInline(vol.description)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'references': {
      return (
        <section key="references" style={{ marginBottom: tokens.sectionGap }}>
          {renderHeading('References')}
          {settings.referencesAvailableOnRequest ? (
            <p className="text-[#4A5568]" style={{ fontSize: tokens.meta }}>
              Professional references available upon request.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {state.references
                .filter((r) => r.name.trim())
                .map((ref) => (
                  <div key={ref.id} className="cv-entry-avoid-break">
                    <div className="font-semibold text-[#141B24]">{ref.name}</div>
                    {ref.roleAndOrg && (
                      <div className="text-[#4A5568]" style={{ fontSize: tokens.meta }}>
                        {ref.roleAndOrg}
                      </div>
                    )}
                    {ref.contact && (
                      <div className="text-[#64748B]" style={{ fontSize: tokens.meta }}>
                        {ref.contact}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </section>
      );
    }

    default:
      return null;
  }
}

/* =========================================================================
   TEMPLATE 1: CLASSIC EUROPASS SIDEBAR
   ========================================================================= */
const ClassicSidebarTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;
  const fullLocation = [personal.address, personal.city, personal.country]
    .filter(Boolean)
    .join(', ');

  const mainSections = settings.sectionOrder.filter(
    (s) => s !== 'skills' && s !== 'languages'
  );

  return (
    <div
      className="a4-sheet grid grid-cols-[67mm_1fr]"
      style={{
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      <aside
        className="flex flex-col gap-3.5 border-r border-[#E2E8F0]"
        style={{ backgroundColor: `${accent}09`, padding: tokens.pagePad }}
      >
        {personal.photoDataUrl && (
          <div className="flex justify-center">
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-28 h-28"
              borderColor={`${accent}45`}
            />
          </div>
        )}

        {(personal.email ||
          personal.phone ||
          fullLocation ||
          personal.linkedin ||
          personal.github ||
          personal.website ||
          personal.behance ||
          personal.twitter) && (
          <div>
            <h3
              className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
              style={{ fontSize: tokens.meta, color: accent, borderColor: `${accent}30` }}
            >
              Contact
            </h3>
            <dl className="space-y-1 break-words" style={{ fontSize: tokens.meta }}>
              {personal.email && (
                <div>
                  <dt className="text-[#64748B] font-medium">Email</dt>
                  <dd className="text-[#141B24]">{personal.email}</dd>
                </div>
              )}
              {personal.phone && (
                <div>
                  <dt className="text-[#64748B] font-medium">Phone</dt>
                  <dd className="font-mono-tabular text-[#141B24]">{personal.phone}</dd>
                </div>
              )}
              {fullLocation && (
                <div>
                  <dt className="text-[#64748B] font-medium">Address</dt>
                  <dd className="text-[#141B24]">{fullLocation}</dd>
                </div>
              )}
              {personal.linkedin && (
                <div>
                  <dt className="text-[#64748B] font-medium">LinkedIn</dt>
                  <dd className="text-[#141B24]">{personal.linkedin}</dd>
                </div>
              )}
              {personal.github && (
                <div>
                  <dt className="text-[#64748B] font-medium">GitHub</dt>
                  <dd className="text-[#141B24]">{personal.github}</dd>
                </div>
              )}
              {personal.website && (
                <div>
                  <dt className="text-[#64748B] font-medium">Portfolio</dt>
                  <dd className="text-[#141B24]">{personal.website}</dd>
                </div>
              )}
              {personal.behance && (
                <div>
                  <dt className="text-[#64748B] font-medium">Design Portfolio</dt>
                  <dd className="text-[#141B24]">{personal.behance}</dd>
                </div>
              )}
              {personal.twitter && (
                <div>
                  <dt className="text-[#64748B] font-medium">X / Twitter</dt>
                  <dd className="text-[#141B24]">{personal.twitter}</dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {(personal.dateOfBirth ||
          personal.nationality ||
          (personal.showGenderOnCV && personal.gender) ||
          personal.availability ||
          (personal.showDocumentNumberOnCV && personal.documentNumber) ||
          personal.drivingLicences.length > 0) && (
          <div>
            <h3
              className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
              style={{ fontSize: tokens.meta, color: accent, borderColor: `${accent}30` }}
            >
              Personal Info
            </h3>
            <dl className="space-y-1" style={{ fontSize: tokens.meta }}>
              {personal.dateOfBirth && (
                <div>
                  <dt className="text-[#64748B] font-medium">Date of Birth</dt>
                  <dd className="font-mono-tabular text-[#141B24]">
                    {formatBirthDate(personal.dateOfBirth)}
                  </dd>
                </div>
              )}
              {personal.nationality && (
                <div>
                  <dt className="text-[#64748B] font-medium">Nationality</dt>
                  <dd className="text-[#141B24]">{personal.nationality}</dd>
                </div>
              )}
              {personal.showGenderOnCV && personal.gender && (
                <div>
                  <dt className="text-[#64748B] font-medium">Gender</dt>
                  <dd className="text-[#141B24]">{personal.gender}</dd>
                </div>
              )}
              {personal.availability && (
                <div>
                  <dt className="text-[#64748B] font-medium">Availability</dt>
                  <dd className="text-[#141B24]">{personal.availability}</dd>
                </div>
              )}
              {personal.showDocumentNumberOnCV && personal.documentNumber && (
                <div>
                  <dt className="text-[#64748B] font-medium">
                    {personal.documentType || 'ID'} Number
                  </dt>
                  <dd className="font-mono-tabular text-[#141B24]">
                    {personal.documentNumber}
                  </dd>
                </div>
              )}
              {personal.drivingLicences.length > 0 && (
                <div>
                  <dt className="text-[#64748B] font-medium">Driving Licence</dt>
                  <dd className="font-mono-tabular font-semibold text-[#141B24]">
                    {personal.drivingLicences.join(', ')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {settings.sectionOrder
          .filter((s): s is 'languages' | 'skills' => s === 'languages' || s === 'skills')
          .map((sidebarSec) => {
            if (
              sidebarSec === 'languages' &&
              settings.sectionVisibility.languages &&
              hasSectionContent('languages', state)
            ) {
              return (
                <div key="sidebar-languages">
                  <h3
                    className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
                    style={{ fontSize: tokens.meta, color: accent, borderColor: `${accent}30` }}
                  >
                    Languages (CEFR)
                  </h3>
                  <div className="space-y-1.5" style={{ fontSize: tokens.meta }}>
                    {state.languages.motherTongues.trim() && (
                      <div>
                        <div className="text-[#64748B] font-medium">Mother Tongue</div>
                        <div className="font-semibold text-[#141B24]">
                          {state.languages.motherTongues}
                        </div>
                      </div>
                    )}
                    {state.languages.foreignLanguages
                      .filter((l) => l.name.trim())
                      .map((lang) => (
                        <div key={lang.id} className="cv-entry-avoid-break">
                          <div className="font-semibold text-[#141B24]">{lang.name}</div>
                          <div className="grid grid-cols-5 gap-0.5 mt-0.5 text-center font-mono-tabular">
                            {[
                              { k: 'L', v: lang.listening },
                              { k: 'R', v: lang.reading },
                              { k: 'SI', v: lang.spokenInteraction },
                              { k: 'SP', v: lang.spokenProduction },
                              { k: 'W', v: lang.writing },
                            ].map((cell) => (
                              <div
                                key={cell.k}
                                className="border border-[#DCE2E8] bg-white py-0.5 rounded-xs"
                              >
                                <div className="text-[6.8pt] text-[#64748B] leading-none">
                                  {cell.k}
                                </div>
                                <div className="font-semibold text-[#141B24] leading-tight mt-0.5">
                                  {cell.v}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    {state.languages.foreignLanguages.some((l) => l.name.trim()) && (
                      <div className="text-[7pt] text-[#64748B] leading-tight">
                        L: Listening · R: Reading · SI/SP: Spoken · W: Writing
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (
              sidebarSec === 'skills' &&
              settings.sectionVisibility.skills &&
              hasSectionContent('skills', state)
            ) {
              return (
                <div key="sidebar-skills">
                  <h3
                    className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
                    style={{ fontSize: tokens.meta, color: accent, borderColor: `${accent}30` }}
                  >
                    Digital &amp; Core Skills
                  </h3>
                  <SkillsRenderer
                    skills={state.skills.filter((s) => s.name.trim())}
                    displayMode={settings.skillDisplay}
                    accentColor={accent}
                    metaSize={tokens.meta}
                    compact
                  />
                </div>
              );
            }

            return null;
          })}
      </aside>

      <main style={{ padding: tokens.pagePad }}>
        {settings.showEuropassBadge && (
          <EuropassHeaderBadge accentColor={accent} compact={tokens.lineHeight < 1.36} />
        )}

        <header style={{ marginBottom: tokens.sectionGap }}>
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <p
              className="font-medium mt-0.5"
              style={{ fontSize: tokens.role, color: accent }}
            >
              {personal.jobTitle}
            </p>
          )}
        </header>

        {mainSections.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
          })
        )}
      </main>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 2: MINIMAL CORPORATE SINGLE-COLUMN (ATS-FRIENDLY)
   ========================================================================= */
const MinimalCorporateTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const personalMeta = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? `Gender: ${personal.gender}` : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'}: ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0
      ? `Driving Licence: ${personal.drivingLicences.join(', ')}`
      : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && (
        <EuropassHeaderBadge accentColor={accent} compact={tokens.lineHeight < 1.36} />
      )}

      <header
        className="flex items-start justify-between gap-5 pb-3 border-b border-[#CBD5E1]"
        style={{ marginBottom: tokens.sectionGap }}
      >
        <div className="min-w-0 flex-1">
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div
              className="font-medium mt-0.5"
              style={{ fontSize: tokens.role, color: accent }}
            >
              {personal.jobTitle}
            </div>
          )}

          {contactItems.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[#334155]"
              style={{ fontSize: tokens.meta }}
            >
              {contactItems.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < contactItems.length - 1 && (
                    <span className="text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          {personalMeta.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[#64748B]"
              style={{ fontSize: tokens.meta }}
            >
              {personalMeta.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < personalMeta.length - 1 && (
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape={personal.photoShape}
            focus={personal.photoFocus}
            sizeClass="w-20 h-20"
          />
        )}
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
            twoColTimeline: true,
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 3: MODERN ACCENT HEADER
   ========================================================================= */
const ModernHeaderTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;
  const headerInk = getContrastTextColor(accent);
  const subInk = headerInk === '#FFFFFF' ? 'rgba(255,255,255,0.85)' : 'rgba(20,27,36,0.78)';

  const primaryColSections = settings.sectionOrder.filter((s) =>
    ['experience', 'education', 'projects'].includes(s)
  );
  const secondaryColSections = settings.sectionOrder.filter((s) =>
    ['languages', 'skills', 'certifications', 'awards', 'references'].includes(s)
  );

  const contactBar = [
    personal.email,
    personal.phone,
    [personal.address, personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      <header
        style={{
          backgroundColor: accent,
          color: headerInk,
          padding: `10mm ${tokens.pagePad} 8.5mm`,
        }}
      >
        {settings.showEuropassBadge && (
          <EuropassHeaderBadge
            accentColor={accent}
            inverted={headerInk === '#FFFFFF'}
            compact
          />
        )}
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0 flex-1">
            <h1
              className="font-display font-bold tracking-tight leading-tight"
              style={{ fontSize: tokens.name, color: headerInk }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <div
                className="font-medium mt-0.5"
                style={{ fontSize: tokens.role, color: subInk }}
              >
                {personal.jobTitle}
              </div>
            )}
            {(personal.nationality ||
              personal.dateOfBirth ||
              (personal.showGenderOnCV && personal.gender) ||
              personal.availability ||
              (personal.showDocumentNumberOnCV && personal.documentNumber) ||
              personal.drivingLicences.length > 0) && (
              <div
                className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1.5"
                style={{ fontSize: tokens.meta, color: subInk }}
              >
                {[
                  personal.nationality,
                  personal.dateOfBirth ? `DOB ${formatBirthDate(personal.dateOfBirth)}` : '',
                  personal.showGenderOnCV && personal.gender ? personal.gender : '',
                  personal.availability ? `Availability: ${personal.availability}` : '',
                  personal.showDocumentNumberOnCV && personal.documentNumber
                    ? `${personal.documentType || 'ID'} ${personal.documentNumber}`
                    : '',
                  personal.drivingLicences.length > 0
                    ? `Licence: ${personal.drivingLicences.join(', ')}`
                    : '',
                ]
                  .filter(Boolean)
                  .map((item, idx, arr) => (
                    <React.Fragment key={idx}>
                      <span>{item}</span>
                      {idx < arr.length - 1 && <span aria-hidden="true">·</span>}
                    </React.Fragment>
                  ))}
              </div>
            )}
          </div>

          {personal.photoDataUrl && (
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-22 h-22"
              borderColor={
                headerInk === '#FFFFFF' ? 'rgba(255,255,255,0.45)' : 'rgba(20,27,36,0.25)'
              }
            />
          )}
        </div>
      </header>

      {contactBar.length > 0 && (
        <div
          className="border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[#334155]"
          style={{ padding: `2.4mm ${tokens.pagePad}`, fontSize: tokens.meta }}
        >
          {contactBar.map((item, idx) => (
            <React.Fragment key={idx}>
              <span>{item}</span>
              {idx < contactBar.length - 1 && (
                <span className="text-[#CBD5E1]" aria-hidden="true">
                  ·
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      <div style={{ padding: `8mm ${tokens.pagePad} ${tokens.pagePad}` }}>
        {renderSectionBlock('summary', state, tokens, { headingStyle: 'bar' })}

        <div className="grid grid-cols-[1.52fr_1fr] gap-5 items-start">
          <div>
            {primaryColSections.map((key) =>
              renderSectionBlock(key, state, tokens, { headingStyle: 'bar' })
            )}
          </div>
          <div>
            {secondaryColSections.map((key) =>
              renderSectionBlock(key, state, tokens, {
                headingStyle: 'bar',
                compact: true,
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 4: ACADEMIC & TECHNICAL COMPACT
   ========================================================================= */
const AcademicTechnicalTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const academicPreferredOrder: SectionKey[] = [
    'summary',
    'education',
    'projects',
    'skills',
    'experience',
    'certifications',
    'awards',
    'languages',
    'references',
  ];

  const isDefaultOrder =
    settings.sectionOrder.join(',') ===
    'summary,experience,education,languages,skills,projects,certifications,awards,references';
  const orderedSections = isDefaultOrder ? academicPreferredOrder : settings.sectionOrder;

  const contactPairs: Array<{ label: string; value: string }> = [
    { label: 'Email', value: personal.email },
    { label: 'Phone', value: personal.phone },
    {
      label: 'Location',
      value: [personal.city, personal.country].filter(Boolean).join(', '),
    },
    { label: 'Nationality', value: personal.nationality },
    { label: 'Date of Birth', value: formatBirthDate(personal.dateOfBirth) },
    { label: 'Gender', value: personal.showGenderOnCV ? personal.gender : '' },
    { label: 'Availability', value: personal.availability },
    {
      label: `${personal.documentType || 'ID'} No.`,
      value: personal.showDocumentNumberOnCV ? personal.documentNumber : '',
    },
    {
      label: 'Driving Licence',
      value: personal.drivingLicences.join(', '),
    },
    { label: 'LinkedIn', value: personal.linkedin },
    { label: 'GitHub', value: personal.github },
    { label: 'Website', value: personal.website },
    { label: 'Portfolio', value: personal.behance },
    { label: 'X / Twitter', value: personal.twitter },
  ].filter((p) => Boolean(p.value));

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: Math.max(1.26, tokens.lineHeight - 0.05),
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && (
        <EuropassHeaderBadge accentColor={accent} compact />
      )}

      <header
        className="flex items-start justify-between gap-4 pb-2.5 border-b-2"
        style={{ borderColor: accent, marginBottom: tokens.sectionGap }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h1
              className="font-display font-bold text-[#141B24] tracking-tight"
              style={{ fontSize: tokens.name }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <span
                className="font-medium"
                style={{ fontSize: tokens.role, color: accent }}
              >
                — {personal.jobTitle}
              </span>
            )}
          </div>

          {contactPairs.length > 0 && (
            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-0.5 mt-1.5"
              style={{ fontSize: tokens.meta }}
            >
              {contactPairs.map((item) => (
                <div key={item.label} className="truncate">
                  <span className="font-semibold text-[#4A5568]">{item.label}: </span>
                  <span className="text-[#141B24]">{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape={personal.photoShape}
            focus={personal.photoFocus}
            sizeClass="w-18 h-18"
          />
        )}
      </header>

      <div>
        {orderedSections.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'academic',
            compact: true,
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 5: CORPORATE TWO-TONE TIMELINE (EXECUTIVE)
   ========================================================================= */
const CorporateTwoToneTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.address, personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const metaItems = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? `Gender: ${personal.gender}` : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'}: ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0
      ? `Driving Licence: ${personal.drivingLicences.join(', ')}`
      : '',
  ].filter(Boolean);

  const renderTimelineSection = (key: 'experience' | 'education') => {
    if (!settings.sectionVisibility[key] || !hasSectionContent(key, state)) return null;
    const isExp = key === 'experience';

    return (
      <section key={key} style={{ marginBottom: tokens.sectionGap }}>
        <h2
          className="cv-section-heading font-display font-bold uppercase tracking-wider pb-1 mb-2 border-b-2"
          style={{ fontSize: tokens.sectionHeading, color: accent, borderColor: `${accent}55` }}
        >
          {isExp ? 'Work Experience' : 'Education & Training'}
        </h2>
        <div className="relative pl-4 border-l-2 space-y-2.5" style={{ borderColor: `${accent}35` }}>
          {isExp
            ? state.experience
                .filter((e) => e.jobTitle.trim() || e.employer.trim() || e.highlights.trim())
                .map((item) => {
                  const dateRange = formatDateRange(item.startDate, item.endDate, item.isPresent);
                  const location = [item.city, item.country].filter(Boolean).join(', ');
                  const isForcedBreak = (settings.pageBreakBeforeIds ?? []).includes(item.id);
                  return (
                    <div
                      key={item.id}
                      data-cv-entry-kind="experience"
                      data-cv-entry-id={item.id}
                      data-cv-entry-label={item.jobTitle.trim() || item.employer.trim() || 'Work Experience'}
                      className={`cv-entry-avoid-break relative ${
                        isForcedBreak ? 'a4-page-break-before' : ''
                      }`}
                    >
                      <span
                        className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white"
                        style={{ backgroundColor: accent }}
                        aria-hidden="true"
                      />
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <div
                          className="font-display font-bold text-[#141B24]"
                          style={{ fontSize: tokens.itemTitle }}
                        >
                          {item.jobTitle || 'Role Title'}
                        </div>
                        {dateRange && (
                          <span
                            className="font-mono-tabular font-medium px-1.5 py-0.5 rounded bg-[#F4F6F8] text-[#334155] shrink-0"
                            style={{ fontSize: tokens.meta }}
                          >
                            {dateRange}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-0.5" style={{ fontSize: tokens.meta }}>
                        {item.employer && (
                          <span className="font-semibold" style={{ color: accent }}>
                            {item.employer}
                          </span>
                        )}
                        {item.employer && location && <span className="text-[#94A3B8]">·</span>}
                        {location && <span className="text-[#4A5568]">{location}</span>}
                      </div>
                      {item.highlights.trim() &&
                        renderFormattedBlock(item.highlights, { treatAllLinesAsBullets: true })}
                    </div>
                  );
                })
            : state.education
                .filter((e) => e.degree.trim() || e.institution.trim() || e.highlights.trim())
                .map((item) => {
                  const dateRange = formatDateRange(item.startDate, item.endDate, item.isOngoing);
                  const isForcedBreak = (settings.pageBreakBeforeIds ?? []).includes(item.id);
                  return (
                    <div
                      key={item.id}
                      data-cv-entry-kind="education"
                      data-cv-entry-id={item.id}
                      data-cv-entry-label={item.degree.trim() || item.institution.trim() || 'Education'}
                      className={`cv-entry-avoid-break relative ${
                        isForcedBreak ? 'a4-page-break-before' : ''
                      }`}
                    >
                      <span
                        className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white"
                        style={{ backgroundColor: accent }}
                        aria-hidden="true"
                      />
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <div
                          className="font-display font-bold text-[#141B24]"
                          style={{ fontSize: tokens.itemTitle }}
                        >
                          {item.degree || 'Qualification'}
                        </div>
                        {dateRange && (
                          <span
                            className="font-mono-tabular font-medium px-1.5 py-0.5 rounded bg-[#F4F6F8] text-[#334155] shrink-0"
                            style={{ fontSize: tokens.meta }}
                          >
                            {dateRange}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-0.5" style={{ fontSize: tokens.meta }}>
                        {item.institution && (
                          <span className="font-semibold" style={{ color: accent }}>
                            {item.institution}
                          </span>
                        )}
                        {item.location && (
                          <>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#4A5568]">{item.location}</span>
                          </>
                        )}
                        {item.eqfLevel && (
                          <>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="font-mono-tabular text-[#4A5568]">{item.eqfLevel}</span>
                          </>
                        )}
                        {item.grade && (
                          <>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#4A5568]">Grade: {item.grade}</span>
                          </>
                        )}
                      </div>
                      {item.highlights.trim() &&
                        renderFormattedBlock(item.highlights, { treatAllLinesAsBullets: true })}
                    </div>
                  );
                })}
        </div>
      </section>
    );
  };

  return (
    <div
      className="a4-sheet"
      style={{
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      <header
        style={{
          backgroundColor: `${accent}12`,
          borderBottom: `3px solid ${accent}`,
          padding: `9.5mm ${tokens.pagePad} 8mm`,
        }}
      >
        {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0 flex-1">
            <h1
              className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
              style={{ fontSize: tokens.name }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <div className="font-semibold mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
                {personal.jobTitle}
              </div>
            )}
            {contactItems.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[#334155]"
                style={{ fontSize: tokens.meta }}
              >
                {contactItems.map((item, idx) => (
                  <React.Fragment key={idx}>
                    <span>{item}</span>
                    {idx < contactItems.length - 1 && <span className="text-[#94A3B8]">·</span>}
                  </React.Fragment>
                ))}
              </div>
            )}
            {metaItems.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[#4A5568]"
                style={{ fontSize: tokens.meta }}
              >
                {metaItems.map((item, idx) => (
                  <React.Fragment key={idx}>
                    <span>{item}</span>
                    {idx < metaItems.length - 1 && <span className="text-[#CBD5E1]">·</span>}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
          {personal.photoDataUrl && (
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-22 h-22"
              borderColor={accent}
            />
          )}
        </div>
      </header>

      <div style={{ padding: `7.5mm ${tokens.pagePad} ${tokens.pagePad}` }}>
        {settings.sectionOrder.map((sectionKey) => {
          if (sectionKey === 'experience' || sectionKey === 'education') {
            return renderTimelineSection(sectionKey);
          }
          return renderSectionBlock(sectionKey, state, tokens, { headingStyle: 'bar' });
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 6: IT & ENGINEERING SKILL-MATRIX
   ========================================================================= */
const ITSkillMatrixTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const techPreferredOrder: SectionKey[] = [
    'summary',
    'skills',
    'projects',
    'experience',
    'education',
    'certifications',
    'languages',
    'awards',
    'references',
  ];

  const isDefaultOrder =
    settings.sectionOrder.join(',') ===
    'summary,experience,education,languages,skills,projects,certifications,awards,references';
  const orderedSections = isDefaultOrder ? techPreferredOrder : settings.sectionOrder;

  const rawSkillColumns: Array<{ key: SkillItem['category']; title: string; items: SkillItem[] }> = [
    {
      key: 'technical',
      title: 'Technical Stack',
      items: state.skills.filter((s) => s.category === 'technical' && s.name.trim()),
    },
    {
      key: 'digital',
      title: 'Digital (DigComp)',
      items: state.skills.filter((s) => s.category === 'digital' && s.name.trim()),
    },
    {
      key: 'soft',
      title: 'Engineering & Delivery',
      items: state.skills.filter((s) => s.category === 'soft' && s.name.trim()),
    },
  ];
  const skillColumns = rawSkillColumns.filter((col) => col.items.length > 0);

  const contactLinks = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.github,
    personal.website,
    personal.linkedin,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const metaLine = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? personal.gender : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'}: ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0 ? `Licence: ${personal.drivingLicences.join(', ')}` : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: Math.max(1.28, tokens.lineHeight - 0.04),
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}

      <header
        className="flex items-start justify-between gap-4 pb-3 border-b border-[#CBD5E1]"
        style={{ marginBottom: tokens.sectionGap }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h1
              className="font-display font-bold text-[#141B24] tracking-tight"
              style={{ fontSize: tokens.name }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <span
                className="font-mono-tabular font-semibold px-2 py-0.5 rounded"
                style={{
                  fontSize: tokens.meta,
                  backgroundColor: `${accent}16`,
                  color: accent,
                }}
              >
                {personal.jobTitle}
              </span>
            )}
          </div>
          {contactLinks.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1.5 font-mono-tabular text-[#334155]"
              style={{ fontSize: tokens.meta }}
            >
              {contactLinks.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < contactLinks.length - 1 && <span className="text-[#CBD5E1]">|</span>}
                </React.Fragment>
              ))}
            </div>
          )}
          {metaLine.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[#64748B]"
              style={{ fontSize: tokens.meta }}
            >
              {metaLine.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < metaLine.length - 1 && <span className="text-[#CBD5E1]">·</span>}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape={personal.photoShape}
            focus={personal.photoFocus}
            sizeClass="w-18 h-18"
            borderColor={`${accent}50`}
          />
        )}
      </header>

      <div>
        {orderedSections.map((sectionKey) => {
          if (
            sectionKey === 'skills' &&
            settings.sectionVisibility.skills &&
            skillColumns.length > 0
          ) {
            return (
              <section key="skills" style={{ marginBottom: tokens.sectionGap }}>
                <h2
                  className="cv-section-heading font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-[#CBD5E1]"
                  style={{ fontSize: tokens.sectionHeading, color: accent }}
                >
                  Technical &amp; Digital Skill Matrix
                </h2>
                <div
                  className="grid gap-2.5"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(3, skillColumns.length)}, minmax(0, 1fr))`,
                  }}
                >
                  {skillColumns.map((col) => (
                    <div
                      key={col.key}
                      className="cv-entry-avoid-break rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2"
                    >
                      <div
                        className="font-display font-bold text-[#141B24] mb-1 pb-0.5 border-b border-[#E2E8F0]"
                        style={{ fontSize: tokens.meta }}
                      >
                        {col.title}
                      </div>
                      <div className="space-y-1" style={{ fontSize: tokens.meta }}>
                        {col.items.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-1.5">
                            <span className="text-[#1E293B] truncate">{item.name}</span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              {[1, 2, 3, 4, 5].map((step) => (
                                <span
                                  key={step}
                                  className="inline-block w-2 h-1.5 rounded-xs"
                                  style={{
                                    backgroundColor: step <= item.level ? accent : '#DCE2E8',
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          return renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
            compact: true,
          });
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 7: ACADEMIC & RESEARCH CV (ERASMUS / GRANT)
   ========================================================================= */
const AcademicResearchTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const researchPreferredOrder: SectionKey[] = [
    'summary',
    'education',
    'projects',
    'awards',
    'experience',
    'languages',
    'certifications',
    'skills',
    'references',
  ];

  const isDefaultOrder =
    settings.sectionOrder.join(',') ===
    'summary,experience,education,languages,skills,projects,certifications,awards,references';
  const orderedSections = isDefaultOrder ? researchPreferredOrder : settings.sectionOrder;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.website,
    personal.github,
    personal.linkedin,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const metaItems = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `Date of Birth: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? `Gender: ${personal.gender}` : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'}: ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0
      ? `Driving Licence: ${personal.drivingLicences.join(', ')}`
      : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && (
        <div className="flex justify-center">
          <EuropassHeaderBadge accentColor={accent} compact />
        </div>
      )}

      <header
        className="text-center pb-3 border-b-2"
        style={{ borderColor: accent, marginBottom: tokens.sectionGap }}
      >
        {personal.photoDataUrl && (
          <div className="flex justify-center mb-2">
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-20 h-20"
              borderColor={`${accent}45`}
            />
          </div>
        )}
        <h1
          className="font-display font-bold tracking-tight text-[#141B24]"
          style={{ fontSize: tokens.name }}
        >
          {personal.fullName || 'Your Full Name'}
        </h1>
        {personal.jobTitle && (
          <div className="font-medium mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
            {personal.jobTitle}
          </div>
        )}
        {contactItems.length > 0 && (
          <div
            className="flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 mt-1.5 text-[#334155]"
            style={{ fontSize: tokens.meta }}
          >
            {contactItems.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>{item}</span>
                {idx < contactItems.length - 1 && <span className="text-[#94A3B8]">·</span>}
              </React.Fragment>
            ))}
          </div>
        )}
        {metaItems.length > 0 && (
          <div
            className="flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 mt-0.5 text-[#64748B]"
            style={{ fontSize: tokens.meta }}
          >
            {metaItems.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>{item}</span>
                {idx < metaItems.length - 1 && <span className="text-[#CBD5E1]">·</span>}
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      <div>
        {orderedSections.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'academic',
            twoColTimeline: true,
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 8: SKILLED TRADES, HOSPITALITY & MOBILITY
   ========================================================================= */
const SkilledHospitalityTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const hospitalityPreferredOrder: SectionKey[] = [
    'summary',
    'experience',
    'certifications',
    'skills',
    'languages',
    'education',
    'projects',
    'awards',
    'references',
  ];

  const isDefaultOrder =
    settings.sectionOrder.join(',') ===
    'summary,experience,education,languages,skills,projects,certifications,awards,references';
  const orderedSections = isDefaultOrder ? hospitalityPreferredOrder : settings.sectionOrder;

  const langHighlight = [
    state.languages.motherTongues.trim() ? `${state.languages.motherTongues} (Native)` : '',
    ...state.languages.foreignLanguages
      .filter((l) => l.name.trim())
      .map((l) => `${l.name} (${l.spokenInteraction})`),
  ]
    .filter(Boolean)
    .join(', ');

  const contactItems = [
    personal.phone,
    personal.email,
    [personal.address, personal.city, personal.country].filter(Boolean).join(', '),
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}

      <header
        className="flex items-center justify-between gap-4 pb-3 border-b border-[#DCE2E8]"
        style={{ marginBottom: '10px' }}
      >
        <div className="min-w-0 flex-1">
          <h1
            className="font-display font-bold text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div className="font-semibold mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
              {personal.jobTitle}
            </div>
          )}
          {contactItems.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1.5 text-[#334155]"
              style={{ fontSize: tokens.meta }}
            >
              {contactItems.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span className="font-medium">{item}</span>
                  {idx < contactItems.length - 1 && <span className="text-[#CBD5E1]">|</span>}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape={personal.photoShape}
            focus={personal.photoFocus}
            sizeClass="w-22 h-22"
            borderColor={accent}
          />
        )}
      </header>

      {/* High-visibility Mobility, Driving Licence & Readiness Highlight Strip */}
      <div
        className="grid grid-cols-3 gap-2 rounded-md border p-2.5"
        style={{
          marginBottom: tokens.sectionGap,
          backgroundColor: `${accent}10`,
          borderColor: `${accent}35`,
          fontSize: tokens.meta,
        }}
      >
        <div>
          <div className="text-[7.5pt] font-bold uppercase tracking-wider text-[#64748B]">
            Driving Licence
          </div>
          <div className="font-mono-tabular font-bold text-[#141B24] mt-0.5">
            {personal.drivingLicences.length > 0
              ? personal.drivingLicences.join(', ')
              : 'Not specified'}
          </div>
        </div>
        <div>
          <div className="text-[7.5pt] font-bold uppercase tracking-wider text-[#64748B]">
            Languages
          </div>
          <div className="font-semibold text-[#141B24] mt-0.5 truncate" title={langHighlight}>
            {langHighlight || 'Not specified'}
          </div>
        </div>
        <div>
          <div className="text-[7.5pt] font-bold uppercase tracking-wider text-[#64748B]">
            Availability &amp; Nationality
          </div>
          <div className="font-semibold text-[#141B24] mt-0.5">
            {[
              personal.availability || 'Available on notice',
              personal.nationality,
              personal.showDocumentNumberOnCV && personal.documentNumber
                ? `${personal.documentType || 'ID'} ${personal.documentNumber}`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
      </div>

      <div>
        {orderedSections.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'bar',
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 9: CLASSIC CLEAR (FLOWCV SIGNATURE SINGLE-COLUMN CLASSIC)
   ========================================================================= */
const ClassicClearTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.address, personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const personalMeta = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? `Gender: ${personal.gender}` : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'}: ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0
      ? `Driving Licence: ${personal.drivingLicences.join(', ')}`
      : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && (
        <EuropassHeaderBadge accentColor={accent} compact={tokens.lineHeight < 1.36} />
      )}

      <header
        className="pb-3.5 border-b-2 border-[#141B24]"
        style={{ marginBottom: tokens.sectionGap }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1
              className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
              style={{ fontSize: tokens.name }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <div
                className="font-medium mt-0.5 text-[#334155]"
                style={{ fontSize: tokens.role }}
              >
                {personal.jobTitle}
              </div>
            )}
          </div>
          {personal.photoDataUrl && (
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-18 h-18"
            />
          )}
        </div>

        {contactItems.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-2 text-[#334155]"
            style={{ fontSize: tokens.meta }}
          >
            {contactItems.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>{item}</span>
                {idx < contactItems.length - 1 && (
                  <span className="text-[#94A3B8]" aria-hidden="true">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {personalMeta.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[#64748B]"
            style={{ fontSize: tokens.meta }}
          >
            {personalMeta.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>{item}</span>
                {idx < personalMeta.length - 1 && (
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 10: ATLANTIC BLUE (FLOWCV ICONIC MEDIUM-DEEP LEFT SIDEBAR)
   ========================================================================= */
const AtlanticBlueTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;
  const accentIsDark = getContrastTextColor(accent) === '#FFFFFF';
  const sidebarBg = accentIsDark ? accent : '#1E3A5F';
  const sidebarHighlight = accentIsDark ? '#25B9C5' : accent;

  const fullLocation = [personal.address, personal.city, personal.country]
    .filter(Boolean)
    .join(', ');

  const mainSections = settings.sectionOrder.filter(
    (s) => s !== 'skills' && s !== 'languages'
  );
  const sidebarSections = settings.sectionOrder.filter(
    (s): s is 'languages' | 'skills' => s === 'languages' || s === 'skills'
  );

  return (
    <div
      className="a4-sheet grid grid-cols-[68mm_1fr]"
      style={{
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {/* Medium-Deep Slate Blue Sidebar */}
      <aside
        className="flex flex-col gap-4 text-white"
        style={{ backgroundColor: sidebarBg, padding: tokens.pagePad }}
      >
        {personal.photoDataUrl && (
          <div className="flex justify-center">
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-28 h-28"
              borderColor="rgba(255,255,255,0.45)"
            />
          </div>
        )}

        {(personal.email ||
          personal.phone ||
          fullLocation ||
          personal.linkedin ||
          personal.github ||
          personal.website ||
          personal.behance ||
          personal.twitter) && (
          <div>
            <h3
              className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-white/20"
              style={{ fontSize: tokens.meta, color: sidebarHighlight }}
            >
              Contact
            </h3>
            <dl className="space-y-1.5 break-words" style={{ fontSize: tokens.meta }}>
              {personal.email && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Email</dt>
                  <dd className="text-white/95">{personal.email}</dd>
                </div>
              )}
              {personal.phone && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Phone</dt>
                  <dd className="font-mono-tabular text-white/95">{personal.phone}</dd>
                </div>
              )}
              {fullLocation && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Location</dt>
                  <dd className="text-white/95">{fullLocation}</dd>
                </div>
              )}
              {personal.linkedin && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">LinkedIn</dt>
                  <dd className="text-white/95">{personal.linkedin}</dd>
                </div>
              )}
              {personal.github && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">GitHub</dt>
                  <dd className="text-white/95">{personal.github}</dd>
                </div>
              )}
              {personal.website && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Portfolio</dt>
                  <dd className="text-white/95">{personal.website}</dd>
                </div>
              )}
              {personal.behance && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Design</dt>
                  <dd className="text-white/95">{personal.behance}</dd>
                </div>
              )}
              {personal.twitter && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">X / Twitter</dt>
                  <dd className="text-white/95">{personal.twitter}</dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {(personal.dateOfBirth ||
          personal.nationality ||
          (personal.showGenderOnCV && personal.gender) ||
          personal.availability ||
          (personal.showDocumentNumberOnCV && personal.documentNumber) ||
          personal.drivingLicences.length > 0) && (
          <div>
            <h3
              className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-white/20"
              style={{ fontSize: tokens.meta, color: sidebarHighlight }}
            >
              Personal Info
            </h3>
            <dl className="space-y-1.5" style={{ fontSize: tokens.meta }}>
              {personal.nationality && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Nationality</dt>
                  <dd className="text-white/95">{personal.nationality}</dd>
                </div>
              )}
              {personal.dateOfBirth && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Date of Birth</dt>
                  <dd className="font-mono-tabular text-white/95">
                    {formatBirthDate(personal.dateOfBirth)}
                  </dd>
                </div>
              )}
              {personal.showGenderOnCV && personal.gender && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Gender</dt>
                  <dd className="text-white/95">{personal.gender}</dd>
                </div>
              )}
              {personal.availability && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Availability</dt>
                  <dd className="text-white/95">{personal.availability}</dd>
                </div>
              )}
              {personal.showDocumentNumberOnCV && personal.documentNumber && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">
                    {personal.documentType || 'ID'} Number
                  </dt>
                  <dd className="font-mono-tabular text-white/95">{personal.documentNumber}</dd>
                </div>
              )}
              {personal.drivingLicences.length > 0 && (
                <div>
                  <dt className="text-white/60 text-[7.5pt] uppercase tracking-wide">Driving Licence</dt>
                  <dd className="font-mono-tabular font-semibold text-white">
                    {personal.drivingLicences.join(', ')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {sidebarSections.map((sec) => {
          if (
            sec === 'languages' &&
            settings.sectionVisibility.languages &&
            hasSectionContent('languages', state)
          ) {
            return (
              <div key="atlantic-languages">
                <h3
                  className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-white/20"
                  style={{ fontSize: tokens.meta, color: sidebarHighlight }}
                >
                  Languages (CEFR)
                </h3>
                <div className="space-y-1.5" style={{ fontSize: tokens.meta }}>
                  {state.languages.motherTongues.trim() && (
                    <div>
                      <div className="text-white/65 text-[7.5pt]">Mother Tongue</div>
                      <div className="font-semibold text-white">
                        {state.languages.motherTongues}
                      </div>
                    </div>
                  )}
                  {state.languages.foreignLanguages
                    .filter((l) => l.name.trim())
                    .map((lang) => (
                      <div key={lang.id} className="cv-entry-avoid-break">
                        <div className="font-semibold text-white">{lang.name}</div>
                        <div className="grid grid-cols-5 gap-0.5 mt-0.5 text-center font-mono-tabular">
                          {[
                            { k: 'L', v: lang.listening },
                            { k: 'R', v: lang.reading },
                            { k: 'SI', v: lang.spokenInteraction },
                            { k: 'SP', v: lang.spokenProduction },
                            { k: 'W', v: lang.writing },
                          ].map((cell) => (
                            <div
                              key={cell.k}
                              className="border border-white/20 bg-white/10 py-0.5 rounded-xs"
                            >
                              <div className="text-[6.5pt] text-white/65 leading-none">
                                {cell.k}
                              </div>
                              <div className="font-semibold text-white leading-tight mt-0.5">
                                {cell.v}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            );
          }

          if (
            sec === 'skills' &&
            settings.sectionVisibility.skills &&
            hasSectionContent('skills', state)
          ) {
            const validSkills = state.skills.filter((s) => s.name.trim());
            return (
              <div key="atlantic-skills">
                <h3
                  className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-white/20"
                  style={{ fontSize: tokens.meta, color: sidebarHighlight }}
                >
                  Digital &amp; Core Skills
                </h3>
                <div className="space-y-1.5" style={{ fontSize: tokens.meta }}>
                  {validSkills.map((item) => (
                    <div key={item.id} className="cv-entry-avoid-break">
                      <div className="flex items-center justify-between gap-2 text-white/95">
                        <span className="truncate">{item.name}</span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((step) => (
                            <span
                              key={step}
                              className="inline-block w-2 h-1.5 rounded-xs"
                              style={{
                                backgroundColor:
                                  step <= item.level
                                    ? sidebarHighlight
                                    : 'rgba(255,255,255,0.22)',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          return null;
        })}
      </aside>

      {/* Main White Content Column */}
      <main style={{ padding: tokens.pagePad }}>
        {settings.showEuropassBadge && (
          <EuropassHeaderBadge accentColor={sidebarBg} compact={tokens.lineHeight < 1.36} />
        )}

        <header
          className="pb-3 border-b-2"
          style={{ marginBottom: tokens.sectionGap, borderColor: sidebarBg }}
        >
          <h1
            className="font-display font-bold tracking-tight leading-tight"
            style={{ fontSize: tokens.name, color: sidebarBg }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <p
              className="font-semibold mt-0.5 text-[#334155]"
              style={{ fontSize: tokens.role }}
            >
              {personal.jobTitle}
            </p>
          )}
        </header>

        {mainSections.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'bar',
          })
        )}
      </main>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 11: MERCURY FLOW (FLOWCV MODERN PHOTO HEADER + 2-COL STRUCTURE)
   ========================================================================= */
const MercuryFlowTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const primaryColSections = settings.sectionOrder.filter((s) =>
    ['experience', 'education', 'projects'].includes(s)
  );
  const secondaryColSections = settings.sectionOrder.filter((s) =>
    ['languages', 'skills', 'certifications', 'awards', 'references'].includes(s)
  );

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const personalMeta = [
    personal.nationality,
    personal.dateOfBirth ? `DOB ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? personal.gender : '',
    personal.availability,
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'} ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0 ? `Licence: ${personal.drivingLicences.join(', ')}` : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}

      <header
        className="flex items-center justify-between gap-5 pb-3.5 border-b"
        style={{ borderColor: `${accent}45`, marginBottom: tokens.sectionGap }}
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          {personal.photoDataUrl && (
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape="circle"
              focus={personal.photoFocus}
              sizeClass="w-22 h-22"
              borderColor={accent}
            />
          )}
          <div className="min-w-0">
            <h1
              className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
              style={{ fontSize: tokens.name }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <div
                className="font-semibold mt-0.5"
                style={{ fontSize: tokens.role, color: accent }}
              >
                {personal.jobTitle}
              </div>
            )}
            {personalMeta.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[#64748B]"
                style={{ fontSize: tokens.meta }}
              >
                {personalMeta.map((item, idx) => (
                  <React.Fragment key={idx}>
                    <span>{item}</span>
                    {idx < personalMeta.length - 1 && <span aria-hidden="true">·</span>}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>

        {contactItems.length > 0 && (
          <div
            className="text-right space-y-0.5 text-[#334155] shrink-0 max-w-[38%]"
            style={{ fontSize: tokens.meta }}
          >
            {contactItems.slice(0, 5).map((item, idx) => (
              <div key={idx} className="truncate">
                {item}
              </div>
            ))}
          </div>
        )}
      </header>

      {renderSectionBlock('summary', state, tokens, { headingStyle: 'underline' })}

      <div className="grid grid-cols-[1.5fr_1fr] gap-5 items-start">
        <div>
          {primaryColSections.map((key) =>
            renderSectionBlock(key, state, tokens, { headingStyle: 'underline' })
          )}
        </div>
        <div className="pl-4 border-l border-[#E2E8F0]">
          {secondaryColSections.map((key) =>
            renderSectionBlock(key, state, tokens, {
              headingStyle: 'underline',
              compact: true,
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 12: TRUE BLUE (FLOWCV STRUCTURED EXECUTIVE ATS-FRIENDLY)
   ========================================================================= */
const TrueBlueTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.address, personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
    personal.behance,
    personal.twitter,
  ].filter(Boolean);

  const personalMeta = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.showGenderOnCV && personal.gender ? `Gender: ${personal.gender}` : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.showDocumentNumberOnCV && personal.documentNumber
      ? `${personal.documentType || 'ID'}: ${personal.documentNumber}`
      : '',
    personal.drivingLicences.length > 0
      ? `Driving Licence: ${personal.drivingLicences.join(', ')}`
      : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
        borderTop: `6px solid ${accent}`,
        padding: `11mm ${tokens.pagePad} ${tokens.pagePad}`,
      }}
    >
      {settings.showEuropassBadge && (
        <EuropassHeaderBadge accentColor={accent} compact={tokens.lineHeight < 1.36} />
      )}

      <header
        className="flex items-start justify-between gap-4 pb-3 border-b"
        style={{ borderColor: `${accent}35`, marginBottom: tokens.sectionGap }}
      >
        <div className="min-w-0 flex-1">
          <h1
            className="font-display font-bold tracking-tight leading-tight"
            style={{ fontSize: tokens.name, color: accent }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div
              className="font-semibold mt-0.5 text-[#141B24]"
              style={{ fontSize: tokens.role }}
            >
              {personal.jobTitle}
            </div>
          )}
          {contactItems.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-2 text-[#334155]"
              style={{ fontSize: tokens.meta }}
            >
              {contactItems.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < contactItems.length - 1 && (
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      |
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          {personalMeta.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[#64748B]"
              style={{ fontSize: tokens.meta }}
            >
              {personalMeta.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < personalMeta.length - 1 && (
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape={personal.photoShape}
            focus={personal.photoFocus}
            sizeClass="w-20 h-20"
            borderColor={`${accent}55`}
          />
        )}
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'academic',
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 13: SWISS GRID (FLOWCV ARCHITECTURAL MODERNIST RAIL)
   ========================================================================= */
const SwissGridTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
  ].filter(Boolean);

  const metaItems = [
    personal.nationality ? `Nationality: ${personal.nationality}` : '',
    personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
    personal.availability ? `Availability: ${personal.availability}` : '',
    personal.drivingLicences.length > 0 ? `Licence: ${personal.drivingLicences.join(', ')}` : '',
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}

      <header
        className="grid grid-cols-[125px_1fr] gap-4 pb-3.5 border-b-2"
        style={{ borderColor: '#141B24', marginBottom: tokens.sectionGap }}
      >
        <div className="space-y-1 text-[#4A5568]" style={{ fontSize: tokens.meta }}>
          <div className="font-mono-tabular font-bold uppercase tracking-widest" style={{ color: accent }}>
            CURRICULUM VITAE
          </div>
          {personal.photoDataUrl && (
            <div className="pt-1.5">
              <ProfilePhoto
                src={personal.photoDataUrl}
                name={personal.fullName}
                shape="square"
                focus={personal.photoFocus}
                sizeClass="w-18 h-18"
                borderColor="#CBD5E1"
              />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-none"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div className="font-semibold mt-1" style={{ fontSize: tokens.role, color: accent }}>
              {personal.jobTitle}
            </div>
          )}
          {contactItems.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-2 text-[#334155]"
              style={{ fontSize: tokens.meta }}
            >
              {contactItems.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < contactItems.length - 1 && <span className="text-[#CBD5E1]">/</span>}
                </React.Fragment>
              ))}
            </div>
          )}
          {metaItems.length > 0 && (
            <div className="flex flex-wrap gap-x-2.5 mt-0.5 text-[#64748B]" style={{ fontSize: tokens.meta }}>
              {metaItems.join(' · ')}
            </div>
          )}
        </div>
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
            twoColTimeline: true,
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 14: NORDIC MINIMAL (FLOWCV SCANDINAVIAN CLEAN SINGLE-COLUMN)
   ========================================================================= */
const NordicMinimalTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}

      <header style={{ marginBottom: tokens.sectionGap }}>
        <div className="flex items-end justify-between gap-4 pb-2.5">
          <div>
            <h1
              className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
              style={{ fontSize: tokens.name }}
            >
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <div className="font-medium mt-0.5 text-[#4A5568]" style={{ fontSize: tokens.role }}>
                {personal.jobTitle}
              </div>
            )}
          </div>
          {personal.nationality && (
            <div className="text-right text-[#64748B] font-mono-tabular" style={{ fontSize: tokens.meta }}>
              <div>{personal.nationality}</div>
              {personal.dateOfBirth && <div>DOB {formatBirthDate(personal.dateOfBirth)}</div>}
            </div>
          )}
        </div>

        <div
          className="rounded-md bg-[#F4F6F8] border border-[#E2E8F0] px-3 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#334155]"
          style={{ fontSize: tokens.meta }}
        >
          {contactItems.map((item, idx) => (
            <React.Fragment key={idx}>
              <span>{item}</span>
              {idx < contactItems.length - 1 && <span className="text-[#CBD5E1]">·</span>}
            </React.Fragment>
          ))}
          {personal.drivingLicences.length > 0 && (
            <span style={{ color: accent }} className="font-semibold">
              · Licence {personal.drivingLicences.join(', ')}
            </span>
          )}
        </div>
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 15: EXECUTIVE SLATE (FLOWCV DOMINANT LEFT + RIGHT RAIL)
   ========================================================================= */
const ExecutiveSlateTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const railKeys: SectionKey[] = ['skills', 'languages', 'certifications', 'awards'];
  const mainSections = settings.sectionOrder.filter((k) => !railKeys.includes(k));
  const railSections = settings.sectionOrder.filter((k) => railKeys.includes(k));

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet grid grid-cols-[1fr_32%]"
      style={{ fontSize: tokens.base, lineHeight: tokens.lineHeight, fontFamily }}
    >
      {/* Dominant Left Main Column */}
      <main style={{ padding: tokens.pagePad }}>
        {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}
        <header
          className="pb-3 border-b-2"
          style={{ borderColor: accent, marginBottom: tokens.sectionGap }}
        >
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div className="font-semibold mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
              {personal.jobTitle}
            </div>
          )}
        </header>

        {mainSections.map((key) =>
          renderSectionBlock(key, state, tokens, { headingStyle: 'bar' })
        )}
      </main>

      {/* Subtle Tinted Right Executive Rail */}
      <aside
        className="border-l border-[#E2E8F0] space-y-4"
        style={{ backgroundColor: `${accent}0D`, padding: tokens.pagePad }}
      >
        {personal.photoDataUrl && (
          <div className="flex justify-center">
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape={personal.photoShape}
              focus={personal.photoFocus}
              sizeClass="w-24 h-24"
              borderColor={`${accent}55`}
            />
          </div>
        )}

        <div>
          <h3
            className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
            style={{ fontSize: tokens.sectionHeading, color: accent, borderColor: `${accent}40` }}
          >
            Contact
          </h3>
          <div className="space-y-1 text-[#334155] break-words" style={{ fontSize: tokens.meta }}>
            {contactItems.map((item, idx) => (
              <div key={idx}>{item}</div>
            ))}
            {personal.nationality && (
              <div className="pt-1 text-[#4A5568]">
                <strong className="text-[#141B24]">Nationality:</strong> {personal.nationality}
              </div>
            )}
            {personal.dateOfBirth && (
              <div className="text-[#4A5568]">
                <strong className="text-[#141B24]">DOB:</strong> {formatBirthDate(personal.dateOfBirth)}
              </div>
            )}
            {personal.drivingLicences.length > 0 && (
              <div className="text-[#4A5568]">
                <strong className="text-[#141B24]">Licence:</strong> {personal.drivingLicences.join(', ')}
              </div>
            )}
          </div>
        </div>

        {railSections.map((key) =>
          renderSectionBlock(key, state, tokens, { headingStyle: 'underline', compact: true })
        )}
      </aside>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 16: CREATIVE HORIZON (FLOWCV EDITORIAL SPLIT PHOTO HEADER)
   ========================================================================= */
const CreativeHorizonTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const secondaryKeys: SectionKey[] = ['skills', 'languages', 'certifications', 'awards', 'references'];
  const leftSections = settings.sectionOrder.filter(
    (k) => k !== 'summary' && !secondaryKeys.includes(k)
  );
  const rightSections = settings.sectionOrder.filter((k) => secondaryKeys.includes(k));

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.behance,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{ fontSize: tokens.base, lineHeight: tokens.lineHeight, fontFamily }}
    >
      <header
        className="border-b flex items-center justify-between gap-5"
        style={{
          backgroundColor: `${accent}14`,
          borderColor: `${accent}35`,
          padding: `${tokens.pagePad}`,
        }}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div className="font-semibold" style={{ fontSize: tokens.role, color: accent }}>
              {personal.jobTitle}
            </div>
          )}
          <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[#334155]" style={{ fontSize: tokens.meta }}>
            {contactItems.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>{item}</span>
                {idx < contactItems.length - 1 && <span className="text-[#94A3B8]">·</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape="rounded"
            focus={personal.photoFocus}
            sizeClass="w-24 h-24"
            borderColor={accent}
          />
        )}
      </header>

      <div style={{ padding: tokens.pagePad }}>
        {renderSectionBlock('summary', state, tokens, { headingStyle: 'bar' })}
        <div className="grid grid-cols-[1.55fr_1fr] gap-5 items-start">
          <div>
            {leftSections.map((key) =>
              renderSectionBlock(key, state, tokens, { headingStyle: 'bar' })
            )}
          </div>
          <div className="space-y-1">
            {rightSections.map((key) =>
              renderSectionBlock(key, state, tokens, { headingStyle: 'underline', compact: true })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 17: MONO COMPACT (FLOWCV SINGLE-PAGE HIGH-DENSITY POWER)
   ========================================================================= */
const MonoCompactTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;
  const compactTokens: ScaleTokens = {
    ...tokens,
    base: '9pt',
    lineHeight: Math.min(tokens.lineHeight, 1.34),
    sectionGap: '9px',
    itemGap: '6px',
    pagePad: '11mm',
  };

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.github,
    personal.linkedin,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: compactTokens.pagePad,
        fontSize: compactTokens.base,
        lineHeight: compactTokens.lineHeight,
        fontFamily,
      }}
    >
      <header
        className="flex items-baseline justify-between gap-4 pb-2 border-b-2"
        style={{ borderColor: '#141B24', marginBottom: compactTokens.sectionGap }}
      >
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h1 className="font-display font-bold text-[#141B24]" style={{ fontSize: '18pt' }}>
              {personal.fullName || 'Your Full Name'}
            </h1>
            {personal.jobTitle && (
              <span className="font-mono-tabular font-semibold" style={{ fontSize: '9.5pt', color: accent }}>
                // {personal.jobTitle}
              </span>
            )}
          </div>
          <div className="font-mono-tabular text-[#4A5568] mt-1 flex flex-wrap gap-x-2" style={{ fontSize: '7.8pt' }}>
            {contactItems.join(' | ')}
          </div>
        </div>
        {settings.showEuropassBadge && (
          <div className="shrink-0 font-mono-tabular text-[8pt] font-bold uppercase tracking-wider px-2 py-0.5 rounded border" style={{ color: accent, borderColor: `${accent}50` }}>
            EUROPASS
          </div>
        )}
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, compactTokens, {
            headingStyle: 'academic',
            compact: true,
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 18: METRO RIGHT BAR (SOLID MEDIUM-DEEP RIGHT PROFILE COLUMN)
   ========================================================================= */
const MetroRightBarTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;
  const sideText = getContrastTextColor(accent);
  const sideMuted = sideText === '#FFFFFF' ? 'rgba(255,255,255,0.82)' : '#334155';
  const sideDivider = sideText === '#FFFFFF' ? 'rgba(255,255,255,0.22)' : 'rgba(20,27,36,0.16)';

  const mainSections = settings.sectionOrder.filter(
    (k) => k !== 'skills' && k !== 'languages'
  );

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet grid grid-cols-[1fr_31%]"
      style={{ fontSize: tokens.base, lineHeight: tokens.lineHeight, fontFamily }}
    >
      {/* Crisp White Left Body */}
      <main style={{ padding: tokens.pagePad }}>
        {settings.showEuropassBadge && <EuropassHeaderBadge accentColor={accent} compact />}
        <header style={{ marginBottom: tokens.sectionGap }}>
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div className="font-semibold mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
              {personal.jobTitle}
            </div>
          )}
        </header>

        {mainSections.map((key) =>
          renderSectionBlock(key, state, tokens, { headingStyle: 'underline' })
        )}
      </main>

      {/* Solid Medium-Deep Colored Right Column */}
      <aside
        className="space-y-4"
        style={{
          backgroundColor: accent,
          color: sideText,
          padding: tokens.pagePad,
        }}
      >
        {personal.photoDataUrl && (
          <div className="flex justify-center">
            <ProfilePhoto
              src={personal.photoDataUrl}
              name={personal.fullName}
              shape="circle"
              focus={personal.photoFocus}
              sizeClass="w-24 h-24"
              borderColor="rgba(255,255,255,0.6)"
            />
          </div>
        )}

        <div>
          <h3
            className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
            style={{ fontSize: tokens.sectionHeading, borderColor: sideDivider }}
          >
            Details
          </h3>
          <div className="space-y-1 break-words" style={{ fontSize: tokens.meta, color: sideMuted }}>
            {contactItems.map((item, idx) => (
              <div key={idx}>{item}</div>
            ))}
            {personal.nationality && <div>Nationality: {personal.nationality}</div>}
            {personal.dateOfBirth && <div>DOB: {formatBirthDate(personal.dateOfBirth)}</div>}
            {personal.drivingLicences.length > 0 && (
              <div>Driving Licence: {personal.drivingLicences.join(', ')}</div>
            )}
          </div>
        </div>

        {settings.sectionVisibility.languages && hasSectionContent('languages', state) && (
          <div>
            <h3
              className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
              style={{ fontSize: tokens.sectionHeading, borderColor: sideDivider }}
            >
              Languages (CEFR)
            </h3>
            <div className="space-y-1.5" style={{ fontSize: tokens.meta, color: sideMuted }}>
              {state.languages.motherTongues.trim() && (
                <div>
                  <span style={{ color: sideText }} className="font-semibold">
                    Native:{' '}
                  </span>
                  {state.languages.motherTongues}
                </div>
              )}
              {state.languages.foreignLanguages
                .filter((l) => l.name.trim())
                .map((lang) => (
                  <div key={lang.id} className="flex items-center justify-between gap-2">
                    <span style={{ color: sideText }} className="font-medium">
                      {lang.name}
                    </span>
                    <span className="font-mono-tabular font-bold">
                      {lang.spokenInteraction}/{lang.writing}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {settings.sectionVisibility.skills && hasSectionContent('skills', state) && (
          <div>
            <h3
              className="font-display font-bold uppercase tracking-wider pb-1 mb-1.5 border-b"
              style={{ fontSize: tokens.sectionHeading, borderColor: sideDivider }}
            >
              Core &amp; DigComp Skills
            </h3>
            <div className="space-y-1" style={{ fontSize: tokens.meta, color: sideMuted }}>
              {state.skills
                .filter((s) => s.name.trim())
                .slice(0, 12)
                .map((skill) => (
                  <div key={skill.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{skill.name}</span>
                    <span className="font-mono-tabular shrink-0">{skill.level}/5</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 19: EDITORIAL SERIF (FLOWCV CLASSIC PUBLICATION SERIF)
   ========================================================================= */
const EditorialSerifTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;
  const serifFamily = '"Source Serif 4", Georgia, Cambria, serif';

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily: serifFamily,
      }}
    >
      {settings.showEuropassBadge && (
        <div className="flex justify-center">
          <EuropassHeaderBadge accentColor={accent} compact />
        </div>
      )}

      <header
        className="text-center pb-3 border-b-2 border-double"
        style={{ borderColor: accent, marginBottom: tokens.sectionGap }}
      >
        <h1
          className="font-bold tracking-tight text-[#141B24]"
          style={{ fontSize: tokens.name, fontFamily: serifFamily }}
        >
          {personal.fullName || 'Your Full Name'}
        </h1>
        {personal.jobTitle && (
          <div className="italic mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
            {personal.jobTitle}
          </div>
        )}
        <div
          className="flex flex-wrap justify-center items-center gap-x-2.5 gap-y-0.5 mt-1.5 text-[#334155]"
          style={{ fontSize: tokens.meta }}
        >
          {contactItems.map((item, idx) => (
            <React.Fragment key={idx}>
              <span>{item}</span>
              {idx < contactItems.length - 1 && <span className="text-[#94A3B8]">•</span>}
            </React.Fragment>
          ))}
        </div>
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'underline',
          })
        )}
      </div>
    </div>
  );
};

/* =========================================================================
   TEMPLATE 20: EUROPASS EXECUTIVE (EU MOBILITY IDENTITY STRIP + GRID)
   ========================================================================= */
const EuropassExecutiveTemplate: React.FC<{
  state: CVState;
  tokens: ScaleTokens;
  fontFamily: string;
}> = ({ state, tokens, fontFamily }) => {
  const { personal, settings } = state;
  const accent = settings.accentColor;

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.address, personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.github,
    personal.website,
  ].filter(Boolean);

  return (
    <div
      className="a4-sheet"
      style={{
        padding: tokens.pagePad,
        fontSize: tokens.base,
        lineHeight: tokens.lineHeight,
        fontFamily,
      }}
    >
      <div className="flex items-center justify-between gap-4 pb-2 mb-2 border-b border-[#DCE2E8]">
        {settings.showEuropassBadge ? (
          <EuropassHeaderBadge accentColor={accent} compact />
        ) : (
          <span className="font-display text-xs font-bold uppercase tracking-widest" style={{ color: accent }}>
            Curriculum Vitae
          </span>
        )}
        <div className="text-right font-mono-tabular text-[#4A5568]" style={{ fontSize: tokens.meta }}>
          {[
            personal.nationality,
            personal.dateOfBirth ? `DOB: ${formatBirthDate(personal.dateOfBirth)}` : '',
            personal.drivingLicences.length > 0 ? `EU Licence: ${personal.drivingLicences.join(', ')}` : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </div>
      </div>

      <header
        className="rounded-lg border p-3 flex items-center gap-4"
        style={{
          borderColor: `${accent}35`,
          backgroundColor: `${accent}09`,
          marginBottom: tokens.sectionGap,
        }}
      >
        {personal.photoDataUrl && (
          <ProfilePhoto
            src={personal.photoDataUrl}
            name={personal.fullName}
            shape={personal.photoShape}
            focus={personal.photoFocus}
            sizeClass="w-20 h-20"
            borderColor={accent}
          />
        )}
        <div className="min-w-0 flex-1">
          <h1
            className="font-display font-bold tracking-tight text-[#141B24] leading-tight"
            style={{ fontSize: tokens.name }}
          >
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div className="font-semibold mt-0.5" style={{ fontSize: tokens.role, color: accent }}>
              {personal.jobTitle}
            </div>
          )}
          <div
            className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1.5 text-[#334155]"
            style={{ fontSize: tokens.meta }}
          >
            {contactItems.map((item, idx) => (
              <React.Fragment key={idx}>
                <span>{item}</span>
                {idx < contactItems.length - 1 && <span className="text-[#CBD5E1]">|</span>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </header>

      <div>
        {settings.sectionOrder.map((sectionKey) =>
          renderSectionBlock(sectionKey, state, tokens, {
            headingStyle: 'bar',
            twoColTimeline: true,
          })
        )}
      </div>
    </div>
  );
};

export const CVPreviewRenderer: React.FC<CVPreviewRendererProps> = ({
  state,
  smartTightenLevel = 0,
  showSmartBreakAlerts = false,
  onToggleForceBreak,
  onSmartBreakCountChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [breakAlerts, setBreakAlerts] = useState<SmartBreakAlert[]>([]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const forcedIds = state.settings.pageBreakBeforeIds ?? [];

    // Apply visual screen-mode push-to-next-page spacer for entries with forced break-before
    const entryNodes = Array.from(
      root.querySelectorAll<HTMLElement>('[data-cv-entry-kind]')
    );
    entryNodes.forEach((node) => {
      node.style.marginTop = '';
    });

    const rootRect = root.getBoundingClientRect();
    // Account for CSS transform scale on parent container
    const scaleFactor =
      root.offsetWidth > 0 ? rootRect.width / root.offsetWidth : 1;

    // Pass 1: apply visual next-page spacer on screen for any forced entry
    if (forcedIds.length > 0 && scaleFactor > 0) {
      entryNodes.forEach((node) => {
        const entryId = node.dataset.cvEntryId;
        if (!entryId || !forcedIds.includes(entryId)) return;
        const rect = node.getBoundingClientRect();
        const relativeTop = (rect.top - rootRect.top) / scaleFactor;
        const pageIndex = Math.floor(relativeTop / A4_PAGE_HEIGHT_PX);
        const offsetInPage = relativeTop - pageIndex * A4_PAGE_HEIGHT_PX;
        if (offsetInPage > 60) {
          const pushPx = Math.ceil(A4_PAGE_HEIGHT_PX - offsetInPage + 38);
          node.style.marginTop = `${pushPx}px`;
        }
      });
    }

    if (!showSmartBreakAlerts) {
      setBreakAlerts([]);
      onSmartBreakCountChange?.(0);
      return;
    }

    // Pass 2: measure Work Experience & Education entries for potential page-break overflow
    const evaluateBreaks = () => {
      const updatedRootRect = root.getBoundingClientRect();
      const s = root.offsetWidth > 0 ? updatedRootRect.width / root.offsetWidth : 1;
      if (s <= 0) return;

      const alerts: SmartBreakAlert[] = [];
      entryNodes.forEach((node) => {
        const entryId = node.dataset.cvEntryId || '';
        const kind = (node.dataset.cvEntryKind as 'experience' | 'education') || 'experience';
        const label = node.dataset.cvEntryLabel || (kind === 'experience' ? 'Experience' : 'Education');
        const rect = node.getBoundingClientRect();
        const top = (rect.top - updatedRootRect.top) / s;
        const height = rect.height / s;

        const startPage = Math.floor(Math.max(0, top) / A4_PAGE_HEIGHT_PX) + 1;
        const endPage = Math.floor(Math.max(0, top + height - 3) / A4_PAGE_HEIGHT_PX) + 1;
        const distanceToBreak = startPage * A4_PAGE_HEIGHT_PX - (top + height);
        const isForced = forcedIds.includes(entryId);

        if (isForced || endPage > startPage || (distanceToBreak >= 0 && distanceToBreak <= 18)) {
          alerts.push({
            entryId,
            kind,
            label,
            topPx: Math.max(8, Math.round(top)),
            startPage,
            endPage: Math.max(endPage, startPage + (isForced ? 0 : 1)),
            forced: isForced,
          });
        }
      });

      setBreakAlerts(alerts);
      const overflowCount = alerts.filter((a) => !a.forced).length;
      onSmartBreakCountChange?.(overflowCount);
    };

    const rafId = window.requestAnimationFrame(evaluateBreaks);
    const observer = new ResizeObserver(evaluateBreaks);
    observer.observe(root);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [state, smartTightenLevel, showSmartBreakAlerts, onSmartBreakCountChange]);

  if (isCVBlank(state)) {
    return (
      <div className="a4-sheet flex flex-col items-center justify-center p-14 text-center">
        <div className="max-w-sm space-y-3">
          <div className="inline-block rounded-lg bg-[#E8EBCB] px-3 py-1 text-xs font-semibold text-[#2B4C3F]">
            Empty A4 Canvas
          </div>
          <h2 className="font-display text-xl font-bold text-[#1E3A5F]">
            Start typing to build your CV
          </h2>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Fill in your personal details, experience, education, and CEFR languages in the editor,
            use <strong className="text-[#141B24]">LinkedIn</strong> or{' '}
            <strong className="text-[#141B24]">Scan ID</strong> to auto-fill, or click{' '}
            <strong className="text-[#141B24]">Sample</strong> to preview all 20 templates.
          </p>
        </div>
      </div>
    );
  }

  const baseTokens = FONT_SCALE_TOKENS[state.settings.fontSize];
  const tokens = applySmartTightening(
    baseTokens,
    state.settings.smartLayout ? smartTightenLevel : 0
  );
  const fontFamily = getFontFamilyCss(state.settings.fontFamily);

  const fallbackAccent = state.settings.accentColor;
  const resolvedZones = state.settings.colorZones ?? {
    primary: fallbackAccent,
    headerBg: fallbackAccent,
    headings: fallbackAccent,
    badges: fallbackAccent,
  };
  const effectiveState: CVState = {
    ...state,
    personal: state.personal.hidePhoto
      ? { ...state.personal, photoDataUrl: '' }
      : state.personal,
    settings: {
      ...state.settings,
      accentColor: resolvedZones.headerBg || fallbackAccent,
      colorZones: resolvedZones,
    },
  };

  const renderTemplate = () => {
    switch (effectiveState.settings.template) {
      case 'classic-clear':
        return <ClassicClearTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'atlantic-blue':
        return <AtlanticBlueTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'mercury-flow':
        return <MercuryFlowTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'true-blue':
        return <TrueBlueTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'minimal-corporate':
        return <MinimalCorporateTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'modern-header':
        return <ModernHeaderTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'corporate-two-tone':
        return <CorporateTwoToneTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'it-skill-matrix':
        return <ITSkillMatrixTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'academic-technical':
        return <AcademicTechnicalTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'academic-research':
        return <AcademicResearchTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'skilled-hospitality':
        return <SkilledHospitalityTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'swiss-grid':
        return <SwissGridTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'nordic-minimal':
        return <NordicMinimalTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'executive-slate':
        return <ExecutiveSlateTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'creative-horizon':
        return <CreativeHorizonTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'mono-compact':
        return <MonoCompactTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'metro-right-bar':
        return <MetroRightBarTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'editorial-serif':
        return <EditorialSerifTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'europass-executive':
        return <EuropassExecutiveTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
      case 'classic-sidebar':
      default:
        return <ClassicSidebarTemplate state={effectiveState} tokens={tokens} fontFamily={fontFamily} />;
    }
  };

  return (
    <PhotoZoomContext.Provider value={state.personal.photoZoom ?? 1}>
      <div ref={containerRef} className="relative">
        {renderTemplate()}

      {/* Smart Page Break Indicator Overlays (Screen-Only, Zero Print Interference) */}
      {showSmartBreakAlerts &&
        breakAlerts.map((alert) => (
          <div
            key={alert.entryId}
            style={{ top: `${Math.max(4, alert.topPx - 26)}px` }}
            className="no-print absolute right-3 z-20 text-[11px] font-semibold"
            data-smart-break-alert={alert.entryId}
          >
            {alert.forced ? (
              <div className="flex items-center gap-2 rounded-lg border border-[#25B9C5]/60 bg-[#E6F7F8] px-2.5 py-1 text-[#0F5C6E] shadow-sm">
                <span>
                  Smart Page Break active ({alert.kind === 'experience' ? 'Experience' : 'Education'} → Page {alert.startPage})
                </span>
                {onToggleForceBreak && (
                  <button
                    type="button"
                    onClick={() => onToggleForceBreak(alert.entryId)}
                    className="rounded bg-white border border-[#25B9C5]/50 px-1.5 py-0.5 text-[10px] font-bold text-[#1E3A5F] hover:bg-[#F4F6F8] cursor-pointer"
                  >
                    Undo
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-[#F5A000] bg-[#FFF8E6] px-2.5 py-1 text-[#7A4F00] shadow-sm">
                <span>
                  Smart Page Break: {alert.kind === 'experience' ? 'Work Experience' : 'Education'} straddles Page {alert.startPage}→{alert.endPage} (break-inside: avoid)
                </span>
                {onToggleForceBreak && (
                  <button
                    type="button"
                    onClick={() => onToggleForceBreak(alert.entryId)}
                    className="rounded bg-[#F5A000] px-2 py-0.5 text-[10px] font-bold text-[#141B24] hover:bg-[#DC8F00] cursor-pointer whitespace-nowrap"
                  >
                    Move to Page {alert.endPage}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </PhotoZoomContext.Provider>
  );
};
