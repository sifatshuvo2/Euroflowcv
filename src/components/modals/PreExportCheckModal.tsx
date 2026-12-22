import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CVState, ExportScope } from '../../types/cv';
import {
  TypeHereOccurrence,
  findTypeHereOccurrences,
} from '../../utils/typeHereTracker';
import { EditorSectionId } from '../editor/FormEditor';

interface PreExportCheckModalProps {
  isOpen: boolean;
  state: CVState;
  exportScope: ExportScope;
  estimatedPages: number;
  smartBreakCount: number;
  enableWordExport: boolean;
  onChangeScope: (scope: ExportScope) => void;
  onEnableSmartFit: () => void;
  onJumpToSection: (section: EditorSectionId) => void;
  onJumpToNextTypeHere?: (occurrence: TypeHereOccurrence) => void;
  onExportPDF: () => void;
  onExportWord: () => void;
  onClose: () => void;
}

interface ExportCheckItem {
  id: string;
  label: string;
  detail: string;
  status: 'pass' | 'warn';
  fixSection?: EditorSectionId;
  fixSmartFit?: boolean;
  fixTypeHere?: TypeHereOccurrence;
}

export const PreExportCheckModal: React.FC<PreExportCheckModalProps> = ({
  isOpen,
  state,
  exportScope,
  estimatedPages,
  smartBreakCount,
  enableWordExport,
  onChangeScope,
  onEnableSmartFit,
  onJumpToSection,
  onJumpToNextTypeHere,
  onExportPDF,
  onExportWord,
  onClose,
}) => {
  if (!isOpen) return null;

  const checks: ExportCheckItem[] = [];
  const typeHereList = findTypeHereOccurrences(state);

  // 0. [type here] Bracket Placeholder Check
  checks.push({
    id: 'type-here-check',
    label: 'Unfinished [type here] Placeholders',
    detail:
      typeHereList.length === 0
        ? 'Zero [type here] placeholders left — all dates, company names, and metrics are personalized.'
        : `${typeHereList.length} placeholder${typeHereList.length > 1 ? 's' : ''} remaining (first: ${typeHereList[0].fieldLabel} → ${typeHereList[0].token}).`,
    status: typeHereList.length === 0 ? 'pass' : 'warn',
    fixTypeHere: typeHereList[0],
  });

  // 1. Identity & Contact Check
  const missingContact: string[] = [];
  if (!state.personal.fullName.trim()) missingContact.push('Full Name');
  if (!state.personal.jobTitle.trim()) missingContact.push('Target Job Title');
  if (!state.personal.email.trim()) missingContact.push('Email');
  if (!state.personal.phone.trim()) missingContact.push('Phone');

  checks.push({
    id: 'contact',
    label: 'Identity & Contact Information',
    detail:
      missingContact.length === 0
        ? 'Full name, target role, email, and phone are complete.'
        : `Missing: ${missingContact.join(', ')}.`,
    status: missingContact.length === 0 ? 'pass' : 'warn',
    fixSection: missingContact.length > 0 ? 'personal' : undefined,
  });

  // 2. Core CV Content Check (when exporting CV or Combined)
  if (exportScope === 'cv' || exportScope === 'both') {
    const missingContent: string[] = [];
    if (!state.summary.trim()) missingContent.push('Summary');
    if (state.experience.length === 0) missingContent.push('Work Experience');
    if (state.education.length === 0) missingContent.push('Education');
    if (state.skills.length === 0) missingContent.push('Skills');

    checks.push({
      id: 'cv-content',
      label: 'Core Resume Sections',
      detail:
        missingContent.length === 0
          ? `${state.experience.length} experience role(s), ${state.education.length} education item(s), and ${state.skills.length} skills ready.`
          : `Recommended before sending: ${missingContent.join(', ')}.`,
      status: missingContent.length === 0 ? 'pass' : 'warn',
      fixSection:
        !state.summary.trim()
          ? 'summary'
          : state.experience.length === 0
          ? 'experience'
          : state.education.length === 0
          ? 'education'
          : state.skills.length === 0
          ? 'skills'
          : undefined,
    });

    // 3. A4 Overflow & Smart Break Check
    const hasOverflowRisk = estimatedPages > 2 || smartBreakCount > 0;
    checks.push({
      id: 'a4-overflow',
      label: 'A4 Page Bounds & Break Alignment',
      detail:
        smartBreakCount > 0
          ? `${smartBreakCount} section entry crosses an A4 page break (${estimatedPages} pages). Enable Smart Fit or apply a page break.`
          : estimatedPages > 2
          ? `CV spans ${estimatedPages} A4 pages. Consider enabling Smart Fit or compact density for concise 1–2 page review.`
          : `Cleanly aligned across ${estimatedPages} A4 ${estimatedPages === 1 ? 'page' : 'pages'} with zero split entries.`,
      status: hasOverflowRisk ? 'warn' : 'pass',
      fixSmartFit: hasOverflowRisk && !state.settings.smartLayout,
    });
  }

  // 4. Cover Letter Check (when exporting Cover Letter or Combined)
  if (exportScope === 'cover-letter' || exportScope === 'both') {
    const clMissing: string[] = [];
    if (!state.coverLetter.companyName.trim()) clMissing.push('Company Name');
    if (!state.coverLetter.opening.trim()) clMissing.push('Opening Paragraph');
    if (!state.coverLetter.body.trim()) clMissing.push('Body Content');

    checks.push({
      id: 'cover-letter',
      label: 'Matching Cover Letter Completeness',
      detail:
        clMissing.length === 0
          ? `Addressed to ${state.coverLetter.companyName} with opening, body, and sign-off.`
          : `Missing Cover Letter details: ${clMissing.join(', ')}.`,
      status: clMissing.length === 0 ? 'pass' : 'warn',
    });
  }

  const warningCount = checks.filter((c) => c.status === 'warn').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-export-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#372516]/45 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-[#D8C7B2] bg-[#FAF8F5] shadow-[0_20px_50px_rgba(55,37,22,0.18)] overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6DAC9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E7F0E2] border border-[#89A377] text-[#372516] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#0F4E77]" />
            </div>
            <div>
              <h2
                id="pre-export-title"
                className="font-editorial text-lg font-semibold text-[#372516]"
              >
                Pre-Export Print &amp; Overflow Check
              </h2>
              <p className="text-xs text-[#6B5544]">
                Verify A4 alignment, select export scope, and download PDF or MS Word (.doc) free.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B5544] hover:bg-[#EDE6DA] hover:text-[#372516] cursor-pointer"
            aria-label="Close Pre-Export Check"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Export Scope Selector */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#6B5544]">
              Export Scope
            </div>
            <div className="ef-subplate-gray grid grid-cols-3 gap-2 p-1.5">
              {(
                [
                  ['cv', 'CV Only'],
                  ['cover-letter', 'Cover Letter'],
                  ['both', 'Combined Both'],
                ] as const
              ).map(([scopeId, label]) => (
                <button
                  key={scopeId}
                  type="button"
                  onClick={() => onChangeScope(scopeId)}
                  className={`btn-tactile h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    exportScope === scopeId
                      ? 'bg-[#FBD271] text-[#372516] border-[#372516]/45'
                      : 'bg-[#FAF8F5] text-[#372516] border-[#C8BFB2] hover:bg-[#E7BD8B]/35'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Automated Quality & Overflow Checks */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#6B5544]">
                Readiness &amp; Overflow Audit
              </span>
              <span
                className={`text-xs font-bold ${
                  warningCount === 0 ? 'text-[#4A6439]' : 'text-[#8C5B15]'
                }`}
              >
                {warningCount === 0
                  ? 'All Checks Passed'
                  : `${warningCount} Item${warningCount > 1 ? 's' : ''} to Review`}
              </span>
            </div>

            <div className="space-y-2">
              {checks.map((check) => (
                <div
                  key={check.id}
                  className={`rounded-xl border px-3.5 py-3 flex items-start justify-between gap-3 ${
                    check.status === 'pass'
                      ? 'border-[#89A377] bg-[#E7F0E2]/70'
                      : 'border-[#E7BD8B] bg-[#FEF4D1]/80'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {check.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#4A6439] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#8C5B15] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#372516]">{check.label}</div>
                      <p className="text-xs text-[#5C4A3A] mt-0.5 leading-relaxed">
                        {check.detail}
                      </p>
                    </div>
                  </div>

                  {check.fixTypeHere && onJumpToNextTypeHere && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpToNextTypeHere(check.fixTypeHere!);
                      }}
                      className="btn-tactile shrink-0 rounded-lg border-[#C99B3B] bg-[#FBD271] px-2.5 py-1.5 text-[11px] font-bold text-[#372516] hover:bg-[#F5C553] cursor-pointer whitespace-nowrap"
                    >
                      Jump to [type here]
                    </button>
                  )}

                  {check.fixSmartFit && (
                    <button
                      type="button"
                      onClick={onEnableSmartFit}
                      className="btn-tactile shrink-0 inline-flex items-center gap-1 rounded-lg border-[#89A377] bg-[#E7F0E2] px-2.5 py-1.5 text-[11px] font-bold text-[#372516] hover:bg-[#dce8d5] cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3 text-[#0F4E77]" />
                      Enable Smart Fit
                    </button>
                  )}

                  {check.fixSection && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpToSection(check.fixSection!);
                      }}
                      className="btn-tactile shrink-0 rounded-lg border-[#D8C7B2] bg-[#FAF8F5] px-2.5 py-1.5 text-[11px] font-bold text-[#372516] hover:bg-white cursor-pointer whitespace-nowrap"
                    >
                      Fix Section
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Direct Download Actions (No Payment Gate) */}
          <div className="pt-2 border-t border-[#D6CEC2] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExportPDF}
                className="btn-tactile min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border-[#0A3552] bg-[#0F4E77] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0B3D5E] cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>Download PDF (A4 Print)</span>
              </button>

              {enableWordExport && (
                <button
                  type="button"
                  onClick={onExportWord}
                  className="btn-tactile min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border-[#372516]/40 bg-[#FBD271] px-4 py-2.5 text-sm font-bold text-[#372516] hover:bg-[#F5C452] cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-[#372516] shrink-0" />
                  <span>Download MS Word (.doc)</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#5C4A3A] text-center">
              Free with CareerCanvas — zero watermarks and no payment required.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
