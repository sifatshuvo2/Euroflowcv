import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileText, Printer, Share2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CVState } from '../../types/cv';
import { CVPreviewRenderer } from '../preview/CVPreviewRenderer';
import { CoverLetterPreviewRenderer } from '../preview/CoverLetterPreviewRenderer';

interface PrintPreviewModalProps {
  isOpen: boolean;
  state: CVState;
  previewMode: 'cv' | 'cover-letter' | 'both';
  smartTightenLevel: 0 | 1 | 2 | 3;
  estimatedPages: number;
  onClose: () => void;
  onPrint: () => void;
}

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

/**
 * Full-screen clean Print Preview & Shareable Quick Summary modal that renders
 * the CV / Cover Letter without editor controls, mimicking the final A4 PDF output 1:1.
 */
export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  state,
  previewMode,
  smartTightenLevel,
  estimatedPages,
  onClose,
  onPrint,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState<number>(0.92);
  const [zoomMode, setZoomMode] = useState<'fit' | 1>('fit');
  const [viewMode, setViewMode] = useState<'a4' | 'summary'>('a4');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [measuredHeight, setMeasuredHeight] = useState<number>(A4_HEIGHT_PX);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || viewMode !== 'a4') return;
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const avail = el.clientWidth - 48;
      if (avail > 0) {
        setFitScale(Number(Math.min(1, Math.max(0.4, avail / A4_WIDTH_PX)).toFixed(3)));
      }
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, [isOpen, viewMode]);

  useEffect(() => {
    if (!isOpen || viewMode !== 'a4') return;
    const el = sheetRef.current;
    if (!el) return;
    const update = () => {
      if (el.offsetHeight > 0) setMeasuredHeight(el.offsetHeight);
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(el);
    return () => obs.disconnect();
  }, [isOpen, viewMode, state, previewMode, smartTightenLevel]);

  if (!isOpen) return null;

  const scale = zoomMode === 'fit' ? fitScale : 1;
  const totalPages = previewMode === 'both' ? estimatedPages + 1 : estimatedPages;
  const totalContentHeight =
    previewMode === 'both' ? measuredHeight + A4_HEIGHT_PX + 32 : measuredHeight;

  const buildShareablePlainText = (): string => {
    const p = state.personal;
    const lines = [
      `${p.fullName || 'Candidate'} — ${p.jobTitle || 'Curriculum Vitae'}`,
      [p.email, p.phone, [p.city, p.country].filter(Boolean).join(', '), p.linkedin]
        .filter(Boolean)
        .join(' | '),
      '',
      state.summary ? `SUMMARY\n${state.summary}` : '',
      state.experience.length > 0
        ? `\nEXPERIENCE\n${state.experience
            .map(
              (e) =>
                `• ${e.jobTitle} at ${e.employer} (${e.startDate} – ${
                  e.isPresent ? 'Present' : e.endDate
                })`
            )
            .join('\n')}`
        : '',
      state.education.length > 0
        ? `\nEDUCATION\n${state.education
            .map((ed) => `• ${ed.degree} — ${ed.institution} (${ed.startDate} – ${ed.endDate})`)
            .join('\n')}`
        : '',
      state.skills.length > 0
        ? `\nSKILLS\n${state.skills.map((s) => s.name).join(', ')}`
        : '',
    ];
    return lines.filter(Boolean).join('\n');
  };

  const handleCopyShareable = async () => {
    try {
      await navigator.clipboard.writeText(buildShareablePlainText());
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Print Preview"
      className="no-print fixed inset-0 z-50 flex flex-col bg-[#DCE0E5]"
    >
      {/* Minimal Clean Top Bar — Zero Editor Clutter */}
      <div className="shrink-0 bg-white border-b border-[#CBD5E1] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm sm:text-base font-bold text-[#1E3A5F] truncate">
            {viewMode === 'a4' ? 'Print Preview' : 'Quick Summary'} —{' '}
            {state.personal.fullName.trim() || 'Curriculum Vitae'}
          </span>
          <span className="hidden md:inline text-xs text-[#64748B] font-mono-tabular whitespace-nowrap">
            A4 Portrait · {totalPages} {totalPages === 1 ? 'page' : 'pages'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Toggle A4 Layout vs Quick Summary View */}
          <div className="hidden sm:flex items-center gap-0.5 bg-[#E2E6EC] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('a4')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'a4'
                  ? 'bg-white text-[#1E3A5F] shadow-xs'
                  : 'text-[#4A5568] hover:text-[#141B24]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              A4 Layout
            </button>
            <button
              type="button"
              onClick={() => setViewMode('summary')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'summary'
                  ? 'bg-white text-[#1E3A5F] shadow-xs'
                  : 'text-[#4A5568] hover:text-[#141B24]'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              Quick Summary
            </button>
          </div>

          {viewMode === 'a4' && (
            <button
              type="button"
              onClick={() => setZoomMode((prev) => (prev === 'fit' ? 1 : 'fit'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F4F6F8] px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
              title={zoomMode === 'fit' ? 'Switch to 100% Actual A4 Size' : 'Fit to Window'}
            >
              {zoomMode === 'fit' ? (
                <>
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>100% A4</span>
                </>
              ) : (
                <>
                  <ZoomOut className="w-3.5 h-3.5" />
                  <span>Fit Width</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F5A000] px-4 py-1.5 text-xs sm:text-sm font-bold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#4A5568] hover:bg-[#E2E6EC] hover:text-[#141B24] transition-colors whitespace-nowrap cursor-pointer"
            aria-label="Close Print Preview"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Body: Either Exact A4 Paper Canvas OR Shareable Recruiter Quick Summary */}
      {viewMode === 'summary' ? (
        <div className="flex-1 overflow-auto workspace-scroll p-6 flex justify-center items-start">
          <div className="w-full max-w-2xl rounded-2xl border border-[#CBD5E1] bg-white p-6 sm:p-8 shadow-lg space-y-5">
            <div className="flex items-start justify-between gap-4 flex-wrap border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#1E3A5F]">
                  {state.personal.fullName || 'Unnamed Candidate'}
                </h2>
                <p className="text-sm font-semibold text-[#0F5C6E] mt-0.5">
                  {state.personal.jobTitle || 'Target Role'}
                </p>
                <div className="text-xs text-[#4A5568] mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {state.personal.email && <span>{state.personal.email}</span>}
                  {state.personal.phone && <span>{state.personal.phone}</span>}
                  {(state.personal.city || state.personal.country) && (
                    <span>
                      {[state.personal.city, state.personal.country].filter(Boolean).join(', ')}
                    </span>
                  )}
                  {state.personal.linkedin && <span>{state.personal.linkedin}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyShareable}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F5C6E] transition-colors cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#25B9C5]" />
                    Copied Summary
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#25B9C5]" />
                    Copy Shareable Brief
                  </>
                )}
              </button>
            </div>

            {state.summary && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F] mb-1">
                  Executive Overview
                </h3>
                <p className="text-sm text-[#334155] leading-relaxed">{state.summary}</p>
              </div>
            )}

            {state.experience.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F] mb-2">
                  Experience Highlights ({state.experience.length})
                </h3>
                <div className="space-y-2.5">
                  {state.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                    >
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#141B24]">
                          {exp.jobTitle} · {exp.employer}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#64748B]">
                          {exp.startDate} – {exp.isPresent ? 'Present' : exp.endDate}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.skills.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F] mb-2">
                  Core Skills ({state.skills.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {state.skills.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-md border border-[#CBD5E1] bg-[#E8EBCB]/65 px-2.5 py-1 text-xs font-medium text-[#2B4C3F]"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          ref={viewportRef}
          className="flex-1 overflow-auto workspace-scroll px-4 py-8 flex justify-center items-start"
        >
          <div
            style={{
              width: `${Math.round(A4_WIDTH_PX * scale)}px`,
              height: `${Math.round(totalContentHeight * scale)}px`,
            }}
            className="relative shrink-0"
          >
            <div
              style={{
                width: `${A4_WIDTH_PX}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="space-y-8"
            >
              {(previewMode === 'cv' || previewMode === 'both') && (
                <div
                  ref={sheetRef}
                  className="bg-white shadow-[0_20px_50px_rgba(20,27,36,0.18)]"
                >
                  <CVPreviewRenderer
                    state={state}
                    smartTightenLevel={smartTightenLevel}
                    showSmartBreakAlerts={false}
                  />
                </div>
              )}

              {(previewMode === 'cover-letter' || previewMode === 'both') && (
                <div
                  ref={previewMode === 'cover-letter' ? sheetRef : undefined}
                  className="bg-white shadow-[0_20px_50px_rgba(20,27,36,0.18)]"
                >
                  <CoverLetterPreviewRenderer state={state} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
