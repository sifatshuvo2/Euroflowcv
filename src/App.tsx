import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Eye,
  FileEdit,
  FileText,
  FolderOpen,
  LayoutTemplate,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Maximize2,
  Printer,
  Save,
  Settings,
  Shield,
  SlidersHorizontal,
  User,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { TypewriterBrandWordmark } from './components/brand/TypewriterBrandWordmark';
import {
  CVSnapshot,
  CVState,
  ExportScope,
  OCRExtractedData,
  SocialAutoPlacePayload,
  TEMPLATE_CATALOG,
  TemplateId,
} from './types/cv';
import {
  AutoRecoverySnapshot,
  applyOCRData,
  applyRolePreset,
  applySocialAutoPlace,
  clearAutoRecoveryDraft,
  createEmptyState,
  createId,
  createSampleState,
  createStarterBlankState,
  deleteSnapshot,
  exportJSON,
  exportStandaloneCVHtml,
  importJSON,
  loadAutoRecoveryDraft,
  loadSnapshots,
  loadState,
  normalizeCVState,
  saveAutoRecoveryDraft,
  saveSnapshot,
  saveState,
} from './store/cvState';
import {
  AuthUser,
  SavedCVRecord,
  deleteUserCV,
  duplicateUserCV,
  getInitialSessionUser,
  loadUserCVs,
  renameUserCV,
  signOutAccount,
  upsertUserCV,
} from './services/localAuth';
import {
  AdminProfileDefaults,
  AdminSession,
  AdminSystemSettings,
  applyPaletteTokensToDocument,
  getActiveAdminSession,
  loadAdminSystemSettings,
} from './services/adminService';
import { exportWordDoc } from './utils/wordExport';
import { ParsedCVImportResult } from './utils/cvFileParser';
import { buildLightZonesFromAccent } from './utils/colorContrast';
import { buildCVWithJobCategory } from './utils/roleSuggestions';
import {
  TypeHereOccurrence,
  findTypeHereOccurrences,
  focusNextTypeHereInput,
} from './utils/typeHereTracker';
import { EditorSectionId, FormEditor } from './components/editor/FormEditor';
import { AISuggestPanel } from './components/editor/AISuggestPanel';
import { CoverLetterEditor } from './components/editor/CoverLetterEditor';
import {
  BackupPanel,
  DesignPanel,
  SectionsPanel,
} from './components/editor/DesignAndSectionsPanel';
import { CVPreviewRenderer } from './components/preview/CVPreviewRenderer';
import { CoverLetterPreviewRenderer } from './components/preview/CoverLetterPreviewRenderer';
import { FrontShowcase } from './components/front/FrontShowcase';
import { AdminPanelModal } from './components/modals/AdminPanelModal';
import { AuthModal } from './components/modals/AuthModal';
import { DocumentScannerModal } from './components/modals/DocumentScannerModal';
import { MyResumesModal } from './components/modals/MyResumesModal';
import { OptionsDrawer, ZoomOption } from './components/modals/OptionsDrawer';
import { PreExportCheckModal } from './components/modals/PreExportCheckModal';
import { PrintPreviewModal } from './components/modals/PrintPreviewModal';
import { SocialAutoPlaceModal } from './components/modals/SocialAutoPlaceModal';
import { TemplatePickerModal } from './components/modals/TemplatePickerModal';
import { UploadFlowModal } from './components/modals/UploadFlowModal';
import { JobCategorySelection } from './components/modals/JobCategoryDrawer';
import { analyzeCV } from './utils/aiSuggestEngine';

type WorkspaceTab = 'home' | 'content' | 'cover-letter' | 'templates' | 'ai' | 'backup';
type DesignSubTab = 'gallery' | 'sections';
type MobilePane = 'edit-ai' | 'design' | 'preview';
type PreviewDocumentMode = ExportScope;
type ZoomMode = ZoomOption;

const A4_WIDTH_PX = 794; // 210mm at 96 DPI
const A4_HEIGHT_PX = 1123; // 297mm at 96 DPI
const MAX_HISTORY = 40;

declare global {
  interface Window {
    careercanvas?: {
      loadState: typeof loadState;
      saveState: typeof saveState;
      exportJSON: typeof exportJSON;
      importJSON: typeof importJSON;
      exportWordDoc: typeof exportWordDoc;
      exportPDF: () => void;
      renderCV: () => void;
      renderTemplateGallery: () => void;
    };
  }
}

