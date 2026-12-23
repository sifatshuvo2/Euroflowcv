import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileDown,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CVState, ExportScope } from '../../types/cv';
import {
  TypeHereOccurrence,
  findTypeHereOccurrences,
} from '../../utils/typeHereTracker';
import {
  ExportConfigResponse,
  ExportOrderResponse,
  createExportOrder,
  fetchExportConfig,
  formatExportPrice,
  getExportOrderStatus,
  requestSignedDownloadToken,
  verifyAndConsumeDownloadToken,
} from '../../services/exportPaymentService';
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
  onVerifiedExportPDF: (orderId: string) => void;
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
  onVerifiedExportPDF,
  onExportWord,
  onClose,
}) => {
  const [config, setConfig] = useState<ExportConfigResponse | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [order, setOrder] = useState<ExportOrderResponse | null>(null);
  const [busyAction, setBusyAction] = useState<'create' | 'check' | 'download' | null>(null);
  const [flowError, setFlowError] = useState<string | null>(null);
  const [flowNotice, setFlowNotice] = useState<string | null>(null);
  const [tokenExpiry, setTokenExpiry] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setConfigError(null);
    setFlowError(null);
    setFlowNotice(null);
    fetchExportConfig()
      .then((data) => {
        if (active) setConfig(data);
      })
      .catch((err) => {
        if (active) {
          setConfigError(
            err instanceof Error ? err.message : 'Export verification server unavailable.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Reset order if user changes export scope so token matches selected scope
  useEffect(() => {
    setOrder(null);
    setTokenExpiry(null);
    setFlowError(null);
    setFlowNotice(null);
  }, [exportScope]);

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

  const handleCreateOrder = async () => {
    setBusyAction('create');
    setFlowError(null);
    setFlowNotice(null);
    try {
      const created = await createExportOrder({
        exportScope,
        cvTitle: state.personal.fullName.trim() || 'CareerCanvas CV',
        customerEmail: state.personal.email.trim() || undefined,
      });
      setOrder(created);
      setFlowNotice(
        created.webhookConfigured
          ? 'Order created. Complete payment with your provider, then check verification status.'
          : 'Order created and awaiting payment webhook verification. Configure PAYMENT_WEBHOOK_SECRET on the server to accept signed webhook events.'
      );
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : 'Failed to create export order.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCheckStatus = async () => {
    if (!order) return;
    setBusyAction('check');
    setFlowError(null);
    try {
      const latest = await getExportOrderStatus(order.orderId);
      setOrder(latest);
      if (latest.status === 'paid') {
        setFlowNotice('Payment verified by server webhook. Ready to issue signed download token.');
      } else if (latest.status === 'expired') {
        setFlowError('This order has expired. Please create a new export order.');
      } else {
        setFlowNotice('Still awaiting server-verified payment webhook confirmation.');
      }
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : 'Could not refresh order status.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadVerifiedPDF = async () => {
    if (!order || order.status !== 'paid') {
      setFlowError('PDF export unlocks only after server-verified webhook payment.');
      return;
    }
    setBusyAction('download');
    setFlowError(null);
    try {
      const minted = await requestSignedDownloadToken(order.orderId);
      setTokenExpiry(minted.expiresAt);
      const verified = await verifyAndConsumeDownloadToken(minted.token);
      if (!verified.valid) {
        setFlowError(verified.error || 'Signed download token could not be verified.');
        return;
      }
      onVerifiedExportPDF(order.orderId);
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : 'Could not authorize PDF export.');
    } finally {
      setBusyAction(null);
    }
  };

  const priceDisplay = config
    ? formatExportPrice(config.priceCents, config.currency)
    : order
    ? formatExportPrice(order.amountCents, order.currency)
    : '$2.00';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-export-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2B207E]/45 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          {
            '--plate-c1': '#D74043',
            '--plate-c2': '#6D428F',
            '--plate-c3': '#2B207E',
            '--plate-radius': '20px',
          } as React.CSSProperties
        }
        className="modal-rim-plate w-full max-w-xl my-auto max-h-[92vh]"
      >
        <div className="modal-rim-plate-inner">
        {/* Cohesive Crimson-Coral Header */}
        <div className="px-6 py-4 border-b border-white/15 bg-gradient-to-r from-[#D74043] via-[#BA3442] to-[#6D428F] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[11px] bg-white/18 border border-white/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2
                id="pre-export-title"
                className="font-editorial text-lg font-semibold text-white"
              >
                Pre-Export Check &amp; Verified PDF Download
              </h2>
              <p className="text-xs text-white/90">
                Audit A4 alignment and unlock print-ready PDF via webhook-verified order.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 inline-flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Close Pre-Export Check"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto workspace-scroll">
          {/* Export Scope Selector */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#544B7D]">
              Export Scope
            </div>
            <div className="ef-subplate-gray rounded-[14px] grid grid-cols-3 gap-1.5 p-1.5">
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
                  className={`h-9 rounded-[8px] text-xs font-bold cursor-pointer whitespace-nowrap ${
                    exportScope === scopeId ? 'btn-mb-lemon' : 'btn-mb-slate'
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
              <span className="text-xs font-bold uppercase tracking-wider text-[#544B7D]">
                Readiness &amp; Overflow Audit
              </span>
              <span
                className={`text-xs font-bold ${
                  warningCount === 0 ? 'text-[#6D428F]' : 'text-[#734A22]'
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
                      ? 'border-[#96AB86] bg-[#F2F6EC]'
                      : 'border-[#C7B7DC] bg-[#FAF3E8]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {check.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#6D428F] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#734A22] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#2B207E]">{check.label}</div>
                      <p className="text-xs text-[#544B7D] mt-0.5 leading-relaxed">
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
                      className="btn-mb-lemon shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      Jump to [type here]
                    </button>
                  )}

                  {check.fixSmartFit && (
                    <button
                      type="button"
                      onClick={onEnableSmartFit}
                      className="btn-mb-matcha shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3 text-[#6D428F]" />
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
                      className="btn-mb-slate shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      Fix Section
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Server / Webhook-Verified Export Order (No built-in wallet) */}
          <div className="pt-3 border-t border-[var(--border-warm)] space-y-3">
            <div className="rounded-xl border border-[var(--border-warm)] bg-[#FFFFFF] p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B207E]">
                    <Lock className="w-3.5 h-3.5 text-[#6D428F]" />
                    <span>Verified PDF Export Pass</span>
                  </div>
                  <p className="text-[11px] text-[#544B7D] mt-0.5 leading-relaxed">
                    Unlocks print-exact A4 PDF export using a server/webhook-verified order and a 5-minute single-use signed download token.
                  </p>
                </div>
                <span className="font-mono-tabular text-sm font-bold text-[#2B207E] shrink-0">
                  {priceDisplay}
                </span>
              </div>

              {configError && (
                <div className="rounded-lg border border-[#C98B8B] bg-[#FAF0F0] px-3 py-2 text-xs text-[#6E1F1F]">
                  {configError}
                </div>
              )}

              {config && !config.webhookConfigured && (
                <div className="rounded-lg border border-[#C7B7DC] bg-[#FAF3E8] px-3 py-2 text-[11px] text-[#544B7D] leading-relaxed">
                  Payment webhook secret (<code className="font-mono-tabular text-[#2B207E]">PAYMENT_WEBHOOK_SECRET</code>) is not yet configured on the server. Orders can be created, and PDF downloads will unlock automatically once signed webhooks verify payment.
                </div>
              )}

              {order && (
                <div className="rounded-lg border border-[var(--border-warm)] bg-[#FCFBF5] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-[#544B7D] font-medium">Order: </span>
                    <code className="font-mono-tabular font-bold text-[#2B207E]">
                      {order.orderId}
                    </code>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                      order.status === 'paid'
                        ? 'bg-[#F2ECF8] border-[#6D428F] text-[#2B207E]'
                        : order.status === 'expired'
                        ? 'bg-[#FAF0F0] border-[#C98B8B] text-[#6E1F1F]'
                        : 'bg-[#FFFFFF] border-[#C7B7DC] text-[#544B7D]'
                    }`}
                  >
                    {order.status === 'paid' ? (
                      <CheckCircle2 className="w-3 h-3 text-[#6D428F]" />
                    ) : (
                      <Clock className="w-3 h-3 text-[#734A22]" />
                    )}
                    {order.status === 'paid'
                      ? 'Verified Paid'
                      : order.status === 'expired'
                      ? 'Expired'
                      : 'Awaiting Webhook'}
                  </span>
                </div>
              )}

              {flowNotice && (
                <p className="text-[11px] text-[#544B7D] leading-relaxed">{flowNotice}</p>
              )}

              {flowError && (
                <div className="rounded-lg border border-[#C98B8B] bg-[#FAF0F0] px-3 py-2 text-xs text-[#6E1F1F]">
                  {flowError}
                </div>
              )}

              {tokenExpiry && (
                <p className="text-[11px] text-[#6D428F] font-medium">
                  Signed single-use download token verified (expires{' '}
                  {new Date(tokenExpiry).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  ).
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {!order || order.status === 'expired' ? (
                  <button
                    type="button"
                    disabled={busyAction !== null || Boolean(configError)}
                    onClick={handleCreateOrder}
                    className="btn-mb-sea min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-55"
                  >
                    {busyAction === 'create' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 shrink-0" />
                    )}
                    <span>Create Export Order ({priceDisplay})</span>
                  </button>
                ) : order.status === 'pending' ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleCheckStatus}
                    className="btn-mb-matcha min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-55"
                  >
                    {busyAction === 'check' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <RefreshCw className="w-4 h-4 shrink-0" />
                    )}
                    <span>Verify Payment Status</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleDownloadVerifiedPDF}
                    className="btn-mb-sea min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-55"
                  >
                    {busyAction === 'download' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Printer className="w-4 h-4 shrink-0" />
                    )}
                    <span>Download PDF (Signed Token)</span>
                  </button>
                )}

                {enableWordExport && (
                  <button
                    type="button"
                    onClick={onExportWord}
                    className="btn-mb-slate min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-[#2B207E] shrink-0" />
                    <span>Download MS Word (.doc)</span>
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-[#544B7D] text-center">
              Drafts remain saved locally in your browser. No wallet or stored balance is required.
            </p>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
