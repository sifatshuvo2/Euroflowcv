import React from 'react';
import {
  CheckCircle2,
  Database,
  FileDown,
  FilePlus2,
  FolderOpen,
  History,
  LayoutTemplate,
  Maximize2,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { ExportScope, FontScale, PaperFinish } from '../../types/cv';
import { AutoRecoverySnapshot } from '../../store/cvState';
import { PWAInstallButton } from '../PWAInstallButton';

export type ZoomOption = 'fit' | 0.65 | 0.8 | 1 | 1.15;

interface OptionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  // Draft & History
  recoveryPrompt: AutoRecoverySnapshot | null;
  onRestoreAutoRecovery: () => void;
  onDismissAutoRecovery: () => void;
  lastSavedTime: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSaveCV: () => void;
  onOpenMyResumes: () => void;
  savedCount: number;
  isSignedIn: boolean;
  onLoadCreatorSample: () => void;
  onStartBlank: () => void;
  onRequestClearAll: () => void;
  // AI, Backup & Templates
  readinessScore: number;
  onOpenAISuggest: () => void;
  onOpenBackup: () => void;
  onOpenTemplates: () => void;
  // A4 Canvas Controls
  previewMode: ExportScope;
  onChangePreviewMode: (mode: ExportScope) => void;
  smartLayout: boolean;
  onToggleSmartLayout: () => void;
  fontSize: FontScale;
  onChangeFontSize: (sz: FontScale) => void;
  zoomMode: ZoomOption;
  onChangeZoomMode: (z: ZoomOption) => void;
  showPageGuides: boolean;
  smartBreakCount: number;
  onTogglePageGuides: () => void;
  paperFinish: PaperFinish;
  onTogglePaperFinish: () => void;
  // Exports
  enableWordExport: boolean;
  onExportWord: () => void;
  onOpenPreExport: () => void;
  onOpenPrintPreview: () => void;
}

