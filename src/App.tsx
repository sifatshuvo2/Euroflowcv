import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Eye,
  FileEdit,
  FolderOpen,
  LayoutTemplate,
  Link2,
  LogIn,
  LogOut,
  Maximize2,
  Printer,
  Save,
  Shield,
  SlidersHorizontal,
  User,
  UserPlus,
  X,
} from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('home');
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
        window.print();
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
    requireAuthOrRun(
      'Download PDF (A4 Print)',
      () => {
        setIsPreExportOpen(false);
        window.setTimeout(() => window.print(), 80);
      },
      true
    );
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
      <div className="no-print min-h-screen lg:h-screen w-full max-w-full overflow-x-hidden flex flex-col ef-workspace">
        {/* SINGLE-LINE FROSTED-GLASS HEADER: CAREERCANVAS | SEGMENTED SWITCHER | PRIMARY EXPORT PDF */}
        <header className="sticky top-0 z-30 h-14 shrink-0 bg-[#FAF8F5]/85 backdrop-blur-md border-b border-[#D8C7B2]/75">
          <div
            className={`h-full w-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 ${
              isFrontView ? 'max-w-[1280px]' : 'max-w-[1600px]'
            }`}
          >
            {/* Left Zone: Restrained CareerCanvas Brand Wordmark (Subtle Double-C Highlight) */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer group"
              title="CareerCanvas Studio Home"
            >
              <span className="font-display text-[17px] sm:text-[18px] font-bold tracking-tight text-[#372516] inline-flex items-baseline">
                <span
                  className="font-extrabold underline decoration-2 underline-offset-4 mr-[0.5px]"
                  style={{
                    color: adminSettings.brand.firstLetterColor,
                    textDecorationColor: adminSettings.brand.firstLetterColor,
                  }}
                >
                  {adminSettings.brand.firstLetter}
                </span>
                <span>{adminSettings.brand.middleText}</span>
                <span
                  className="font-extrabold underline decoration-2 underline-offset-4 ml-[1px] mr-[0.5px]"
                  style={{
                    color: adminSettings.brand.secondLetterColor,
                    textDecorationColor: adminSettings.brand.secondLetterColor,
                  }}
                >
                  {adminSettings.brand.secondLetter}
                </span>
                <span>{adminSettings.brand.endText}</span>
              </span>
            </button>

            {/* Center Zone: Clean Segmented View Switcher */}
            <nav
              aria-label="Workspace view switcher"
              className="hidden md:flex items-center gap-0.5 bg-[#EDE6DA]/90 border border-[#D8C7B2]/80 p-1 rounded-[14px] shrink-0"
            >
              {(
                [
                  ['home', 'Templates'],
                  ['editor', 'Editor'],
                  ['preview', 'Preview'],
                ] as const
              ).map(([mode, label]) => {
                const isActive =
                  (mode === 'home' && isFrontView) ||
                  (mode === 'editor' && !isFrontView && !isPrintPreviewOpen) ||
                  (mode === 'preview' && isPrintPreviewOpen);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (mode === 'home') {
                        setIsPrintPreviewOpen(false);
                        setActiveTab('home');
                      } else if (mode === 'editor') {
                        setIsPrintPreviewOpen(false);
                        if (isFrontView) setActiveTab('content');
                      } else {
                        setIsPrintPreviewOpen(true);
                      }
                    }}
                    aria-pressed={isActive}
                    className={`h-7 px-3.5 rounded-[10px] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#FBD271] text-[#372516] border border-[#C99B3B]/80'
                        : 'text-[#6B5544] border border-transparent hover:text-[#372516]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Right Zone: Quiet Account Trigger + One Primary Sea Blue Export Button */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsPreExportOpen(true)}
                className="btn-tactile h-8.5 px-4 inline-flex items-center gap-1.5 rounded-[12px] border-[#0A3856] bg-[#0F4E77] text-xs font-semibold text-white hover:bg-[#0B3C5C] whitespace-nowrap shrink-0 cursor-pointer"
                title="Check layout & export A4 PDF or Word"
              >
                <Printer className="w-3.5 h-3.5 text-white shrink-0" />
                <span>Export PDF</span>
              </button>

              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((o) => !o)}
                  aria-expanded={isAccountMenuOpen}
                  aria-label="Account Menu"
                  className="w-8.5 h-8.5 rounded-[12px] border border-[#D8C7B2] bg-[#FAF8F5] hover:bg-[#EDE6DA] text-[#372516] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  title={authUser ? `Account: ${authUser.fullName}` : 'Saved Resumes & Options'}
                >
                  {authUser ? (
                    <span className="w-6 h-6 rounded-full bg-[#0F4E77] text-white font-display text-[11px] font-bold flex items-center justify-center">
                      {userInitials}
                    </span>
                  ) : (
                    <User className="w-4 h-4 text-[#372516]" />
                  )}
                </button>

                {/* Account & Auth Drawer Pop-up Modal */}
                {isAccountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-[16px] border border-[#D8C7B2] ef-card shadow-[0_14px_30px_rgba(55,37,22,0.14)] p-2.5 z-50">
                    {authUser ? (
                      <>
                        <div className="px-3 py-2.5 rounded-xl ef-subplate-honey mb-2">
                          <div className="text-xs font-bold text-[#372516] truncate">
                            {authUser.fullName}
                          </div>
                          <div className="text-[11px] text-[#6B5544] truncate mt-0.5">
                            {authUser.email}
                          </div>
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#E7F0E2] border border-[#89A377] px-2 py-0.5 text-[10px] font-bold text-[#372516]">
                            Active Session · Local Browser
                          </div>
                        </div>

                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountMenuOpen(false);
                              handleSaveCVToAccount();
                            }}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Save className="w-3.5 h-3.5 text-[#0F4E77]" />
                            <span>Save Current CV</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleOpenMyResumes}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                          >
                            <span className="inline-flex items-center gap-2">
                              <FolderOpen className="w-3.5 h-3.5 text-[#0F4E77]" />
                              <span>My Resumes</span>
                            </span>
                            <span className="font-mono-tabular text-[11px] font-bold text-[#372516] bg-[#FBD271] px-2 py-0.5 rounded-md">
                              {savedCVs.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountMenuOpen(false);
                              setIsAdminModalOpen(true);
                            }}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Shield className="w-3.5 h-3.5 text-[#5F7F4E]" />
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
                        <div className="px-3 py-2.5 rounded-xl ef-subplate-honey mb-2.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#372516]">
                            <User className="w-4 h-4 text-[#0F4E77]" />
                            <span>Account &amp; Access</span>
                          </div>
                          <p className="text-[11px] text-[#6B5544] mt-1 leading-relaxed">
                            Sign in to save multiple resumes locally, or continue editing in Guest Mode.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => openAuthDialog('signin')}
                            className="btn-tactile w-full h-9 inline-flex items-center justify-center gap-2 rounded-xl border-[#0A3856] bg-[#0F4E77] text-xs font-bold text-white hover:bg-[#0B3C5C] cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5 text-white" />
                            <span>Sign In</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openAuthDialog('signup')}
                            className="btn-tactile w-full h-9 inline-flex items-center justify-center gap-2 rounded-xl border-[#C99B3B] bg-[#FBD271] text-xs font-bold text-[#372516] hover:bg-[#F5C553] cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-[#372516]" />
                            <span>Sign Up Free</span>
                          </button>
                        </div>

                        <div className="my-2 border-t border-[var(--border-soft)]" />

                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={handleOpenMyResumes}
                            className="w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                          >
                            <span className="inline-flex items-center gap-2">
                              <FolderOpen className="w-3.5 h-3.5 text-[#0F4E77]" />
                              <span>My Saved Resumes</span>
                            </span>
                            <span className="font-mono-tabular text-[11px] font-bold text-[#372516] bg-[#FBD271] px-2 py-0.5 rounded-md">
                              {savedCVs.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountMenuOpen(false);
                              setIsAdminModalOpen(true);
                            }}
                            className="w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Shield className="w-3.5 h-3.5 text-[#5F7F4E]" />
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
          <div className="shrink-0 bg-[#0F4E77] text-white px-4 py-1.5 text-center text-xs font-medium">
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
            {/* MOBILE 3-OPTION COLORED TACTILE ROW INSIDE ROUNDED SUB-PLATE */}
            <div className="lg:hidden ef-workspace border-b border-[var(--border-warm)] px-3 py-2.5">
              <div className="ef-subplate-gray rounded-2xl p-1.5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleMobileSwitch('design')}
                  className={`btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    mobilePane === 'design'
                      ? 'bg-[#0F4E77] text-white border-[#0A3856]'
                      : 'bg-[#FAF8F5] text-[#372516] border-[#D8C7B2] hover:bg-white'
                  }`}
                >
                  <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                  <span>Templates</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileSwitch('edit-ai')}
                  className={`btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    mobilePane === 'edit-ai'
                      ? 'bg-[#FBD271] text-[#372516] border-[#C99B3B]'
                      : 'bg-[#FAF8F5] text-[#372516] border-[#D8C7B2] hover:bg-white'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5 shrink-0" />
                  <span>Edit &amp; Fill</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileSwitch('preview')}
                  className={`btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    mobilePane === 'preview'
                      ? 'bg-[#89A377] text-[#372516] border-[#6F8B5D]'
                      : 'bg-[#FAF8F5] text-[#372516] border-[#D8C7B2] hover:bg-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>A4 Preview</span>
                </button>
              </div>
            </div>

            {/* =================================================================
                VIEW 2: LIVE SPLIT-SCREEN EDITOR & A4 WORKSPACE (WARM IVORY CANVAS)
                ================================================================= */}
            <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden min-h-0 ef-workspace">
              {/* LEFT PANE: FORM / COVER LETTER / AI / TEMPLATES / BACKUP */}
              <section
                aria-label="CV Editor"
                className={`${
                  mobilePane !== 'preview' ? 'flex' : 'hidden'
                } lg:flex flex-col w-full lg:w-[46%] xl:w-[580px] shrink-0 ef-workspace lg:border-r border-[var(--border-warm)] min-h-0`}
              >
                {/* Mobile Sub-tabs for Edit Pane */}
                {mobilePane === 'edit-ai' && (
                  <div className="lg:hidden grid grid-cols-4 ef-card border-b border-[var(--border-warm)] px-2">
                    {(
                      [
                        ['content', 'CV Form'],
                        ['cover-letter', 'Letter'],
                        ['ai', `AI (${aiSummary.contentSuggestions.length})`],
                        ['backup', 'Backup'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleTopTabClick(id)}
                        className={`h-10 inline-flex items-center justify-center px-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                          activeTab === id
                            ? 'border-[#0F4E77] text-[#0F4E77]'
                            : 'border-transparent ef-ink-muted'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Restrained Single-Row Editor Toolbar */}
                <div className="bg-[#FAF8F5] border-b border-[#D8C7B2]/80 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <div className="hidden lg:inline-flex items-center gap-0.5 bg-[#EDE6DA] border border-[#D8C7B2]/80 rounded-[12px] p-0.5">
                    {(
                      [
                        ['content', 'Edit'],
                        ['templates', 'Templates'],
                        ['cover-letter', 'Letter'],
                        ['ai', `AI (${aiSummary.contentSuggestions.length})`],
                      ] as const
                    ).map(([id, label]) => {
                      const isActive = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleTopTabClick(id)}
                          className={`h-7.5 inline-flex items-center justify-center rounded-[9px] px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'bg-[#FBD271] text-[#372516] border border-[#C99B3B]/80'
                              : 'text-[#6B5544] border border-transparent hover:text-[#372516]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => setIsSocialModalOpen(true)}
                      className="h-7.5 inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#D8C7B2] bg-[#FAF8F5] px-2.5 text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] transition-colors whitespace-nowrap cursor-pointer"
                      title="LinkedIn & Social Profile Auto-Place"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#0F4E77] shrink-0" />
                      <span>Import</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveCVToAccount()}
                      aria-label="Save CV"
                      title="Save CV locally"
                      className="h-7.5 inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#C99B3B]/80 bg-[#FEF4D1] px-2.5 text-xs font-semibold text-[#372516] hover:bg-[#FBD271] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5 shrink-0" />
                      <span>Save</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsOptionsDrawerOpen(true)}
                      className="h-7.5 inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#E7BD8B] bg-[#F7E8D4] px-2.5 text-xs font-semibold text-[#372516] hover:bg-[#E7BD8B]/70 transition-colors whitespace-nowrap cursor-pointer"
                      title="Workspace Options (Undo, Zoom, Word Export & Backups)"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#372516] shrink-0" />
                      <span>Options</span>
                    </button>
                  </div>
                </div>

                {/* Sub-switcher inside Design & Order pane for Templates vs Drag-and-Drop Section Order */}
                {activeTab === 'templates' && (
                  <div className="ef-card border-b border-[var(--border-warm)] px-4 py-2.5">
                    <div className="ef-subplate-gray rounded-xl p-1 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDesignSubTab('gallery')}
                        className={`btn-tactile h-9 inline-flex items-center justify-center px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          designSubTab === 'gallery'
                            ? 'bg-[#FBD271] text-[#372516] border-[#C99B3B]'
                            : 'bg-[#FAF8F5] text-[#372516] border-[#D8C7B2] hover:bg-white'
                        }`}
                      >
                        {TEMPLATE_CATALOG.length} Templates &amp; Colors
                      </button>
                      <button
                        type="button"
                        onClick={() => setDesignSubTab('sections')}
                        className={`btn-tactile h-9 inline-flex items-center justify-center px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          designSubTab === 'sections'
                            ? 'bg-[#FBD271] text-[#372516] border-[#C99B3B]'
                            : 'bg-[#FAF8F5] text-[#372516] border-[#D8C7B2] hover:bg-white'
                        }`}
                      >
                        Section Order (Drag &amp; Drop)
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

              {/* RIGHT PANE: INTERACTIVE A4 LIVE CANVAS (WARM IVORY DRAFTING TABLE) */}
              <section
                aria-label="Live A4 Preview"
                className={`${
                  mobilePane === 'preview' ? 'flex' : 'hidden'
                } lg:flex flex-1 flex-col ef-workspace min-w-0 min-h-0`}
              >
                {/* Clean Restrained Preview Bar */}
                <div className="bg-[#FAF8F5] border-b border-[#D8C7B2]/80 px-4 py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-8 inline-flex items-center gap-0.5 bg-[#EDE6DA] border border-[#D8C7B2]/80 p-0.5 rounded-[10px] shrink-0">
                      {(
                        [
                          ['cv', 'CV'],
                          ['cover-letter', 'Letter'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPreviewMode(mode)}
                          className={`h-7 px-3 rounded-[7px] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            previewMode === mode
                              ? 'bg-[#FBD271] text-[#372516]'
                              : 'text-[#6B5544] hover:text-[#372516]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsTemplateModalOpen(true)}
                      className="h-8 inline-flex items-center gap-1.5 rounded-[10px] border border-[#E7BD8B] bg-[#F7E8D4] px-3 text-xs font-semibold text-[#372516] hover:bg-[#E7BD8B]/60 transition-colors whitespace-nowrap cursor-pointer min-w-0"
                      title="Switch Resume Template"
                    >
                      <LayoutTemplate className="w-3.5 h-3.5 text-[#0F4E77] shrink-0" />
                      <span className="truncate">{activeTemplateMeta.shortName}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#6B5544] shrink-0" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-xs text-[#6B5544] font-mono-tabular whitespace-nowrap">
                      {previewMode === 'both'
                        ? `${estimatedPages + 1} pages`
                        : `${estimatedPages} ${estimatedPages === 1 ? 'page' : 'pages'}`}
                    </span>

                    <button
                      type="button"
                      onClick={() => setIsPrintPreviewOpen(true)}
                      aria-pressed={isPrintPreviewOpen}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#D8C7B2] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#372516] hover:bg-[#EDE6DA] transition-colors whitespace-nowrap cursor-pointer"
                      title="Full-Screen Print Preview"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-[#0F4E77] shrink-0" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>

                {/* Scrollable A4 Drafting Canvas (Warm Ivory Framing Crisp White / Matte A4 Paper) */}
                <div
                  ref={previewViewportRef}
                  className="flex-1 overflow-auto workspace-scroll p-5 flex justify-center items-start ef-workspace"
                >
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
                          className={`relative transition-all duration-150 ${
                            (cvState.settings.paperFinish ?? 'crisp') === 'matte'
                              ? 'shadow-[0_12px_34px_rgba(55,37,22,0.12)] border border-[#DED5C7] bg-[#FAF9F5]'
                              : 'shadow-[0_14px_40px_rgba(55,37,22,0.14)] border border-[#E6DAC9] bg-white'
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
                                className="pointer-events-none absolute left-0 right-0 z-10 border-t-2 border-dashed border-[#0F4E77]/45 flex justify-end"
                              >
                                <span className="-mt-3 mr-2 rounded-md bg-[#F7E8D4] border border-[#E7BD8B] px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#372516]">
                                  A4 Page {index + 1} / {index + 2} Boundary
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
                              ? 'shadow-[0_12px_34px_rgba(55,37,22,0.12)] border border-[#DED5C7] bg-[#FAF9F5]'
                              : 'shadow-[0_14px_40px_rgba(55,37,22,0.14)] border border-[#E6DAC9] bg-white'
                          }`}
                        >
                          <CoverLetterPreviewRenderer state={cvState} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {/* =================================================================
            MANDATORY FOOTER ON EVERY PAGE / VIEW (HIDDEN ON A4 PRINT)
            ================================================================= */}
        <footer className="shrink-0 bg-[#FAF8F5] border-t border-[#D8C7B2]/80 px-4 sm:px-6 lg:px-8 py-4 text-xs text-[#6B5544]">
          <div
            className={`mx-auto flex flex-col sm:flex-row items-center justify-center gap-x-3.5 gap-y-1 text-center tracking-[0.01em] ${
              isFrontView ? 'max-w-[1280px]' : 'max-w-[1440px]'
            }`}
          >
            {adminSettings.brand.footerAttribution ===
            'Web Page Creator: Shikkat Hossain Shuvo | Powered By: Sanaf Creative' ? (
              <>
                <span>
                  <strong className="font-semibold text-[#372516]">Web Page Creator:</strong>{' '}
                  Shikkat Hossain Shuvo
                </span>
                <span className="hidden sm:inline text-[#D8C7B2]" aria-hidden="true">
                  |
                </span>
                <span>
                  <strong className="font-semibold text-[#372516]">Powered By:</strong>{' '}
                  Sanaf Creative
                </span>
              </>
            ) : (
              <span>{adminSettings.brand.footerAttribution}</span>
            )}
          </div>
        </footer>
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
        onExportPDF={handlePrintPDF}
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
          className={`no-print fixed bottom-12 right-4 z-50 rounded-xl border px-4 py-2.5 text-xs font-bold shadow-md transition-opacity ${
            toast.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-[#6F8B5D] bg-[#E7F0E2] text-[#372516]'
          }`}
        >
          {toast.message}
        </div>
      )}

    </>
  );
}
