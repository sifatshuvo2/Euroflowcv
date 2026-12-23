import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, FileDown, FileText, Printer, Share2, X, ZoomIn, ZoomOut } from 'lucide-react';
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
  onExportWord?: () => void;
}

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

const getFullscreenElement = (): Element | null => {
  const doc = document as WebkitDocument;
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
};

const exitNativeFullscreen = (): void => {
  const doc = document as WebkitDocument;
  try {
    if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
      void Promise.resolve(doc.exitFullscreen()).catch(() => {});
    } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
      void Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
    }
  } catch {
    // Ignore browser fullscreen exit errors
  }
};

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
  onExportWord,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const isOpenRef = useRef(isOpen);
  const pushedHistoryRef = useRef(false);
  const wasNativeFullscreenRef = useRef(false);
  const [fitScale, setFitScale] = useState<number>(0.92);
  const [zoomMode, setZoomMode] = useState<'fit' | 1>('fit');
  const [viewMode, setViewMode] = useState<'a4' | 'summary'>('a4');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [measuredHeight, setMeasuredHeight] = useState<number>(A4_HEIGHT_PX);

  onCloseRef.current = onClose;
  isOpenRef.current = isOpen;

  const handleSafeClose = useCallback(() => {
    exitNativeFullscreen();
    wasNativeFullscreenRef.current = false;
    const hadHistoryEntry = pushedHistoryRef.current;
    pushedHistoryRef.current = false;
    onCloseRef.current();
    if (
      hadHistoryEntry &&
      typeof window !== 'undefined' &&
      window.history.state?.careerCanvasOverlay === 'print-preview'
    ) {
      window.history.back();
    }
  }, []);

  // Keyboard Escape exit
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSafeClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleSafeClose]);

  // Android Back gesture (popstate) & native fullscreenchange / webkitfullscreenchange exit
  useEffect(() => {
    if (!isOpen) {
      if (
        pushedHistoryRef.current &&
        typeof window !== 'undefined' &&
        window.history.state?.careerCanvasOverlay === 'print-preview'
      ) {
        pushedHistoryRef.current = false;
        window.history.back();
      }
      wasNativeFullscreenRef.current = false;
      return;
    }

    wasNativeFullscreenRef.current = Boolean(getFullscreenElement());

    if (
      typeof window !== 'undefined' &&
      window.history.state?.careerCanvasOverlay !== 'print-preview'
    ) {
      window.history.pushState(
        { ...(window.history.state || {}), careerCanvasOverlay: 'print-preview' },
        ''
      );
      pushedHistoryRef.current = true;
    }

    const handlePopState = (event: PopStateEvent) => {
      if (!isOpenRef.current) return;
      if (event.state?.careerCanvasOverlay === 'print-preview') return;
      pushedHistoryRef.current = false;
      wasNativeFullscreenRef.current = false;
      exitNativeFullscreen();
      onCloseRef.current();
    };

    const handleFullscreenChange = () => {
      if (!isOpenRef.current) return;
      const activeEl = getFullscreenElement();
      if (activeEl) {
        wasNativeFullscreenRef.current = true;
        return;
      }
      if (wasNativeFullscreenRef.current) {
        wasNativeFullscreenRef.current = false;
        handleSafeClose();
      }
    };

    window.addEventListener('popstate', handlePopState);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange as EventListener);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange as EventListener
      );
    };
  }, [isOpen, handleSafeClose]);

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
      className="modal-slide-right no-print fixed inset-0 z-50 flex flex-col ef-workspace"
    >
      {/* Guaranteed Fixed Top-Right Close (✕) Button — always visible & safe-area aware */}
      <button
        type="button"
        onClick={handleSafeClose}
        aria-label="Close Print Preview"
        title="Close Preview (Esc)"
        className="no-print fixed z-[70] h-10 w-10 sm:h-9 sm:w-auto sm:px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full sm:rounded-xl bg-[#2B207E] text-white hover:bg-[#D74043] border-2 border-white shadow-[0_6px_20px_rgba(43,32,126,0.34)] active:scale-95 transition-all cursor-pointer"
        style={{
          top: 'calc(env(safe-area-inset-top, 0px) + 10px)',
          right: 'calc(env(safe-area-inset-right, 0px) + 12px)',
        }}
      >
        <X className="w-4 h-4 shrink-0" strokeWidth={2.5} />
        <span className="hidden sm:inline text-xs font-bold tracking-[0.01em]">Close</span>
      </button>

      {/* Sticky Safe-Area Aware Top Bar — Luxury Editorial Light Atelier */}
      <div
        className="sticky top-0 z-40 shrink-0 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#D8C7B2] pl-4 sm:pl-6 pr-16 sm:pr-28 pb-2.5 sm:pb-0 shadow-[0_1px_0_rgba(43,32,126,0.04)]"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
      >
        <div className="min-h-[42px] sm:h-[50px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0 pr-1 sm:pr-0">
            <span className="font-editorial text-base sm:text-lg font-semibold text-[#2B207E] truncate">
              {viewMode === 'a4' ? 'Print Preview' : 'Quick Summary'} —{' '}
              {state.personal.fullName.trim() || 'Curriculum Vitae'}
            </span>
            <span className="hidden md:inline text-xs text-[#544B7D] font-mono-tabular whitespace-nowrap">
              A4 Portrait · {totalPages} {totalPages === 1 ? 'page' : 'pages'}
            </span>
          </div>

          <div className="flex items-center flex-wrap sm:flex-nowrap gap-1.5 sm:gap-2 shrink-0">
            {/* Toggle A4 Layout vs Quick Summary View */}
            <div className="hidden sm:flex items-center gap-[2px] ef-subplate-gray p-[3px] rounded-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('a4')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'a4'
                    ? 'btn-mb-lemon'
                    : 'text-[#544B7D] hover:text-[#2B207E]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                A4 Layout
              </button>
              <button
                type="button"
                onClick={() => setViewMode('summary')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'summary'
                    ? 'btn-mb-lemon'
                    : 'text-[#544B7D] hover:text-[#2B207E]'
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
                className="btn-tactile h-9 inline-flex items-center gap-1.5 rounded-xl border-[#D8C7B2] bg-[#FAF8F5] px-2.5 sm:px-3 text-xs font-bold text-[#2B207E] hover:bg-white whitespace-nowrap cursor-pointer"
                title={zoomMode === 'fit' ? 'Switch to 100% Actual A4 Size' : 'Fit to Window'}
              >
                {zoomMode === 'fit' ? (
                  <>
                    <ZoomIn className="w-3.5 h-3.5 text-[#6D428F]" />
                    <span>100% A4</span>
                  </>
                ) : (
                  <>
                    <ZoomOut className="w-3.5 h-3.5 text-[#6D428F]" />
                    <span>Fit Width</span>
                  </>
                )}
              </button>
            )}

            {onExportWord && (
              <button
                type="button"
                onClick={onExportWord}
                className="btn-tactile h-9 inline-flex items-center gap-1.5 rounded-xl border-[#0A3856] bg-[#6D428F] px-3 sm:px-3.5 text-xs font-bold text-white hover:bg-[#0B3C5C] whitespace-nowrap cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-[#FFFFFF]" />
                <span className="hidden md:inline">MS Word (.doc)</span>
                <span className="md:hidden">.doc</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPrint}
              className="btn-tactile h-9 inline-flex items-center gap-1.5 sm:gap-2 rounded-xl border-[#C99B3B] bg-[#FBD271] px-3 sm:px-4 text-xs sm:text-sm font-bold text-[#2B207E] hover:bg-[#F5C553] whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Print / Save PDF</span>
            </button>

            {/* Subtle mobile-only Exit Preview action right beside 100% A4 / .doc / Print / Save PDF */}
            <button
              type="button"
              onClick={handleSafeClose}
              className="sm:hidden h-9 inline-flex items-center gap-1 rounded-xl border border-[#2B207E]/25 bg-white/80 px-2.5 text-xs font-semibold text-[#2B207E] hover:bg-[#FCFBF5] active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#6D428F]" />
              <span>Exit Preview</span>
            </button>
          </div>
        </div>
      </div>

      {/* Body: Either Exact A4 Paper Canvas OR Shareable Recruiter Quick Summary */}
      {viewMode === 'summary' ? (
        <div className="flex-1 overflow-auto workspace-scroll p-6 sm:p-10 flex justify-center items-start">
          <div className="w-full max-w-2xl rounded-2xl border border-[#D8C7B2] ef-card p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 flex-wrap border-b border-[#E6DAC9] pb-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#2B207E]">
                  {state.personal.fullName || 'Unnamed Candidate'}
                </h2>
                <p className="text-sm font-semibold text-[#6D428F] mt-0.5">
                  {state.personal.jobTitle || 'Target Role'}
                </p>
                <div className="text-xs text-[#544B7D] mt-2 flex flex-wrap gap-x-3 gap-y-1">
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
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#0A3856] bg-[#6D428F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0B3C5C] cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#FFFFFF]" />
                    Copied Summary
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#FFFFFF]" />
                    Copy Shareable Brief
                  </>
                )}
              </button>
            </div>

            {state.summary && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D428F] mb-1.5">
                  Executive Overview
                </h3>
                <p className="text-sm text-[#4A3525] leading-relaxed">{state.summary}</p>
              </div>
            )}

            {state.experience.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D428F] mb-2">
                  Experience Highlights ({state.experience.length})
                </h3>
                <div className="space-y-2">
                  {state.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-[#E6DAC9] bg-[#F5F2EC] px-3.5 py-2.5"
                    >
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#2B207E]">
                          {exp.jobTitle} · {exp.employer}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#544B7D]">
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D428F] mb-2">
                  Core Skills ({state.skills.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {state.skills.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-lg border border-[#6D428F] bg-[#E7F0E2] px-2.5 py-1 text-xs font-semibold text-[#2B207E]"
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
          className="flex-1 overflow-auto workspace-scroll px-6 py-10 flex justify-center items-start"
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
                  className={
                    state.settings.paperFinish === 'matte'
                      ? 'bg-[#FCFBF5] shadow-[0_14px_40px_rgba(43,32,126,0.12)] ring-1 ring-[#DED5C7]'
                      : 'bg-white shadow-[0_18px_48px_rgba(43,32,126,0.14)] ring-1 ring-[#E6DAC9]'
                  }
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
                  className={
                    state.settings.paperFinish === 'matte'
                      ? 'bg-[#FCFBF5] shadow-[0_14px_40px_rgba(43,32,126,0.12)] ring-1 ring-[#DED5C7]'
                      : 'bg-white shadow-[0_18px_48px_rgba(43,32,126,0.14)] ring-1 ring-[#E6DAC9]'
                  }
                >
                  <CoverLetterPreviewRenderer state={state} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Restrained Luxury Footer */}
      <div className="shrink-0 bg-[#FAF8F5] border-t border-[#D8C7B2]/80 px-4 py-2.5 text-center text-[11px] text-[#544B7D] tracking-[0.01em]">
        <strong className="font-semibold text-[#2B207E]">Web Page Creator:</strong> Shikkat Hossain Shuvo
        <span className="mx-2.5 text-[#D8C7B2]" aria-hidden="true">|</span>
        <strong className="font-semibold text-[#2B207E]">Powered By:</strong> Sanaf Creative
      </div>
    </div>
  );
};