export const OptionsDrawer: React.FC<OptionsDrawerProps> = ({
  isOpen,
  onClose,
  recoveryPrompt,
  onRestoreAutoRecovery,
  onDismissAutoRecovery,
  lastSavedTime,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSaveCV,
  onOpenMyResumes,
  savedCount,
  isSignedIn,
  onLoadCreatorSample,
  onStartBlank,
  onRequestClearAll,
  readinessScore,
  onOpenAISuggest,
  onOpenBackup,
  onOpenTemplates,
  previewMode,
  onChangePreviewMode,
  smartLayout,
  onToggleSmartLayout,
  fontSize,
  onChangeFontSize,
  zoomMode,
  onChangeZoomMode,
  showPageGuides,
  smartBreakCount,
  onTogglePageGuides,
  paperFinish,
  onTogglePaperFinish,
  enableWordExport,
  onExportWord,
  onOpenPreExport,
  onOpenPrintPreview,
}) => {
  if (!isOpen) return null;

  const zoomOptions: ZoomOption[] = ['fit', 0.65, 0.8, 1, 1.15];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-drawer-title"
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#372516]/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full ef-workspace border-l border-[var(--border-warm)] shadow-[0_24px_60px_rgba(55,37,22,0.28)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-warm)] ef-card flex items-center justify-between gap-3">
          <div>
            <h2
              id="options-drawer-title"
              className="font-display text-base font-bold ef-ink"
            >
              Workspace Options
            </h2>
            <p className="text-xs ef-ink-muted mt-0.5">
              Canvas controls, local backups, drafts, and export tools
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile w-8 h-8 rounded-xl border-[var(--border-warm)] ef-subtle ef-ink hover:bg-[var(--bg-inset)] flex items-center justify-center cursor-pointer"
            aria-label="Close options drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-4 space-y-4">
          {/* Auto-Recovery Card (when available) */}
          {recoveryPrompt && (
            <div className="ef-subplate-mint rounded-2xl p-4 space-y-2.5 shadow-[0_2px_6px_rgba(55,37,22,0.08)]">
              <div className="flex items-start gap-2.5">
                <History className="w-4 h-4 text-[#0F4E77] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#372516]">
                    Auto-Recovery Snapshot Available
                  </div>
                  <div className="text-[11px] text-[#5B4736] truncate mt-0.5">
                    {recoveryPrompt.candidateName} ·{' '}
                    {new Date(recoveryPrompt.savedAt).toLocaleString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onRestoreAutoRecovery();
                    onClose();
                  }}
                  className="btn-tactile h-8 flex-1 rounded-xl border-[#0A3856] bg-[#0F4E77] hover:bg-[#0B3C5C] text-white text-xs font-bold cursor-pointer"
                >
                  Restore Last Draft
                </button>
                <button
                  type="button"
                  onClick={onDismissAutoRecovery}
                  className="btn-tactile h-8 rounded-xl border-[#D8C7B2] bg-[#FAF8F5] px-3 text-xs font-bold text-[#372516] hover:bg-[#EDE7DC] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Section 1: Draft, History & Readiness */}
          <div className="rounded-2xl border ef-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider ef-ink-muted">
                Draft &amp; History
              </span>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#5B4736]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#526E42]" />
                <span>Saved {lastSavedTime}</span>
              </div>
            </div>

            <div className="ef-subplate-gray rounded-xl p-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#D8C7B2] bg-[#FAF8F5] text-xs font-bold text-[#372516] hover:bg-white disabled:opacity-40 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#D8C7B2] bg-[#FAF8F5] text-xs font-bold text-[#372516] hover:bg-white disabled:opacity-40 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
                <span>Redo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSaveCV();
                  onClose();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#C99B3B] bg-[#FBD271] text-xs font-bold text-[#372516] hover:bg-[#F5C553] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save CV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMyResumes();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#C99F6D] bg-[#E7BD8B] text-xs font-bold text-[#372516] hover:bg-[#DFB17A] cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>My Resumes{isSignedIn ? ` (${savedCount})` : ''}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAISuggest();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#6F8B5D] bg-[#89A377] text-xs font-bold text-[#372516] hover:bg-[#7D976B] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Readiness ({readinessScore}%)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBackup();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#C99F6D] bg-[#E7BD8B]/70 text-xs font-bold text-[#372516] hover:bg-[#E7BD8B] cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>JSON &amp; Snapshots</span>
              </button>
            </div>
          </div>

          {/* Section 2: A4 Preview & Layout Controls */}
          <div className="rounded-2xl border ef-card p-4 space-y-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider ef-ink-muted">
              A4 Canvas &amp; Typography
            </div>

            {/* Document Mode */}
            <div>
              <div className="text-xs font-semibold text-[#372516] mb-1.5">Preview Document</div>
              <div className="ef-subplate-gray grid grid-cols-3 gap-1.5 p-1 rounded-xl">
                {(
                  [
                    ['cv', 'CV Only'],
                    ['cover-letter', 'Cover Letter'],
                    ['both', 'Both'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangePreviewMode(mode)}
                    className={`h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      previewMode === mode
                        ? 'bg-[#FBD271] text-[#372516] shadow-xs border border-[#C99B3B]'
                        : 'text-[#5B4736] hover:text-[#372516]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Zoom */}
            <div>
              <div className="text-xs font-semibold text-[#372516] mb-1.5">Zoom Level</div>
              <div className="ef-subplate-gray grid grid-cols-5 gap-1 p-1 rounded-xl font-mono-tabular">
                {zoomOptions.map((z) => (
                  <button
                    key={String(z)}
                    type="button"
                    onClick={() => onChangeZoomMode(z)}
                    className={`h-8 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      zoomMode === z
                        ? 'bg-[#FBD271] text-[#372516] shadow-xs border border-[#C99B3B]'
                        : 'text-[#5B4736] hover:text-[#372516]'
                    }`}
                  >
                    {z === 'fit' ? 'Fit' : `${Math.round(z * 100)}%`}
                  </button>
                ))}
              </div>
            </div>

            {/* Density S/M/L */}
            <div>
              <div className="text-xs font-semibold text-[#372516] mb-1.5">Font Density</div>
              <div className="ef-subplate-gray grid grid-cols-3 gap-1.5 p-1 rounded-xl">
                {(
                  [
                    ['compact', 'Compact (S)'],
                    ['normal', 'Standard (M)'],
                    ['spacious', 'Spacious (L)'],
                  ] as const
                ).map(([sz, label]) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onChangeFontSize(sz)}
                    className={`h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      fontSize === sz
                        ? 'bg-[#FBD271] text-[#372516] shadow-xs border border-[#C99B3B]'
                        : 'text-[#5B4736] hover:text-[#372516]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={onToggleSmartLayout}
                className={`btn-tactile h-9 rounded-xl px-2.5 text-xs font-bold cursor-pointer ${
                  smartLayout
                    ? 'border-[#6F8B5D] bg-[#89A377] text-[#372516]'
                    : 'border-[#D8C7B2] bg-[#FAF8F5] text-[#372516]'
                }`}
              >
                Smart Fit: {smartLayout ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={onTogglePageGuides}
                className={`btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold cursor-pointer ${
                  showPageGuides
                    ? smartBreakCount > 0
                      ? 'border-[#C99B3B] bg-[#FBD271] text-[#372516]'
                      : 'border-[#6F8B5D] bg-[#E5EFE0] text-[#372516]'
                    : 'border-[#D8C7B2] bg-[#FAF8F5] text-[#372516]'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>{smartBreakCount > 0 ? `${smartBreakCount} Break Alert` : 'Page Guides'}</span>
              </button>

              <button
                type="button"
                onClick={onTogglePaperFinish}
                className="btn-tactile h-9 rounded-xl border-[#C99F6D] bg-[#E7BD8B]/70 px-2.5 text-xs font-bold text-[#372516] hover:bg-[#E7BD8B] cursor-pointer"
              >
                Paper: {paperFinish === 'matte' ? 'Matte' : 'Crisp White'}
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTemplates();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#D8C7B2] bg-[#FAF8F5] px-2.5 text-xs font-bold text-[#372516] hover:bg-white cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[#0F4E77]" />
                <span>All Templates</span>
              </button>
            </div>
          </div>

          {/* Section 3: Exports & Quick Templates */}
          <div className="rounded-2xl border ef-card p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider ef-ink-muted">
              Export &amp; Starter Actions
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPrintPreview();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#C99F6D] bg-[#E7BD8B] text-xs font-bold text-[#372516] hover:bg-[#DFB17A] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Print Preview</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPreExport();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#0A3856] bg-[#0F4E77] text-xs font-bold text-white hover:bg-[#0B3C5C] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>

              {enableWordExport && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onExportWord();
                  }}
                  className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#6F8B5D] bg-[#89A377] text-xs font-bold text-[#372516] hover:bg-[#7D976B] cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Word (.doc)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPreExport();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border-[#C99B3B] bg-[#FBD271] text-xs font-bold text-[#372516] hover:bg-[#F5C553] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Pre-Export Check</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--border-soft)] grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onStartBlank();
                  onClose();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1 rounded-xl border-[#D8C7B2] bg-[#FAF8F5] text-[11px] font-bold text-[#372516] hover:bg-white cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Start Blank</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLoadCreatorSample();
                  onClose();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1 rounded-xl border-[#C99F6D] bg-[#E7BD8B]/65 text-[11px] font-bold text-[#372516] hover:bg-[#E7BD8B] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sample CV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestClearAll();
                }}
                className="btn-tactile h-9 inline-flex items-center justify-center gap-1 rounded-xl border-red-300 bg-red-50 text-[11px] font-bold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            </div>

            <div className="pt-1 flex justify-end">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
