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
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#2B207E]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        style={
          {
            '--plate-c1': '#1D5F7A',
            '--plate-c2': '#2B207E',
            '--plate-c3': '#6D428F',
          } as React.CSSProperties
        }
        className="drawer-rim-plate w-full max-w-md h-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-rim-plate-inner">
        {/* Cohesive Slate-Teal Header */}
        <div className="px-5 py-4 border-b border-white/15 bg-gradient-to-r from-[#1D5F7A] via-[#26467C] to-[#2B207E] flex items-center justify-between gap-3">
          <div>
            <h2
              id="options-drawer-title"
              className="font-display text-base font-bold text-white"
            >
              Studio Settings
            </h2>
            <p className="text-xs text-white/85 mt-0.5">
              Canvas controls, local backups, drafts, and export tools
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Close options drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-4 space-y-4">
          {/* Auto-Recovery Card (when available) */}
          {recoveryPrompt && (
            <div className="rounded-2xl border border-[#6D428F]/45 p-4 space-y-2.5 bg-gradient-to-b from-[#DCE8CC] to-[#F3F6EC] shadow-xs">
              <div className="flex items-start gap-2.5">
                <History className="w-4 h-4 text-[#6D428F] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#2B207E]">
                    Auto-Recovery Snapshot Available
                  </div>
                  <div className="text-[11px] text-[#544B7D] truncate mt-0.5">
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
                  className="btn-mb-sea h-8 flex-1 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Restore Last Draft
                </button>
                <button
                  type="button"
                  onClick={onDismissAutoRecovery}
                  className="btn-mb-slate h-8 rounded-xl px-3 text-xs font-bold cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Section 1: Draft, History & Readiness */}
          <div className="bento-plate rounded-2xl border border-[var(--border-warm)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#544B7D]">
                Draft &amp; History
              </span>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#544B7D]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#6D428F]" />
                <span>Saved {lastSavedTime}</span>
              </div>
            </div>

            <div className="ef-subplate-gray rounded-[18px] p-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="btn-mb-slate h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                className="btn-mb-slate h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer"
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
                className="btn-mb-lemon h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                className="btn-mb-honey h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                className="btn-mb-matcha h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                className="btn-mb-slate h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-[#734A22]" />
                <span>JSON &amp; Snapshots</span>
              </button>
            </div>
          </div>

          {/* Section 2: A4 Preview & Layout Controls */}
          <div className="bento-plate rounded-2xl border border-[var(--border-warm)] p-4 space-y-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#544B7D]">
              A4 Canvas &amp; Typography
            </div>

            {/* Document Mode */}
            <div>
              <div className="text-xs font-semibold text-[#2B207E] mb-1.5">Preview Document</div>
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
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] hover:text-[#2B207E] hover:bg-white/50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Zoom */}
            <div>
              <div className="text-xs font-semibold text-[#2B207E] mb-1.5">Zoom Level</div>
              <div className="ef-subplate-gray grid grid-cols-5 gap-1 p-1 rounded-xl font-mono-tabular">
                {zoomOptions.map((z) => (
                  <button
                    key={String(z)}
                    type="button"
                    onClick={() => onChangeZoomMode(z)}
                    className={`h-8 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      zoomMode === z
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] hover:text-[#2B207E] hover:bg-white/50'
                    }`}
                  >
                    {z === 'fit' ? 'Fit' : `${Math.round(z * 100)}%`}
                  </button>
                ))}
              </div>
            </div>

            {/* Density S/M/L */}
            <div>
              <div className="text-xs font-semibold text-[#2B207E] mb-1.5">Font Density</div>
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
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] hover:text-[#2B207E] hover:bg-white/50'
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
                className={`h-9 rounded-xl px-2.5 text-xs font-bold cursor-pointer ${
                  smartLayout ? 'btn-mb-matcha' : 'btn-mb-slate'
                }`}
              >
                Smart Fit: {smartLayout ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={onTogglePageGuides}
                className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold cursor-pointer ${
                  showPageGuides
                    ? smartBreakCount > 0
                      ? 'btn-mb-lemon'
                      : 'btn-mb-matcha'
                    : 'btn-mb-slate'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>{smartBreakCount > 0 ? `${smartBreakCount} Break Alert` : 'Page Guides'}</span>
              </button>

              <button
                type="button"
                onClick={onTogglePaperFinish}
                className="btn-mb-honey h-9 rounded-xl px-2.5 text-xs font-bold cursor-pointer"
              >
                Paper: {paperFinish === 'matte' ? 'Matte' : 'Crisp White'}
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTemplates();
                }}
                className="btn-mb-slate h-9 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[#6D428F]" />
                <span>All Templates</span>
              </button>
            </div>
          </div>

          {/* Section 3: Exports & Quick Templates */}
          <div className="bento-plate rounded-2xl border border-[var(--border-warm)] p-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#544B7D]">
              Export &amp; Starter Actions
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPrintPreview();
                }}
                className="btn-mb-honey h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                className="btn-mb-sea h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                  className="btn-mb-matcha h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                className="btn-mb-lemon h-9 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Pre-Export Check</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--border-warm)] grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onStartBlank();
                  onClose();
                }}
                className="btn-mb-slate h-9 inline-flex items-center justify-center gap-1 rounded-xl text-[11px] font-bold cursor-pointer"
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
                className="btn-mb-honey h-9 inline-flex items-center justify-center gap-1 rounded-xl text-[11px] font-bold cursor-pointer"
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
                className="h-9 inline-flex items-center justify-center gap-1 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-[11px] font-bold text-red-800 transition-colors cursor-pointer"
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
    </div>
  );
};
