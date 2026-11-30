import React from 'react';
import { CVState, FONT_FAMILY_OPTIONS } from '../../types/cv';
import { renderFormattedBlock } from '../../utils/markdown';
import { EuropassHeaderBadge } from './EuropassHeaderBadge';

interface CoverLetterPreviewRendererProps {
  state: CVState;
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

export const CoverLetterPreviewRenderer: React.FC<CoverLetterPreviewRendererProps> = ({
  state,
}) => {
  const { personal, coverLetter, settings } = state;
  const accent = settings.accentColor;
  const fontFamily =
    FONT_FAMILY_OPTIONS.find((f) => f.id === settings.fontFamily)?.cssValue ??
    FONT_FAMILY_OPTIONS[0].cssValue;

  const isBannerStyle =
    settings.template === 'modern-header' || settings.template === 'corporate-two-tone';
  const headerInk = getContrastTextColor(accent);
  const subInk = headerInk === '#FFFFFF' ? 'rgba(255,255,255,0.85)' : 'rgba(20,27,36,0.78)';

  const contactItems = [
    personal.email,
    personal.phone,
    [personal.city, personal.country].filter(Boolean).join(', '),
    personal.linkedin,
    personal.website,
  ].filter(Boolean);

  const fontSize =
    settings.fontSize === 'compact'
      ? '9.6pt'
      : settings.fontSize === 'spacious'
      ? '10.8pt'
      : '10.2pt';

  return (
    <div
      className="a4-sheet flex flex-col"
      style={{ fontFamily, fontSize, lineHeight: 1.55 }}
    >
      {/* Matching Header synced to active CV template style */}
      {isBannerStyle ? (
        <header
          style={{
            backgroundColor: settings.template === 'corporate-two-tone' ? `${accent}14` : accent,
            color: settings.template === 'corporate-two-tone' ? '#141B24' : headerInk,
            padding: '12mm 16mm 9mm',
            borderBottom: `2px solid ${accent}`,
          }}
        >
          {settings.showEuropassBadge && (
            <EuropassHeaderBadge
              accentColor={accent}
              inverted={settings.template === 'modern-header' && headerInk === '#FFFFFF'}
              compact
            />
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {personal.fullName || 'Your Full Name'}
          </h1>
          {personal.jobTitle && (
            <div
              className="text-sm font-medium mt-0.5"
              style={{
                color:
                  settings.template === 'corporate-two-tone' ? accent : subInk,
              }}
            >
              {personal.jobTitle}
            </div>
          )}
          {contactItems.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-2 text-xs"
              style={{
                color:
                  settings.template === 'corporate-two-tone' ? '#4A5568' : subInk,
              }}
            >
              {contactItems.map((item, idx) => (
                <React.Fragment key={idx}>
                  <span>{item}</span>
                  {idx < contactItems.length - 1 && <span aria-hidden="true">·</span>}
                </React.Fragment>
              ))}
            </div>
          )}
        </header>
      ) : (
        <header
          style={{ padding: '14mm 16mm 6mm' }}
          className="border-b border-[#CBD5E1]"
        >
          {settings.showEuropassBadge && (
            <EuropassHeaderBadge accentColor={accent} compact />
          )}
          <div className="flex items-baseline justify-between gap-4 flex-wrap">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#141B24]">
                {personal.fullName || 'Your Full Name'}
              </h1>
              {personal.jobTitle && (
                <div className="text-sm font-medium mt-0.5" style={{ color: accent }}>
                  {personal.jobTitle}
                </div>
              )}
            </div>
            <div className="text-right text-xs text-[#4A5568] space-y-0.5">
              {personal.email && <div>{personal.email}</div>}
              {personal.phone && <div className="font-mono-tabular">{personal.phone}</div>}
              {(personal.city || personal.country) && (
                <div>{[personal.city, personal.country].filter(Boolean).join(', ')}</div>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Letter Content Body */}
      <main style={{ padding: '10mm 16mm 16mm' }} className="flex-1 flex flex-col">
        {/* Recipient Block & Date */}
        <div className="flex items-start justify-between gap-6 mb-7 text-xs">
          <div className="space-y-0.5 text-[#141B24]">
            {coverLetter.recipientName && (
              <div className="font-semibold">{coverLetter.recipientName}</div>
            )}
            {coverLetter.recipientTitle && (
              <div className="text-[#4A5568]">{coverLetter.recipientTitle}</div>
            )}
            {coverLetter.companyName && (
              <div className="font-semibold text-[#141B24]">{coverLetter.companyName}</div>
            )}
            {coverLetter.companyAddress && (
              <div className="text-[#4A5568]">{coverLetter.companyAddress}</div>
            )}
          </div>
          {coverLetter.date && (
            <div className="font-mono-tabular text-[#4A5568] shrink-0">
              {coverLetter.date}
            </div>
          )}
        </div>

        {/* Subject Line */}
        {coverLetter.subject && (
          <div
            className="font-display font-bold text-sm pb-2 mb-5 border-b"
            style={{ color: accent, borderColor: `${accent}35` }}
          >
            {coverLetter.subject}
          </div>
        )}

        {/* Salutation & Paragraphs */}
        <div className="space-y-4 text-[#1E293B]">
          {coverLetter.salutation && <p className="font-medium">{coverLetter.salutation}</p>}

          {coverLetter.opening.trim() && renderFormattedBlock(coverLetter.opening)}

          {coverLetter.body.trim() && renderFormattedBlock(coverLetter.body)}

          {coverLetter.closing.trim() && (
            <p className="leading-relaxed">{coverLetter.closing}</p>
          )}
        </div>

        {/* Sign-Off */}
        <div className="mt-8 space-y-3">
          <p className="text-[#1E293B]">{coverLetter.signOff || 'Kind regards,'}</p>
          <div>
            <div className="font-display font-bold text-[#141B24]">
              {personal.fullName || 'Your Full Name'}
            </div>
            {personal.jobTitle && (
              <div className="text-xs text-[#64748B]">{personal.jobTitle}</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