export default function App() {
  const [cvState, setCvStateRaw] = useState<CVState>(() => loadState());
  const [historyPast, setHistoryPast] = useState<CVState[]>([]);
  const [historyFuture, setHistoryFuture] = useState<CVState[]>([]);
  const lastHistoryPushRef = useRef<number>(0);

  // Auth & Multi-CV Dashboard state
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getInitialSessionUser());
  const [savedCVs, setSavedCVs] = useState<SavedCVRecord[]>(() => {
    const initialUser = getInitialSessionUser();
    return initialUser ? loadUserCVs(initialUser.id) : [];
  });
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signin');
  const [authGateReason, setAuthGateReason] = useState<string | null>(null);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isMyResumesOpen, setIsMyResumesOpen] = useState(false);
  const pendingGatedActionRef = useRef<((user: AuthUser) => void) | null>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [snapshots, setSnapshots] = useState<CVSnapshot[]>(() => loadSnapshots());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('content');
  const [isPreviewExpanded, setIsPreviewExpanded] = useState<boolean>(false);
  const [designSubTab, setDesignSubTab] = useState<DesignSubTab>('gallery');
  const [activeFormSection, setActiveFormSection] = useState<EditorSectionId>('personal');
  const [mobilePane, setMobilePane] = useState<MobilePane>('edit-ai');
  const [previewMode, setPreviewMode] = useState<PreviewDocumentMode>('cv');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [showPageGuides, setShowPageGuides] = useState<boolean>(true);
  const [autoScale, setAutoScale] = useState<number>(0.78);
  const [smartTightenLevel, setSmartTightenLevel] = useState<0 | 1 | 2 | 3>(0);
  const [lastSavedTime, setLastSavedTime] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [isPreExportOpen, setIsPreExportOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isOptionsDrawerOpen, setIsOptionsDrawerOpen] = useState(false);
  const [selectedJobCategory, setSelectedJobCategory] = useState<string>('');
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [smartBreakCount, setSmartBreakCount] = useState(0);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  // Isolated Main Admin state (strictly separate from regular users)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    getActiveAdminSession()
  );
  const [adminSettings, setAdminSettings] = useState<AdminSystemSettings>(() =>
    loadAdminSystemSettings()
  );
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Sync Master Admin 5-color palette tokens into document CSS variables
  useEffect(() => {
    applyPaletteTokensToDocument(adminSettings);
  }, [adminSettings]);

  // Auto-Recovery Snapshot (Local browser storage)
  const [recoveryPrompt, setRecoveryPrompt] = useState<AutoRecoverySnapshot | null>(() => {
    const found = loadAutoRecoveryDraft();
    return found ? found : null;
  });
  const hasEditedRef = useRef(false);

  const previewViewportRef = useRef<HTMLDivElement>(null);
  const sheetMeasureRef = useRef<HTMLDivElement>(null);
  const [sheetHeightPx, setSheetHeightPx] = useState<number>(A4_HEIGHT_PX);

  const aiSummary = useMemo(() => analyzeCV(cvState), [cvState]);
  const typeHereOccurrences = useMemo(() => findTypeHereOccurrences(cvState), [cvState]);

  const activeTemplateMeta = useMemo(
    () =>
      TEMPLATE_CATALOG.find((t) => t.id === cvState.settings.template) ?? TEMPLATE_CATALOG[0],
    [cvState.settings.template]
  );

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
  }, []);

  // Expose clean state/storage & export helpers for DevTools inspection
  useEffect(() => {
    window.careercanvas = {
      loadState,
      saveState,
      exportJSON,
      importJSON,
      exportWordDoc,
      exportPDF: () => {
        setIsPreExportOpen(true);
      },
      renderCV: () => {
        setActiveTab('content');
        setMobilePane('preview');
      },
      renderTemplateGallery: () => {
        setIsTemplateModalOpen(true);
      },
    };
    return () => {
      delete window.careercanvas;
    };
  }, []);

  // Close account dropdown on outside click
  useEffect(() => {
    if (!isAccountMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [isAccountMenuOpen]);

  /**
   * Guest Mode Gatekeeping (Account Gate ONLY — ZERO Payment Block):
   * Guests can freely edit, auto-fill, scan, switch templates, and preview.
   * Saving to account or exporting/downloading triggers Sign In / Sign Up while
   * preserving the entire draft and auto-completing the action right after login.
   */
  const requireAuthOrRun = useCallback(
    (reasonLabel: string, action: (user: AuthUser) => void, bypassWhenGuestAllowed = false) => {
      if (authUser) {
        action(authUser);
        return;
      }
      if (bypassWhenGuestAllowed && !adminSettings.requireAccountForExport) {
        action({
          id: 'guest',
          email: 'guest@local',
          fullName: 'Guest User',
          provider: 'email',
          createdAt: new Date().toISOString(),
        });
        return;
      }
      pendingGatedActionRef.current = action;
      setAuthGateReason(reasonLabel);
      setAuthInitialMode('signup');
      setIsAuthModalOpen(true);
    },
    [authUser, adminSettings.requireAccountForExport]
  );

  const openAuthDialog = (mode: 'signin' | 'signup') => {
    pendingGatedActionRef.current = null;
    setAuthGateReason(null);
    setAuthInitialMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleAuthenticated = (user: AuthUser) => {
    setAuthUser(user);
    const list = loadUserCVs(user.id);
    setSavedCVs(list);
    setIsAuthModalOpen(false);
    setAuthGateReason(null);

    const pending = pendingGatedActionRef.current;
    pendingGatedActionRef.current = null;
    if (pending) {
      showToast(`Signed in as ${user.fullName}. Completing your action...`);
      window.setTimeout(() => pending(user), 120);
    } else {
      showToast(`Welcome, ${user.fullName}! Your account session is active.`);
    }
  };

  const handleSignOut = () => {
    signOutAccount();
    setAuthUser(null);
    setSavedCVs([]);
    setActiveRecordId(null);
    setIsAccountMenuOpen(false);
    showToast('Signed out. You can continue editing in Guest Mode.');
  };

  /**
   * History-aware state setter with 750ms coalescing for continuous typing
   * so Undo/Redo steps feel natural and predictable.
   */
  const updateCVState = useCallback(
    (nextOrUpdater: CVState | ((prev: CVState) => CVState), forceHistoryPush = false) => {
      setCvStateRaw((prev) => {
        const next =
          typeof nextOrUpdater === 'function'
            ? (nextOrUpdater as (p: CVState) => CVState)(prev)
            : nextOrUpdater;
        if (next === prev) return prev;

        const now = Date.now();
        if (forceHistoryPush || now - lastHistoryPushRef.current > 750) {
          setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), prev]);
          lastHistoryPushRef.current = now;
        }
        setHistoryFuture([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setCvStateRaw((current) => {
        setHistoryFuture((future) => [current, ...future.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setCvStateRaw((current) => {
        setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), current]);
        return next;
      });
      return future.slice(1);
    });
  }, []);

  // Global keyboard shortcuts for Undo/Redo when not focused inside a text input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTextField) return;

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.key.toLowerCase() === 'z' && e.shiftKey) ||
        e.key.toLowerCase() === 'y'
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Auto-save working draft cleanly to browser localStorage & Auto-Recovery Snapshot
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const iso = saveState(cvState);
      setLastSavedTime(
        new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      if (hasEditedRef.current) {
        saveAutoRecoveryDraft(cvState);
      }
      hasEditedRef.current = true;
    }, 320);
    return () => window.clearTimeout(timer);
  }, [cvState]);

  // Reset Smart Layout tightening whenever CV content or typography settings change
  useEffect(() => {
    setSmartTightenLevel(0);
  }, [cvState]);

  // Measure preview viewport width to compute crisp A4 Fit scale
  useEffect(() => {
    if (activeTab === 'home') return;
    const el = previewViewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth - 40;
      if (available <= 0) return;
      const computed = Math.min(1, Math.max(0.36, available / A4_WIDTH_PX));
      setAutoScale(Number(computed.toFixed(3)));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobilePane, activeTab]);

  // Keep refs fresh for popstate & fullscreenchange listeners without re-subscribing
  const isPrintPreviewOpenRef = useRef(isPrintPreviewOpen);
  isPrintPreviewOpenRef.current = isPrintPreviewOpen;
  const inlinePreviewActiveRef = useRef(false);
  const pushedInlineHistoryRef = useRef(false);
  const inlineWasFullscreenRef = useRef(false);

  const isInlinePreviewVisible =
    activeTab !== 'home' && (isPreviewExpanded || mobilePane === 'preview');
  inlinePreviewActiveRef.current = isInlinePreviewVisible;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPrintPreviewOpen) return;

    if (isInlinePreviewVisible) {
      inlineWasFullscreenRef.current = Boolean(
        document.fullscreenElement ||
          (document as Document & { webkitFullscreenElement?: Element | null })
            .webkitFullscreenElement
      );
      if (
        !isPrintPreviewOpenRef.current &&
        window.history.state?.careerCanvasOverlay !== 'inline-preview' &&
        window.history.state?.careerCanvasOverlay !== 'print-preview'
      ) {
        window.history.pushState(
          { ...(window.history.state || {}), careerCanvasOverlay: 'inline-preview' },
          ''
        );
        pushedInlineHistoryRef.current = true;
      }
    } else if (
      pushedInlineHistoryRef.current &&
      window.history.state?.careerCanvasOverlay === 'inline-preview'
    ) {
      pushedInlineHistoryRef.current = false;
      window.history.back();
    }
  }, [isInlinePreviewVisible, isPrintPreviewOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = (event: PopStateEvent) => {
      if (isPrintPreviewOpenRef.current) return;
      if (!inlinePreviewActiveRef.current) return;
      if (event.state?.careerCanvasOverlay === 'inline-preview') return;
      if (event.state?.careerCanvasOverlay === 'print-preview') return;
      pushedInlineHistoryRef.current = false;
      inlineWasFullscreenRef.current = false;
      setIsPreviewExpanded(false);
      setMobilePane('edit-ai');
    };

    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement || null;
      if (fsEl) {
        inlineWasFullscreenRef.current = true;
        return;
      }
      if (!isPrintPreviewOpenRef.current && inlineWasFullscreenRef.current && inlinePreviewActiveRef.current) {
        inlineWasFullscreenRef.current = false;
        setIsPreviewExpanded(false);
        setMobilePane('edit-ai');
        if (
          pushedInlineHistoryRef.current &&
          window.history.state?.careerCanvasOverlay === 'inline-preview'
        ) {
          pushedInlineHistoryRef.current = false;
          window.history.back();
        }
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
  }, []);

  // Measure actual rendered A4 sheet height & run Smart Layout progressive single-page fit
  useEffect(() => {
    if (activeTab === 'home') return;
    const el = sheetMeasureRef.current;
    if (!el) return;

    const evaluateHeight = () => {
      const measured = el.offsetHeight;
      if (measured <= 0) return;
      setSheetHeightPx(measured);

      if (
        previewMode === 'cv' &&
        cvState.settings.smartLayout &&
        measured > A4_HEIGHT_PX + 6 &&
        measured <= A4_HEIGHT_PX * 1.28 &&
        smartTightenLevel < 3
      ) {
        setSmartTightenLevel((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : prev));
      }
    };

    evaluateHeight();
    const observer = new ResizeObserver(evaluateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [cvState.settings.smartLayout, smartTightenLevel, previewMode, activeTab]);

  const effectiveScale = zoomMode === 'fit' ? autoScale : zoomMode;
  const estimatedPages = Math.max(1, Math.ceil((sheetHeightPx - 8) / A4_HEIGHT_PX));

  const pageBreakPositions = useMemo(() => {
    const breaks: number[] = [];
    let y = A4_HEIGHT_PX;
    while (y < sheetHeightPx - 12) {
      breaks.push(y);
      y += A4_HEIGHT_PX;
    }
    return breaks;
  }, [sheetHeightPx]);

  // --- GATED SAVE & EXPORT ACTIONS (ACCOUNT GATE ONLY — NO PAYMENT BLOCK) ---
  const handleSaveCVToAccount = (customTitle?: string) => {
    requireAuthOrRun('Save CV to My Resumes', (user) => {
      const fallbackTitle =
        customTitle?.trim() ||
        [cvState.personal.fullName.trim(), cvState.personal.jobTitle.trim()]
          .filter(Boolean)
          .join(' — ') ||
        `Resume ${new Date().toLocaleDateString()}`;
      const result = upsertUserCV(
        user.id,
        cvState,
        activeRecordId ?? undefined,
        fallbackTitle
      );
      setSavedCVs(result.all);
      setActiveRecordId(result.record.id);
      showToast(`Saved "${result.record.title}" locally to My Resumes.`);
    });
  };

  const handleOpenMyResumes = () => {
    setIsAccountMenuOpen(false);
    requireAuthOrRun('Open My Resumes', (user) => {
      setSavedCVs(loadUserCVs(user.id));
      setIsMyResumesOpen(true);
    });
  };

  const handlePrintPDF = () => {
    setIsPrintPreviewOpen(false);
    setIsPreExportOpen(true);
  };

  const executeVerifiedPrint = (orderId: string) => {
    setIsPreExportOpen(false);
    showToast(`Export verified for order ${orderId}. Opening print dialog.`);
    window.setTimeout(() => window.print(), 80);
  };

  const handleExportWordDoc = () => {
    requireAuthOrRun(
      'Download MS Word (.doc)',
      () => {
        setIsPreExportOpen(false);
        const fileName = exportWordDoc(cvState, previewMode);
        showToast(`Downloaded MS Word file: ${fileName}`);
      },
      true
    );
  };

  const handleExportJSON = () => {
    requireAuthOrRun(
      'Export JSON Backup',
      () => {
        exportJSON(cvState);
        showToast('JSON backup downloaded.');
      },
      true
    );
  };

  const handleExportHTML = () => {
    requireAuthOrRun(
      'Download Standalone Printable HTML',
      () => {
        exportStandaloneCVHtml(cvState);
        showToast('Standalone HTML CV downloaded.');
      },
      true
    );
  };

  const handleRestoreAutoRecovery = () => {
    if (!recoveryPrompt) return;
    updateCVState(recoveryPrompt.state, true);
    setRecoveryPrompt(null);
    showToast(`Restored last auto-recovery draft (${recoveryPrompt.candidateName}).`);
  };

  const handleDismissAutoRecovery = () => {
    setRecoveryPrompt(null);
  };

  // --- MULTI-CV DASHBOARD HANDLERS ---
  const handleCreateNewCV = () => {
    const fresh = createEmptyState();
    updateCVState(fresh, true);
    setActiveRecordId(null);
    setIsMyResumesOpen(false);
    setActiveTab('content');
    setMobilePane('edit-ai');
    showToast('Started a fresh blank CV.');
  };

  const handleSwitchResume = (record: SavedCVRecord) => {
    updateCVState(record.state, true);
    setActiveRecordId(record.id);
    setIsMyResumesOpen(false);
    setActiveTab('content');
    showToast(`Switched to "${record.title}".`);
  };

  const handleDuplicateResume = (recordId: string) => {
    if (!authUser) return;
    const updated = duplicateUserCV(authUser.id, recordId);
    setSavedCVs(updated);
    showToast('Duplicated resume.');
  };

  const handleRenameResume = (recordId: string, newTitle: string) => {
    if (!authUser) return;
    const updated = renameUserCV(authUser.id, recordId, newTitle);
    setSavedCVs(updated);
    showToast(`Renamed resume to "${newTitle}".`);
  };

  const handleDeleteResume = (recordId: string) => {
    if (!authUser) return;
    const updated = deleteUserCV(authUser.id, recordId);
    setSavedCVs(updated);
    if (activeRecordId === recordId) setActiveRecordId(null);
    showToast('Removed saved resume.');
  };

  // --- TEMPLATE, COLOR, PRESET & SCANNER HANDLERS ---
  const handleSelectTemplate = (templateId: TemplateId, enterEditor = false) => {
    updateCVState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, template: templateId },
      }),
      true
    );
    const meta = TEMPLATE_CATALOG.find((t) => t.id === templateId);
    if (enterEditor) {
      setActiveTab('content');
      setMobilePane('edit-ai');
      setPreviewMode('cv');
    }
    if (meta) {
      showToast(`Applied ${meta.uppercaseTitle} template — all CV data preserved.`);
    }
  };

  const handleSelectJobCategory = (selection: JobCategorySelection) => {
    setSelectedJobCategory(selection.label);
    updateCVState((prev) => {
      const updated = applyRolePreset(prev, selection.rolePresetId);
      return buildCVWithJobCategory(updated, selection, createId);
    }, true);
    setActiveTab('content');
    setMobilePane('edit-ai');
    setPreviewMode('cv');
    showToast(`Applied "${selection.label}" — Summary, Skills & Experience auto-filled.`);
  };

  const handleApplyUploadedPhoto = (dataUrl: string) => {
    updateCVState(
      (prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          photoDataUrl: dataUrl,
          photoRemoved: false,
          hidePhoto: false,
        },
      }),
      true
    );
    setActiveTab('content');
    setActiveFormSection('personal');
    setMobilePane('preview');
    showToast('Uploaded image applied as your CV profile photo.');
  };

  const handleChangeAccent = (hex: string) => {
    const zones = buildLightZonesFromAccent(hex);
    updateCVState(
      (prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          accentColor: zones.primary,
          colorZones: zones,
        },
      }),
      true
    );
  };

  const handleToggleForceBreak = useCallback(
    (entryId: string) => {
      let moved = false;
      updateCVState((prev) => {
        const existing = prev.settings.pageBreakBeforeIds ?? [];
        const has = existing.includes(entryId);
        moved = !has;
        const nextIds = has
          ? existing.filter((id) => id !== entryId)
          : [...existing, entryId];
        return {
          ...prev,
          settings: {
            ...prev.settings,
            pageBreakBeforeIds: nextIds,
          },
        };
      }, true);
      showToast(
        moved
          ? 'Smart Page Break applied — entry moves cleanly to the next A4 page.'
          : 'Smart Page Break removed from entry.'
      );
    },
    [updateCVState, showToast]
  );

  const handleApplyOCR = (extracted: OCRExtractedData) => {
    updateCVState((prev) => applyOCRData(prev, extracted), true);
    setActiveTab('content');
    setActiveFormSection('personal');
    setMobilePane('edit-ai');
    showToast('Verified NID / Passport details auto-filled into your CV.');
  };

  const handleApplyImportedCV = (
    parsed: ParsedCVImportResult,
    targetTemplate: TemplateId,
    strategy: 'replace' | 'merge'
  ) => {
    updateCVState((prev) => {
      if (parsed.fullJsonState && strategy === 'replace') {
        return {
          ...parsed.fullJsonState,
          settings: {
            ...parsed.fullJsonState.settings,
            template: targetTemplate,
          },
        };
      }
      const nextPersonal = {
        ...prev.personal,
        fullName: parsed.fullName || prev.personal.fullName,
        jobTitle: parsed.jobTitle || prev.personal.jobTitle,
        email: parsed.email || prev.personal.email,
        phone: parsed.phone || prev.personal.phone,
        city: parsed.city || prev.personal.city,
        country: parsed.country || prev.personal.country,
        linkedin: parsed.linkedin || prev.personal.linkedin,
        github: parsed.github || prev.personal.github,
        website: parsed.website || prev.personal.website,
      };
      const nextSummary =
        strategy === 'replace'
          ? parsed.summary || prev.summary
          : prev.summary.trim()
          ? prev.summary
          : parsed.summary;
      const nextExperience =
        parsed.experience.length > 0
          ? strategy === 'replace'
            ? parsed.experience
            : [...parsed.experience, ...prev.experience]
          : prev.experience;
      const nextEducation =
        parsed.education.length > 0
          ? strategy === 'replace'
            ? parsed.education
            : [...parsed.education, ...prev.education]
          : prev.education;
      const nextSkills =
        parsed.skills.length > 0
          ? strategy === 'replace'
            ? parsed.skills
            : [
                ...prev.skills,
                ...parsed.skills.filter(
                  (ns) =>
                    !prev.skills.some(
                      (os) => os.name.toLowerCase() === ns.name.toLowerCase()
                    )
                ),
              ]
          : prev.skills;
      const nextMotherTongues =
        parsed.motherTongues || prev.languages.motherTongues;
      const nextForeignLanguages =
        parsed.foreignLanguages.length > 0
          ? strategy === 'replace'
            ? parsed.foreignLanguages
            : [...prev.languages.foreignLanguages, ...parsed.foreignLanguages]
          : prev.languages.foreignLanguages;

      return {
        ...prev,
        personal: nextPersonal,
        summary: nextSummary,
        experience: nextExperience,
        education: nextEducation,
        skills: nextSkills,
        languages: {
          motherTongues: nextMotherTongues,
          foreignLanguages: nextForeignLanguages,
        },
        settings: {
          ...prev.settings,
          template: targetTemplate,
        },
      };
    }, true);

    setActiveTab('content');
    setPreviewMode('cv');
    setMobilePane('preview');
    const tplName =
      TEMPLATE_CATALOG.find((t) => t.id === targetTemplate)?.uppercaseTitle ??
      'selected template';
    showToast(`Imported ${parsed.sourceFormat} CV and rendered immediately in ${tplName}.`);
  };

  const handleApplySocialAutoPlace = (
    payload: SocialAutoPlacePayload,
    strategy: 'merge' | 'replace'
  ) => {
    updateCVState((prev) => applySocialAutoPlace(prev, payload, strategy), true);
    setActiveTab('content');
    setActiveFormSection('personal');
    setMobilePane('edit-ai');
    showToast(
      strategy === 'merge'
        ? 'Social & LinkedIn details safely merged into your CV.'
        : 'Selected sections updated from Social & LinkedIn profile.'
    );
  };

  const handleSaveSnapshot = (label?: string) => {
    const next = saveSnapshot(cvState, label);
    setSnapshots(next);
    showToast('Snapshot saved locally.');
  };

  const handleRestoreSnapshot = (snap: CVSnapshot) => {
    updateCVState(snap.state, true);
    showToast(`Restored "${snap.label}".`);
  };

  const handleDeleteSnapshot = (id: string) => {
    setSnapshots(deleteSnapshot(id));
    showToast('Snapshot removed.');
  };

  const handleImportJSON = async (file: File) => {
    try {
      const restored = await importJSON(file);
      updateCVState(restored, true);
      showToast('CV restored from JSON backup.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to import JSON file.',
        'error'
      );
    }
  };

  const handleLoadSample = () => {
    const sample = createSampleState();
    updateCVState(
      (prev) => ({
        ...sample,
        settings: {
          ...sample.settings,
          template: prev.settings.template,
          accentColor: prev.settings.accentColor,
          colorZones: prev.settings.colorZones,
        },
      }),
      true
    );
    showToast('Loaded Creator Sample (Shikkat Hossain Shuvo — SANAF CREATIVE).');
  };

  const handleClearSampleToStarter = () => {
    const starter = createStarterBlankState();
    updateCVState(
      (prev) => ({
        ...starter,
        settings: {
          ...starter.settings,
          template: prev.settings.template,
          accentColor: prev.settings.accentColor,
          colorZones: prev.settings.colorZones,
        },
      }),
      true
    );
    setActiveTab('content');
    setActiveFormSection('personal');
    setMobilePane('edit-ai');
    setShowClearConfirm(false);
    showToast('Cleared sample — use "Jump to Next [type here]" to fill your details.');
  };

  const handleConfirmClearAll = () => {
    const empty = createEmptyState();
    updateCVState(
      (prev) => ({
        ...empty,
        settings: {
          ...empty.settings,
          template: prev.settings.template,
          accentColor: prev.settings.accentColor,
          colorZones: prev.settings.colorZones,
        },
      }),
      true
    );
    setShowClearConfirm(false);
    showToast('All fields cleared.');
  };

  const handleJumpToSection = (section: EditorSectionId) => {
    setActiveFormSection(section);
    setActiveTab('content');
    setMobilePane('edit-ai');
  };

  const handleJumpToNextTypeHere = useCallback(
    (occurrence?: TypeHereOccurrence) => {
      const target = occurrence ?? typeHereOccurrences[0];
      if (!target) {
        showToast('All [type here] placeholders have been replaced!');
        return;
      }
      if (target.targetTab === 'cover-letter') {
        setActiveTab('cover-letter');
      } else {
        setActiveTab('content');
        if (target.section !== 'cover-letter') {
          setActiveFormSection(target.section);
        }
      }
      setMobilePane('edit-ai');
      window.setTimeout(() => {
        focusNextTypeHereInput(target.token);
      }, 130);
      showToast(`Jumped to ${target.fieldLabel} (${target.token})`);
    },
    [typeHereOccurrences, showToast]
  );

  const handleTopTabClick = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (tab === 'cover-letter' && previewMode === 'cv') {
      setPreviewMode('cover-letter');
    } else if (tab === 'content' && previewMode === 'cover-letter') {
      setPreviewMode('cv');
    }
    if (tab === 'templates') {
      setMobilePane('design');
    } else if (tab !== 'home') {
      setMobilePane('edit-ai');
    }
  };

  const handleMobileSwitch = (pane: MobilePane) => {
    setMobilePane(pane);
    if (pane === 'design' && activeTab !== 'templates') {
      setActiveTab('templates');
    } else if (pane === 'edit-ai' && (activeTab === 'templates' || activeTab === 'home')) {
      setActiveTab('content');
    }
  };

  const topNavItems: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'home', label: 'Templates' },
    { id: 'content', label: 'CV Editor' },
    { id: 'cover-letter', label: 'Cover Letter' },
    { id: 'templates', label: 'Design & Order' },
    { id: 'ai', label: 'AI Suggest' },
  ];

  const isFrontView = activeTab === 'home';

  const userInitials = authUser
    ? authUser.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'U'
    : '';

  return (
    <>
      {/* =================================================================
          INTERACTIVE WORKSPACE SHELL (80% CLEAN GRAY CANVAS, HIDDEN ON PRINT)
          ================================================================= */}
      <div className="no-print min-h-screen lg:h-screen w-full max-w-full overflow-x-hidden flex flex-col ef-workspace pb-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        {/* GLOBAL FROSTED LIGHT-OLIVE HEADER */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 shrink-0 olive-header-glass">
          <div className="h-full w-full max-w-[1720px] mx-auto px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
            {/* Left Zone: CareerCanvas Typewriter Brand Box with continuous moving rim-light */}
            <button
              type="button"
              onClick={() => {
                setIsPreviewExpanded(false);
                setActiveTab('content');
                setMobilePane('edit-ai');
              }}
              className="brand-rim-wrap whitespace-nowrap shrink-0 cursor-pointer group"
              title="CareerCanvas"
            >
              <span className="brand-rim-inner">
                <TypewriterBrandWordmark
                  firstLetter={adminSettings.brand.firstLetter}
                  firstLetterColor={
                    !adminSettings.brand.firstLetterColor ||
                    ['#38BDF8', '#0F4E77'].includes(
                      adminSettings.brand.firstLetterColor.toUpperCase()
                    )
                      ? '#2B207E'
                      : adminSettings.brand.firstLetterColor
                  }
                  middleText={adminSettings.brand.middleText}
                  secondLetter={adminSettings.brand.secondLetter}
                  secondLetterColor={
                    !adminSettings.brand.secondLetterColor ||
                    ['#89A377', '#E7BD8B'].includes(
                      adminSettings.brand.secondLetterColor.toUpperCase()
                    )
                      ? '#D74043'
                      : adminSettings.brand.secondLetterColor
                  }
                  endText={adminSettings.brand.endText}
                />
              </span>
            </button>

            {/* Center Zone: Desktop 3-Mode Segmented Switcher */}
            <nav
              aria-label="Workspace mode switcher"
              className="hidden lg:flex items-center gap-1.5 ef-subplate-gray p-1 rounded-[14px] shrink-0"
            >
              {(
                [
                  ['templates', 'Templates'],
                  ['draft', 'Draft Editor'],
                  ['preview', 'A4 Preview'],
                ] as const
              ).map(([mode, label]) => {
                const isActive =
                  (mode === 'draft' &&
                    !isFrontView &&
                    !isPreviewExpanded &&
                    (activeTab === 'content' ||
                      activeTab === 'cover-letter' ||
                      activeTab === 'ai' ||
                      activeTab === 'backup')) ||
                  (mode === 'templates' &&
                    !isPreviewExpanded &&
                    (activeTab === 'templates' || isFrontView)) ||
                  (mode === 'preview' && (isPreviewExpanded || isPrintPreviewOpen));
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (mode === 'draft') {
                        setIsPrintPreviewOpen(false);
                        setIsPreviewExpanded(false);
                        setActiveTab('content');
                      } else if (mode === 'templates') {
                        setIsPrintPreviewOpen(false);
                        setIsPreviewExpanded(false);
                        setDesignSubTab('gallery');
                        setActiveTab('templates');
                      } else {
                        setIsPrintPreviewOpen(false);
                        if (isFrontView) setActiveTab('content');
                        setIsPreviewExpanded((v) => !v);
                      }
                    }}
                    aria-pressed={isActive}
                    className={`h-8 px-4 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] hover:text-[#2B207E] hover:bg-white/45'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Right Zone: Gallery | Save Draft | Options | Admin | Avatar (Export PDF relocated to A4 Preview bar) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isPreviewExpanded) {
                    setIsPreviewExpanded(false);
                  } else if (isFrontView) {
                    setActiveTab('content');
                  } else {
                    setActiveTab('home');
                  }
                }}
                className="btn-mb-slate hidden xl:inline-flex h-9 px-3 items-center gap-1.5 rounded-[10px] text-xs font-semibold whitespace-nowrap cursor-pointer"
                title={isFrontView ? 'Return to Editor' : 'View All Templates'}
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#544B7D]" />
                <span>Gallery</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveCVToAccount()}
                className="btn-mb-matcha hidden sm:inline-flex h-9 px-3 items-center gap-1.5 rounded-[10px] text-xs font-bold whitespace-nowrap cursor-pointer"
                title="Save draft to local browser storage"
              >
                <Save className="w-3.5 h-3.5 shrink-0" />
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOptionsDrawerOpen(true)}
                className="btn-mb-slate w-9 h-9 rounded-[10px] inline-flex items-center justify-center cursor-pointer shrink-0"
                title="Studio Options (Undo, Zoom, Word Export & Backups)"
                aria-label="Studio Options"
              >
                <Settings className="w-4 h-4 text-[#2B207E]" />
              </button>

              <button
                type="button"
                onClick={() => setIsAdminModalOpen(true)}
                className="btn-mb-honey hidden xl:inline-flex h-9 px-3 items-center gap-1.5 rounded-[10px] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                title="Open Master Admin Portal (Local Gate)"
              >
                <Lock className="w-3.5 h-3.5 text-[#2B207E] shrink-0" />
                <span>Admin</span>
              </button>

              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((o) => !o)}
                  aria-expanded={isAccountMenuOpen}
                  aria-label="Account Menu"
                  className="btn-mb-slate w-9 h-9 rounded-[10px] flex items-center justify-center cursor-pointer shrink-0"
                  title={authUser ? `Account: ${authUser.fullName}` : 'Saved Resumes & Account'}
                >
                  {authUser ? (
                    <span className="w-6.5 h-6.5 rounded-full bg-gradient-to-t from-[#2B207E] to-[#6D428F] text-white font-display text-[11px] font-bold flex items-center justify-center shadow-xs">
                      {userInitials}
                    </span>
                  ) : (
                    <span className="w-6.5 h-6.5 rounded-full bg-[#6D428F] text-white font-display text-[11px] font-extrabold flex items-center justify-center shadow-xs">
                      SS
                    </span>
                  )}
                </button>

                {/* Account & Auth Drawer Pop-up Menu */}
                {isAccountMenuOpen && (
                  <div className="absolute right-0 mt-2.5 w-64 rounded-[18px] border border-[var(--border-warm)] bento-plate shadow-[0_16px_36px_rgba(43,32,126,0.18)] p-2.5 z-50">
                    {authUser ? (
                      <>
                        <div className="px-3 py-2.5 rounded-xl ef-subplate-mint mb-2">
                          <div className="text-xs font-bold text-[#2B207E] truncate">
                            {authUser.fullName}
                          </div>
                          <div className="text-[11px] text-[#544B7D] truncate mt-0.5">
                            {authUser.email}
                          </div>
                          <div className="mt-1.5 text-[10px] font-bold text-[#6D428F]">
                            Local Session Active &bull; Saved Locally
                          </div>
                        </div>

                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountMenuOpen(false);
                              handleSaveCVToAccount();
                            }}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#2B207E] hover:bg-[#F2ECF8] flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Save className="w-3.5 h-3.5 text-[#6D428F]" />
                            <span>Save Current CV</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleOpenMyResumes}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#2B207E] hover:bg-[#F2ECF8] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                          >
                            <span className="inline-flex items-center gap-2">
                              <FolderOpen className="w-3.5 h-3.5 text-[#6D428F]" />
                              <span>My Resumes</span>
                            </span>
                            <span className="font-mono-tabular text-[11px] font-bold text-[#2B207E]">
                              {savedCVs.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountMenuOpen(false);
                              setIsAdminModalOpen(true);
                            }}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#2B207E] hover:bg-[#F2ECF8] flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Shield className="w-3.5 h-3.5 text-[#6D428F]" />
                            <span>Master Admin Portal</span>
                          </button>
                        </div>

                        <div className="my-1.5 border-t border-[var(--border-soft)]" />

                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="px-3 py-2.5 rounded-xl ef-subplate-mint mb-2.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#2B207E]">
                            <User className="w-4 h-4 text-[#6D428F]" />
                            <span>Studio Account</span>
                          </div>
                          <p className="text-[11px] text-[#544B7D] mt-1 leading-relaxed">
                            Sign in to save multiple resumes locally, or continue in Guest Mode.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => openAuthDialog('signin')}
                            className="btn-mb-sea w-full h-9 inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5 text-white" />
                            <span>Sign In</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openAuthDialog('signup')}
                            className="btn-mb-lemon w-full h-9 inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-[#2B207E]" />
                            <span>Sign Up Free</span>
                          </button>
                        </div>

                        <div className="my-2 border-t border-[var(--border-soft)]" />

                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={handleOpenMyResumes}
                            className="w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold text-[#2B207E] hover:bg-[#F2ECF8] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                          >
                            <span className="inline-flex items-center gap-2">
                              <FolderOpen className="w-3.5 h-3.5 text-[#6D428F]" />
                              <span>My Saved Resumes</span>
                            </span>
                            <span className="font-mono-tabular text-[11px] font-bold text-[#2B207E]">
                              {savedCVs.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountMenuOpen(false);
                              setIsAdminModalOpen(true);
                            }}
                            className="w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold text-[#2B207E] hover:bg-[#F2ECF8] flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Shield className="w-3.5 h-3.5 text-[#6D428F]" />
                            <span>Master Admin Portal</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* OPTIONAL ADMIN ANNOUNCEMENT BANNER (SAFE TEXT RENDERING) */}
        {adminSettings.announcementBanner && (
          <div className="shrink-0 bg-gradient-to-t from-[#0B3E61] to-[#2C7CA8] text-white px-4 py-1.5 text-center text-xs font-medium">
            {adminSettings.announcementBanner}
          </div>
        )}

        {/* =================================================================
            VIEW 1: STUDIO FRONT & CATEGORY-WISE LIVE GALLERY
            ================================================================= */}
        {isFrontView ? (
          <FrontShowcase
            state={cvState}
            readinessScore={aiSummary.readinessScore}
            selectedJobCategory={selectedJobCategory}
            onSelectTemplateAndEdit={(tplId) => handleSelectTemplate(tplId, true)}
            onPreviewTemplateInHero={(tplId) => handleSelectTemplate(tplId, false)}
            onSelectJobCategory={handleSelectJobCategory}
            onChangeAccent={handleChangeAccent}
            onStartEditing={() => handleTopTabClick('content')}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            onOpenScanner={() => setIsScannerOpen(true)}
            onOpenSocialAutoPlace={() => setIsSocialModalOpen(true)}
            onOpenCoverLetter={() => handleTopTabClick('cover-letter')}
            onOpenSectionOrder={() => {
              setDesignSubTab('sections');
              handleTopTabClick('templates');
            }}
            hiddenTemplateIds={adminSettings.hiddenTemplateIds}
          />
        ) : (
          <>
            {/* MOBILE 3-MODE SWITCHER (Templates / Draft Editor / A4 Preview) */}
            <div className="lg:hidden ef-workspace border-b border-[var(--border-soft)] px-3 py-2">
              <div className="ef-subplate-gray rounded-[14px] p-1 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMobileSwitch('design')}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-[10px] px-2 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    mobilePane === 'design' ? 'btn-mb-lemon' : 'btn-mb-slate'
                  }`}
                >
                  <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                  <span>Templates</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileSwitch('edit-ai')}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-[10px] px-2 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    mobilePane === 'edit-ai' ? 'btn-mb-lemon' : 'btn-mb-slate'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5 shrink-0" />
                  <span>Draft Editor</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileSwitch('preview')}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-[10px] px-2 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    mobilePane === 'preview' ? 'btn-mb-lemon' : 'btn-mb-slate'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>A4 Preview</span>
                </button>
              </div>
            </div>

            {/* =================================================================
                RESPONSIVE DUAL-PANE STUDIO (LEFT CONTROL STUDIO / RIGHT A4 STAGE)
                ================================================================= */}
            <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden min-h-0 ef-workspace">
              {/* LEFT PANE: INTERACTIVE CONTROL STUDIO */}
              <section
                aria-label="Interactive Control Studio"
                className={`${
                  mobilePane !== 'preview' ? 'flex' : 'hidden'
                } ${
                  isPreviewExpanded ? 'lg:hidden' : 'lg:flex'
                } flex-col w-full lg:w-[46%] shrink-0 ef-workspace lg:border-r border-[var(--border-warm)] min-h-0`}
              >
                {/* Sub-Navigation Bar: CV Form (moss underline) | Letter | AI (n) | Backup + Utility Pills */}
                <div className="bg-gradient-to-b from-[#F2ECF8] to-[#F3F4EB] border-b border-[var(--border-warm)] px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar min-w-0">
                    {(
                      [
                        ['content', 'CV Form'],
                        ['cover-letter', 'Letter'],
                        ['ai', `AI (${aiSummary.contentSuggestions.length})`],
                        ['backup', 'Backup'],
                      ] as const
                    ).map(([id, label]) => {
                      const isActive = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleTopTabClick(id)}
                          className={`h-9 inline-flex items-center justify-center px-2 sm:px-2.5 text-xs font-bold border-b-[2.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'border-[#6D428F] text-[#2B207E]'
                              : 'border-transparent text-[#544B7D] hover:text-[#2B207E]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsSocialModalOpen(true)}
                      className="btn-mb-slate h-8 inline-flex items-center justify-center gap-1 rounded-[10px] px-2.5 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                      title="Import from LinkedIn or Social Profile"
                    >
                      <Link2 className="w-3 h-3 text-[#6D428F] shrink-0" />
                      <span>Import</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsOptionsDrawerOpen(true)}
                      className="btn-mb-slate h-8 inline-flex items-center justify-center gap-1 rounded-[10px] px-2.5 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                      title="Workspace Options & Backups"
                    >
                      <SlidersHorizontal className="w-3 h-3 text-[#6D428F] shrink-0" />
                      <span className="hidden sm:inline">Options</span>
                    </button>
                  </div>
                </div>

                {/* Sub-switcher inside Design & Order pane for Templates vs Drag-and-Drop Section Order */}
                {activeTab === 'templates' && (
                  <div className="bg-[#F2ECF8] border-b border-[var(--border-warm)] px-4 py-2">
                    <div className="ef-subplate-gray rounded-xl p-1 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDesignSubTab('gallery')}
                        className={`h-9 inline-flex items-center justify-center px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          designSubTab === 'gallery' ? 'btn-mb-matcha' : 'btn-mb-slate'
                        }`}
                      >
                        {TEMPLATE_CATALOG.length} Templates
                      </button>
                      <button
                        type="button"
                        onClick={() => setDesignSubTab('sections')}
                        className={`h-9 inline-flex items-center justify-center px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          designSubTab === 'sections' ? 'btn-mb-matcha' : 'btn-mb-slate'
                        }`}
                      >
                        Section Order
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Editor Panel Body */}
                <div className="flex-1 min-h-0">
                  {activeTab === 'content' && (
                    <FormEditor
                      state={cvState}
                      onChange={updateCVState}
                      activeSection={activeFormSection}
                      onSectionChange={setActiveFormSection}
                      onSelectTemplate={(tplId) => handleSelectTemplate(tplId, false)}
                      onOpenTemplateModal={() => setIsTemplateModalOpen(true)}
                      onOpenScanner={() => setIsScannerOpen(true)}
                      onOpenSocialAutoPlace={() => setIsSocialModalOpen(true)}
                      summaryPresets={adminSettings.summaryPresets}
                      onToast={(msg) => showToast(msg)}
                    />
                  )}
                  {activeTab === 'cover-letter' && (
                    <CoverLetterEditor
                      state={cvState}
                      onChange={updateCVState}
                      onPreviewCoverLetter={() => {
                        setPreviewMode('cover-letter');
                        setMobilePane('preview');
                      }}
                      onToast={(msg) => showToast(msg)}
                    />
                  )}
                  {activeTab === 'ai' && (
                    <AISuggestPanel
                      state={cvState}
                      onChange={updateCVState}
                      onJumpToSection={handleJumpToSection}
                      onJumpToNextTypeHere={handleJumpToNextTypeHere}
                      onToast={(msg) => showToast(msg)}
                    />
                  )}
                  {activeTab === 'templates' && designSubTab === 'gallery' && (
                    <DesignPanel
                      state={cvState}
                      onChange={updateCVState}
                      onOpenTemplateModal={() => setIsTemplateModalOpen(true)}
                      hiddenTemplateIds={adminSettings.hiddenTemplateIds}
                    />
                  )}
                  {activeTab === 'templates' && designSubTab === 'sections' && (
                    <SectionsPanel state={cvState} onChange={updateCVState} />
                  )}
                  {activeTab === 'backup' && (
                    <BackupPanel
                      snapshots={snapshots}
                      lastSavedAt={lastSavedTime}
                      onExportJSON={handleExportJSON}
                      onImportJSON={handleImportJSON}
                      onExportHTML={handleExportHTML}
                      onExportWord={
                        adminSettings.enableWordExport ? handleExportWordDoc : undefined
                      }
                      onSaveSnapshot={handleSaveSnapshot}
                      onRestoreSnapshot={handleRestoreSnapshot}
                      onDeleteSnapshot={handleDeleteSnapshot}
                      onLoadSample={handleLoadSample}
                      onRequestClearAll={() => setShowClearConfirm(true)}
                    />
                  )}
                </div>
              </section>

              {/* RIGHT PANE: LIVE A4 ATELIER STAGE (slides in from right on full preview switch) */}
              <section
                key={isPreviewExpanded ? 'preview-expanded' : mobilePane === 'preview' ? 'preview-mobile' : 'preview-split'}
                aria-label="Live A4 Atelier Stage"
                className={`${
                  mobilePane === 'preview' ? 'flex' : 'hidden'
                } lg:flex flex-1 flex-col atelier-desk min-w-0 min-h-0 relative ${
                  isPreviewExpanded || mobilePane === 'preview' ? 'page-slide-right' : ''
                }`}
              >
                {/* Top Zoom & Document Control Bar */}
                <div className="olive-header-glass px-3 sm:px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="inline-flex items-center gap-[2px] ef-subplate-gray p-[3px] rounded-[11px] shrink-0">
                      {(
                        [
                          ['cv', 'A4 CV'],
                          ['cover-letter', 'Letter'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPreviewMode(mode)}
                          className={`h-7 px-3 rounded-[8px] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            previewMode === mode
                              ? 'btn-mb-lemon'
                              : 'text-[#544B7D] hover:text-[#2B207E]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsTemplateModalOpen(true)}
                      className="btn-mb-slate h-9 inline-flex items-center gap-1.5 rounded-[11px] pl-3 pr-1.5 text-xs font-bold whitespace-nowrap cursor-pointer min-w-0"
                      title="Switch FlowCV Template"
                    >
                      <LayoutTemplate className="w-3.5 h-3.5 text-[#6D428F] shrink-0" />
                      <span className="truncate">{activeTemplateMeta.shortName}</span>
                      <span className="chevron-pill h-6 w-6 rounded-[7px] inline-flex items-center justify-center shrink-0">
                        <ChevronDown className="w-3.5 h-3.5 text-[#2B207E]" />
                      </span>
                    </button>
                  </div>

                  {/* Zoom Controls + Page Counter + Expand */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="hidden sm:inline-flex items-center gap-[2px] ef-subplate-gray rounded-[11px] p-[3px]">
                      <button
                        type="button"
                        onClick={() =>
                          setZoomMode((prev) => {
                            const cur = prev === 'fit' ? autoScale : prev;
                            return Math.max(0.55, Number((cur - 0.1).toFixed(2))) as ZoomMode;
                          })
                        }
                        className="h-7 w-7 inline-flex items-center justify-center rounded-[8px] text-[#2B207E] hover:bg-white/60 cursor-pointer"
                        title="Zoom Out"
                        aria-label="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomMode('fit')}
                        className="h-7 px-2 rounded-[8px] font-mono-tabular text-[11px] font-semibold text-[#2B207E] hover:bg-white/60 cursor-pointer"
                        title="Fit A4 Page to Stage"
                      >
                        {Math.round(effectiveScale * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setZoomMode((prev) => {
                            const cur = prev === 'fit' ? autoScale : prev;
                            return Math.min(1.25, Number((cur + 0.1).toFixed(2))) as ZoomMode;
                          })
                        }
                        className="h-7 w-7 inline-flex items-center justify-center rounded-[8px] text-[#2B207E] hover:bg-white/60 cursor-pointer"
                        title="Zoom In"
                        aria-label="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="hidden xl:inline text-[11px] text-[#544B7D] font-mono-tabular px-1.5 whitespace-nowrap">
                      {previewMode === 'both'
                        ? `${estimatedPages + 1}p`
                        : `${estimatedPages} ${estimatedPages === 1 ? 'page' : 'pages'}`}
                    </span>

                    <button
                      type="button"
                      onClick={() => setIsPreviewExpanded((v) => !v)}
                      className={`hidden lg:inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold whitespace-nowrap cursor-pointer ${
                        isPreviewExpanded ? 'btn-mb-lemon' : 'btn-mb-slate'
                      }`}
                    >
                      <span>{isPreviewExpanded ? 'Split View' : 'Expand A4'}</span>
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-transform duration-300 ${
                          isPreviewExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsPrintPreviewOpen(true)}
                      aria-pressed={isPrintPreviewOpen}
                      className="btn-mb-slate h-9 inline-flex items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                      title="Full-Screen Print Preview"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-[#6D428F] shrink-0" />
                      <span className="hidden sm:inline">Print View</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsPreExportOpen(true)}
                      className="btn-mb-sea h-9 px-3.5 inline-flex items-center gap-1.5 rounded-[10px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      title="Check layout & export A4 PDF or Word"
                    >
                      <Printer className="w-3.5 h-3.5 text-white shrink-0" />
                      <span>Export PDF</span>
                    </button>
                  </div>
                </div>

                {/* Scrollable Floating Physical A4 Sheet on Warm Olive Atelier Desk */}
                <div
                  ref={previewViewportRef}
                  className="flex-1 overflow-auto workspace-scroll px-4 sm:px-7 pt-3 pb-7 flex justify-center items-start relative"
                >
                  <div
                    className="flex flex-col shrink-0"
                    style={{ width: `${Math.round(A4_WIDTH_PX * effectiveScale)}px` }}
                  >
                    {/* Sticky high-contrast top-right Close button (safe-area aware) */}
                    <div
                      className="sticky z-30 mb-2 flex justify-end pointer-events-none"
                      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 8px)' }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsPrintPreviewOpen(false);
                          if (isPreviewExpanded) setIsPreviewExpanded(false);
                          setMobilePane('edit-ai');
                          if (
                            pushedInlineHistoryRef.current &&
                            window.history.state?.careerCanvasOverlay === 'inline-preview'
                          ) {
                            pushedInlineHistoryRef.current = false;
                            window.history.back();
                          }
                        }}
                        aria-label="Close A4 Preview"
                        title="Close Preview"
                        className="no-print pointer-events-auto w-9 h-9 rounded-full inline-flex items-center justify-center bg-[#2B207E] text-white hover:bg-[#D74043] border-2 border-white shadow-[0_4px_14px_rgba(43,32,126,0.3)] active:scale-95 transition-all cursor-pointer"
                      >
                        <X className="w-4 h-4" strokeWidth={2.5} />
                      </button>
                    </div>

                    <div
                      style={{
                        width: `${Math.round(A4_WIDTH_PX * effectiveScale)}px`,
                        height: `${Math.round(
                          (previewMode === 'both'
                            ? sheetHeightPx + A4_HEIGHT_PX + 28
                            : sheetHeightPx) * effectiveScale
                        )}px`,
                      }}
                      className="relative shrink-0"
                    >
                    <div
                      style={{
                        transform: `scale(${effectiveScale})`,
                        transformOrigin: 'top left',
                        width: `${A4_WIDTH_PX}px`,
                      }}
                      className="space-y-7"
                    >
                      {(previewMode === 'cv' || previewMode === 'both') && (
                        <div
                          ref={sheetMeasureRef}
                          className={`relative transition-all duration-200 ${
                            (cvState.settings.paperFinish ?? 'crisp') === 'matte'
                              ? 'shadow-[0_18px_42px_rgba(43,32,126,0.16),0_2px_8px_rgba(43,32,126,0.08)] border border-[#DCD3E8] bg-[#FCFBF5]'
                              : 'shadow-[0_20px_48px_rgba(43,32,126,0.18),0_2px_10px_rgba(43,32,126,0.09)] border border-[#DCD3E8] bg-white'
                          }`}
                        >
                          <CVPreviewRenderer
                            key={cvState.settings.template}
                            state={cvState}
                            smartTightenLevel={smartTightenLevel}
                            showSmartBreakAlerts={showPageGuides}
                            onToggleForceBreak={handleToggleForceBreak}
                            onSmartBreakCountChange={setSmartBreakCount}
                          />

                          {/* A4 Page-Break Boundary Guides (Screen Only) */}
                          {showPageGuides &&
                            pageBreakPositions.map((y, index) => (
                              <div
                                key={y}
                                style={{ top: `${y}px` }}
                                className="pointer-events-none absolute left-0 right-0 z-10 border-t-2 border-dashed border-[#6D428F]/45 flex justify-end"
                              >
                                <span className="-mt-3 mr-2 rounded-md bg-[#FCFBF5] border border-[#6D428F] px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-[#2B207E] shadow-sm">
                                  A4 Page {index + 1} / {index + 2}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}

                      {(previewMode === 'cover-letter' || previewMode === 'both') && (
                        <div
                          ref={previewMode === 'cover-letter' ? sheetMeasureRef : undefined}
                          className={`relative ${
                            (cvState.settings.paperFinish ?? 'crisp') === 'matte'
                              ? 'shadow-[0_18px_42px_rgba(43,32,126,0.16)] border border-[#DCD3E8] bg-[#FCFBF5]'
                              : 'shadow-[0_20px_48px_rgba(43,32,126,0.18)] border border-[#DCD3E8] bg-white'
                          }`}
                        >
                          <CoverLetterPreviewRenderer state={cvState} />
                        </div>
                      )}
                    </div>
                  </div>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {/* FOOTER ON EVERY VIEW (HIDDEN ON A4 PRINT) */}
        <footer className="shrink-0 bg-gradient-to-b from-[#F7F5EE] to-[#FFFFF6] border-t border-[var(--border-warm)] px-4 sm:px-6 py-3 text-xs text-[#544B7D]">
          <div className="max-w-[1720px] mx-auto flex flex-col sm:flex-row items-center justify-center gap-x-3 gap-y-1 text-center flex-wrap">
            <span>
              <strong className="font-semibold text-[#2B207E]">Web Page Creator:</strong>{' '}
              Shikkat Hossain Shuvo
            </span>
            <span className="hidden sm:inline text-[#8E9B7C]" aria-hidden="true">
              |
            </span>
            <span>
              <strong className="font-semibold text-[#2B207E]">Powered By:</strong>{' '}
              Sanaf Creative
            </span>
            <span className="hidden sm:inline text-[#8E9B7C]" aria-hidden="true">
              &middot;
            </span>
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              className="inline-flex items-center gap-1 font-semibold text-[#6D428F] hover:text-[#2B207E] hover:underline transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>Admin</span>
            </button>
          </div>
        </footer>

        {/* MOBILE FIXED BOTTOM TAB BAR (4 MINIMALIST ICONS: Doc, Eye, Folder, Profile) */}
        <nav
          aria-label="Mobile quick navigation"
          className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 olive-bottom-bar h-16 pb-safe grid grid-cols-4 items-center px-2"
        >
          <button
            type="button"
            onClick={() => {
              setIsPreviewExpanded(false);
              setActiveTab('content');
              setMobilePane('edit-ai');
            }}
            aria-label="CV Document Editor"
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
              !isFrontView && mobilePane === 'edit-ai' && activeTab !== 'backup'
                ? 'text-[#2B207E]'
                : 'text-[#544B7D]'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-all ${
                !isFrontView && mobilePane === 'edit-ai' && activeTab !== 'backup'
                  ? 'btn-mb-matcha'
                  : ''
              }`}
            >
              <FileText className="w-[19px] h-[19px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-bold tracking-tight">Doc</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isFrontView) setActiveTab('content');
              setMobilePane('preview');
            }}
            aria-label="Live A4 Preview"
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
              !isFrontView && mobilePane === 'preview' ? 'text-[#2B207E]' : 'text-[#544B7D]'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-all ${
                !isFrontView && mobilePane === 'preview' ? 'btn-mb-matcha' : ''
              }`}
            >
              <Eye className="w-[19px] h-[19px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-bold tracking-tight">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPreviewExpanded(false);
              setActiveTab('backup');
              setMobilePane('edit-ai');
            }}
            aria-label="Saved Backups and Folder"
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'backup' ? 'text-[#2B207E]' : 'text-[#544B7D]'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-all ${
                activeTab === 'backup' ? 'btn-mb-matcha' : ''
              }`}
            >
              <FolderOpen className="w-[19px] h-[19px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-bold tracking-tight">Folder</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPreviewExpanded(false);
              setActiveTab('content');
              setActiveFormSection('personal');
              setMobilePane('edit-ai');
            }}
            aria-label="Personal Profile"
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'content' &&
              activeFormSection === 'personal' &&
              mobilePane === 'edit-ai'
                ? 'text-[#2B207E]'
                : 'text-[#544B7D]'
            }`}
          >
            <span
              className={`w-10 h-7 rounded-full flex items-center justify-center transition-all ${
                activeTab === 'content' &&
                activeFormSection === 'personal' &&
                mobilePane === 'edit-ai'
                  ? 'btn-mb-lemon'
                  : ''
              }`}
            >
              <User className="w-[19px] h-[19px]" strokeWidth={2.2} />
            </span>
            <span className="text-[10px] font-bold tracking-tight">Profile</span>
          </button>
        </nav>
      </div>

      {/* =================================================================
          DEDICATED PRINT-ONLY A4 ROOT (MATCHES SMART FIT 1:1, ZERO CHROME)
          ================================================================= */}
      <div id="cv-print-root" className="hidden print:block">
        {(previewMode === 'cv' || previewMode === 'both') && (
          <CVPreviewRenderer
            state={cvState}
            smartTightenLevel={smartTightenLevel}
          />
        )}
        {(previewMode === 'cover-letter' || previewMode === 'both') && (
          <div className={previewMode === 'both' ? 'a4-page-break-before' : ''}>
            <CoverLetterPreviewRenderer state={cvState} />
          </div>
        )}
      </div>

      {/* =================================================================
          PRE-EXPORT PRINT & OVERFLOW CHECK MODAL (PDF + MS WORD .DOC)
          ================================================================= */}
      <PreExportCheckModal
        isOpen={isPreExportOpen}
        state={cvState}
        exportScope={previewMode}
        estimatedPages={estimatedPages}
        smartBreakCount={smartBreakCount}
        enableWordExport={adminSettings.enableWordExport}
        onChangeScope={setPreviewMode}
        onEnableSmartFit={() => {
          updateCVState(
            (prev) => ({
              ...prev,
              settings: { ...prev.settings, smartLayout: true },
            }),
            true
          );
          showToast('Smart Fit enabled — layout optimized for A4 page bounds.');
        }}
        onJumpToSection={handleJumpToSection}
        onJumpToNextTypeHere={handleJumpToNextTypeHere}
        onVerifiedExportPDF={executeVerifiedPrint}
        onExportWord={handleExportWordDoc}
        onClose={() => setIsPreExportOpen(false)}
      />

      {/* =================================================================
          ISOLATED MAIN ADMIN PANEL MODAL (SEPARATE FROM USER ACCOUNTS)
          ================================================================= */}
      <AdminPanelModal
        isOpen={isAdminModalOpen}
        adminSession={adminSession}
        systemSettings={adminSettings}
        onAdminSessionChange={(session) => {
          setAdminSession(session);
          if (session) {
            showToast(`Main Admin session active (${session.email}).`);
          } else {
            showToast('Signed out of Main Admin Panel.');
          }
        }}
        onSystemSettingsSaved={(next) => {
          setAdminSettings(next);
          showToast('Master Admin settings saved.');
        }}
        onApplyProfileDefaultsToCV={(defaults: AdminProfileDefaults) => {
          updateCVState((prev) => ({
            ...prev,
            personal: {
              ...prev.personal,
              fullName: defaults.fullName,
              jobTitle: defaults.jobTitle,
              email: defaults.email,
              phone: defaults.phone,
              city: defaults.city,
              country: defaults.country,
              address: defaults.address,
              photoDataUrl: defaults.defaultPhotoUrl || prev.personal.photoDataUrl,
              photoRemoved: false,
            },
            experience: prev.experience.map((exp, idx) => {
              if (idx === 0) return { ...exp, employer: defaults.companyName };
              if (idx === 1) return { ...exp, employer: defaults.secondaryCompanyName };
              return exp;
            }),
          }));
          showToast('Applied Master Admin profile defaults to active CV.');
        }}
        onClose={() => setIsAdminModalOpen(false)}
      />

      {/* =================================================================
          AUTHENTICATION & GUEST GATE MODAL (EMAIL/PASSWORD + GOOGLE)
          ================================================================= */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authInitialMode}
        gateReason={authGateReason}
        onClose={() => {
          setIsAuthModalOpen(false);
          setAuthGateReason(null);
          pendingGatedActionRef.current = null;
        }}
        onAuthenticated={handleAuthenticated}
      />

      {/* =================================================================
          MULTI-CV DASHBOARD MODAL ("MY RESUMES")
          ================================================================= */}
      <MyResumesModal
        isOpen={isMyResumesOpen}
        user={authUser}
        resumes={savedCVs}
        activeRecordId={activeRecordId}
        onClose={() => setIsMyResumesOpen(false)}
        onSaveCurrent={handleSaveCVToAccount}
        onCreateNew={handleCreateNewCV}
        onSwitchResume={handleSwitchResume}
        onDuplicateResume={handleDuplicateResume}
        onRenameResume={handleRenameResume}
        onDeleteResume={handleDeleteResume}
      />

      {/* =================================================================
          FULL-SCREEN CLEAN PRINT PREVIEW & QUICK SUMMARY MODAL
          ================================================================= */}
      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        state={cvState}
        previewMode={previewMode}
        smartTightenLevel={smartTightenLevel}
        estimatedPages={estimatedPages}
        onClose={() => setIsPrintPreviewOpen(false)}
        onPrint={handlePrintPDF}
        onExportWord={adminSettings.enableWordExport ? handleExportWordDoc : undefined}
      />

      {/* =================================================================
          TEMPLATE PICKER MODAL (VISUAL A4 MINIATURES)
          ================================================================= */}
      <TemplatePickerModal
        isOpen={isTemplateModalOpen}
        state={cvState}
        onClose={() => setIsTemplateModalOpen(false)}
        onSelectTemplate={(tplId) => handleSelectTemplate(tplId, activeTab === 'home')}
        onChangeAccent={handleChangeAccent}
        hiddenTemplateIds={adminSettings.hiddenTemplateIds}
      />

      {/* =================================================================
          LINKEDIN & SOCIAL AUTO-PLACE MODAL (100% CLIENT-SIDE)
          ================================================================= */}
      <SocialAutoPlaceModal
        isOpen={isSocialModalOpen}
        currentState={cvState}
        onClose={() => setIsSocialModalOpen(false)}
        onApply={handleApplySocialAutoPlace}
      />

      {/* =================================================================
          UPLOAD FLOW (FILE-TYPE DRAWER -> BROWSE POP-UP -> DRIVE / DEVICE DRAWER)
          ================================================================= */}
      <UploadFlowModal
        isOpen={isUploadModalOpen}
        currentTemplate={cvState.settings.template}
        onClose={() => setIsUploadModalOpen(false)}
        onApplyImportedCV={handleApplyImportedCV}
        onApplyProfilePhoto={handleApplyUploadedPhoto}
        onOpenScanner={() => setIsScannerOpen(true)}
      />

      {/* =================================================================
          3-IN-1 SCAN NID / PASSPORT & PDF / DOC IMPORT MODAL
          ================================================================= */}
      <DocumentScannerModal
        isOpen={isScannerOpen}
        currentTemplate={cvState.settings.template}
        onClose={() => setIsScannerOpen(false)}
        onApply={handleApplyOCR}
        onApplyImportedCV={handleApplyImportedCV}
      />

      {/* =================================================================
          SLIDE-OVER WORKSPACE OPTIONS DRAWER
          ================================================================= */}
      <OptionsDrawer
        isOpen={isOptionsDrawerOpen}
        onClose={() => setIsOptionsDrawerOpen(false)}
        recoveryPrompt={recoveryPrompt}
        onRestoreAutoRecovery={handleRestoreAutoRecovery}
        onDismissAutoRecovery={() => {
          clearAutoRecoveryDraft();
          handleDismissAutoRecovery();
        }}
        lastSavedTime={lastSavedTime}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSaveCV={() => handleSaveCVToAccount()}
        onOpenMyResumes={handleOpenMyResumes}
        savedCount={savedCVs.length}
        isSignedIn={Boolean(authUser)}
        onLoadCreatorSample={handleLoadSample}
        onStartBlank={handleClearSampleToStarter}
        onRequestClearAll={() => setShowClearConfirm(true)}
        readinessScore={aiSummary.readinessScore}
        onOpenAISuggest={() => {
          setActiveTab('ai');
          setMobilePane('edit-ai');
        }}
        onOpenBackup={() => {
          setActiveTab('backup');
          setMobilePane('edit-ai');
        }}
        onOpenTemplates={() => setIsTemplateModalOpen(true)}
        previewMode={previewMode}
        onChangePreviewMode={setPreviewMode}
        smartLayout={cvState.settings.smartLayout}
        onToggleSmartLayout={() =>
          updateCVState(
            (prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                smartLayout: !prev.settings.smartLayout,
              },
            }),
            true
          )
        }
        fontSize={cvState.settings.fontSize}
        onChangeFontSize={(sz) =>
          updateCVState(
            (prev) => ({
              ...prev,
              settings: { ...prev.settings, fontSize: sz },
            }),
            true
          )
        }
        zoomMode={zoomMode}
        onChangeZoomMode={setZoomMode}
        showPageGuides={showPageGuides}
        smartBreakCount={smartBreakCount}
        onTogglePageGuides={() => setShowPageGuides((v) => !v)}
        paperFinish={cvState.settings.paperFinish ?? 'crisp'}
        onTogglePaperFinish={() =>
          updateCVState(
            (prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                paperFinish:
                  (prev.settings.paperFinish ?? 'crisp') === 'crisp'
                    ? 'matte'
                    : 'crisp',
              },
            }),
            true
          )
        }
        enableWordExport={adminSettings.enableWordExport}
        onExportWord={handleExportWordDoc}
        onOpenPreExport={() => setIsPreExportOpen(true)}
        onOpenPrintPreview={() => setIsPrintPreviewOpen(true)}
      />

      {/* =================================================================
          CLEAR ALL CONFIRMATION MODAL
          ================================================================= */}
      {showClearConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-cv-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 backdrop-blur-[2px] p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-[var(--border-warm)] ef-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="clear-cv-title"
                className="font-display text-base font-bold ef-ink"
              >
                Clear all CV &amp; Cover Letter fields?
              </h3>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="rounded-md p-1 ef-ink-muted hover:bg-[var(--bg-subtle)] cursor-pointer"
                aria-label="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2 text-sm ef-ink-muted leading-relaxed">
              This will reset your current draft. You can immediately press Undo or restore a
              saved resume, snapshot, or JSON backup at any time.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="btn-tactile rounded-lg border-[var(--border-warm)] ef-subtle px-3.5 py-2 text-xs font-bold ef-ink hover:bg-[var(--bg-inset)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearSampleToStarter}
                className="btn-tactile rounded-lg border-[#C6D1A0] bg-[#E8EBCB] px-3.5 py-2 text-xs font-bold text-[#1C1917] hover:bg-[#dce1b7] cursor-pointer"
              >
                Start with [type here]
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="btn-tactile rounded-lg border-red-800 bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                Blank All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSIENT TOAST FEEDBACK */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-20 lg:bottom-12 right-4 z-50 rounded-xl border px-4 py-2.5 text-xs font-bold shadow-md transition-opacity ${
            toast.tone === 'error'
              ? 'border-red-300 bg-red-50 text-red-700'
              : 'border-[#6D428F] bg-gradient-to-t from-[#D4E2BF] to-[#FCFBF5] text-[#2B207E]'
          }`}
        >
          {toast.message}
        </div>
      )}

    </>
  );
}
