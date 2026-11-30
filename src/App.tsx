import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Database,
  Eye,
  FileEdit,
  FileScan,
  FolderOpen,
  LayoutTemplate,
  Link2,
  LogIn,
  LogOut,
  Maximize2,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  Undo2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CVSnapshot,
  CVState,
  FontScale,
  OCRExtractedData,
  RolePresetId,
  SocialAutoPlacePayload,
  TEMPLATE_CATALOG,
  TemplateId,
} from './types/cv';
import {
  applyOCRData,
  applyRolePreset,
  applySocialAutoPlace,
  createEmptyState,
  createSampleState,
  deleteSnapshot,
  exportJSON,
  exportStandaloneCVHtml,
  importJSON,
  loadSnapshots,
  loadState,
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
} from './services/supabaseAuth';
import { ParsedCVImportResult } from './utils/cvFileParser';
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
import { AuthModal } from './components/modals/AuthModal';
import { DocumentScannerModal } from './components/modals/DocumentScannerModal';
import { MyResumesModal } from './components/modals/MyResumesModal';
import { PrintPreviewModal } from './components/modals/PrintPreviewModal';
import { SocialAutoPlaceModal } from './components/modals/SocialAutoPlaceModal';
import { TemplatePickerModal } from './components/modals/TemplatePickerModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { analyzeCV } from './utils/aiSuggestEngine';

type WorkspaceTab = 'home' | 'content' | 'cover-letter' | 'templates' | 'ai' | 'backup';
type DesignSubTab = 'gallery' | 'sections';
type MobilePane = 'edit-ai' | 'design' | 'preview';
type PreviewDocumentMode = 'cv' | 'cover-letter' | 'both';
type ZoomMode = 'fit' | 0.65 | 0.8 | 1 | 1.15;

const A4_WIDTH_PX = 794; // 210mm at 96 DPI
const A4_HEIGHT_PX = 1123; // 297mm at 96 DPI
const MAX_HISTORY = 40;

declare global {
  interface Window {
    EuroFlowCV?: {
      loadState: typeof loadState;
      saveState: typeof saveState;
      exportJSON: typeof exportJSON;
      importJSON: typeof importJSON;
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
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [smartBreakCount, setSmartBreakCount] = useState(0);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  const previewViewportRef = useRef<HTMLDivElement>(null);
  const sheetMeasureRef = useRef<HTMLDivElement>(null);
  const [sheetHeightPx, setSheetHeightPx] = useState<number>(A4_HEIGHT_PX);

  const aiSummary = useMemo(() => analyzeCV(cvState), [cvState]);

  const activeTemplateMeta = useMemo(
    () =>
      TEMPLATE_CATALOG.find((t) => t.id === cvState.settings.template) ?? TEMPLATE_CATALOG[0],
    [cvState.settings.template]
  );

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
  }, []);

  // Expose clean state/storage & render helpers for TrebEdit / Supabase / DevTools inspection
  useEffect(() => {
    window.EuroFlowCV = {
      loadState,
      saveState,
      exportJSON,
      importJSON,
      renderCV: () => {
        setActiveTab('content');
        setMobilePane('preview');
      },
      renderTemplateGallery: () => {
        setIsTemplateModalOpen(true);
      },
    };
    return () => {
      delete window.EuroFlowCV;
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
   * Guest Mode Gatekeeping:
   * Guests can freely edit, auto-fill, scan, switch templates, and preview.
   * Saving to account or exporting/downloading triggers Sign In / Sign Up while
   * preserving the entire draft and auto-completing the action right after login.
   */
  const requireAuthOrRun = useCallback(
    (reasonLabel: string, action: (user: AuthUser) => void) => {
      if (authUser) {
        action(authUser);
        return;
      }
      pendingGatedActionRef.current = action;
      setAuthGateReason(reasonLabel);
      setAuthInitialMode('signup');
      setIsAuthModalOpen(true);
    },
    [authUser]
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

  // Auto-save working draft to localStorage so guests never lose progress
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const iso = saveState(cvState);
      setLastSavedTime(
        new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }, 180);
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

  // --- GATED SAVE & EXPORT ACTIONS ---
  const handleSaveCVToAccount = (customTitle?: string) => {
    requireAuthOrRun('Sign in or create an account to save your CV to My Resumes.', (user) => {
      const fallbackTitle =
        customTitle?.trim() ||
        [cvState.personal.fullName.trim(), cvState.personal.jobTitle.trim()]
          .filter(Boolean)
          .join(' — ') ||
        `Resume ${new Date().toLocaleDateString()}`;
      const result = upsertUserCV(user.id, cvState, fallbackTitle, activeRecordId ?? undefined);
      setSavedCVs(result.all);
      setActiveRecordId(result.record.id);
      showToast(`Saved "${result.record.title}" to your account.`);
    });
  };

  const handleOpenMyResumes = () => {
    setIsAccountMenuOpen(false);
    requireAuthOrRun('Sign in to access your saved resumes in My Resumes.', (user) => {
      setSavedCVs(loadUserCVs(user.id));
      setIsMyResumesOpen(true);
    });
  };

  const handlePrintPDF = () => {
    requireAuthOrRun(
      'Sign in or create a free account to Print or Save your A4 PDF. Your draft is safely preserved.',
      () => {
        window.print();
      }
    );
  };

  const handleExportJSON = () => {
    requireAuthOrRun(
      'Sign in or create an account to export your CV JSON backup.',
      () => {
        exportJSON(cvState);
        showToast('JSON backup downloaded.');
      }
    );
  };

  const handleExportHTML = () => {
    requireAuthOrRun(
      'Sign in or create an account to download standalone printable HTML.',
      () => {
        exportStandaloneCVHtml(cvState);
        showToast('Standalone HTML CV downloaded.');
      }
    );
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

  const handleApplyRolePreset = (presetId: RolePresetId) => {
    updateCVState((prev) => applyRolePreset(prev, presetId), true);
    setActiveTab('content');
    setMobilePane('edit-ai');
    setPreviewMode('cv');
    showToast('Applied Role Preset template, color palette, and section order.');
  };

  const handleChangeAccent = (hex: string) => {
    updateCVState(
      (prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          accentColor: hex,
          colorZones: {
            primary: hex,
            headerBg: hex,
            headings: hex,
            badges: hex,
          },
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
        },
      }),
      true
    );
    showToast('Sample Europass CV & Cover Letter loaded.');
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

  const zoomOptions: ZoomMode[] = ['fit', 0.65, 0.8, 1, 1.15];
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
      <div className="no-print min-h-screen lg:h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-[#DCE0E5] text-[#141B24]">
        {/* TOP BAR: CLEAN 3-ZONE HEADER — BRAND | 5 NAV LINKS | ACCOUNT / AUTH (+ PDF IN EDITOR) */}
        <header className="sticky top-0 z-30 h-15 shrink-0 bg-white/95 backdrop-blur-md border-b border-[#CBD5E1] shadow-[0_1px_3px_rgba(20,27,36,0.04)]">
          <div
            className={`h-full w-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 ${
              isFrontView ? 'max-w-[1280px]' : ''
            }`}
          >
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group"
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="shrink-0 transition-transform duration-150 group-hover:scale-105"
              >
                <rect
                  x="4"
                  y="2"
                  width="20"
                  height="26"
                  rx="4"
                  fill="#FFFFFF"
                  stroke="#1E3A5F"
                  strokeWidth="2"
                />
                <path
                  d="M4 6C4 3.79086 5.79086 2 8 2H20C22.2091 2 24 3.79086 24 6V9H4V6Z"
                  fill="#0F5C6E"
                />
                <rect x="8" y="13" width="12" height="2" rx="1" fill="#1E3A5F" />
                <rect x="8" y="18" width="9" height="2" rx="1" fill="#25B9C5" />
                <circle cx="24" cy="24" r="6" fill="#F5A000" />
              </svg>
              <span className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[#1E3A5F]">
                EuroFlow CV
              </span>
            </button>

            {/* Zone 2: 5 Clean Single-Line Navigation Links */}
            <nav
              aria-label="Workspace views"
              className="hidden lg:flex items-center gap-7 h-full"
            >
              {topNavItems.map((tab) => {
                const active =
                  activeTab === tab.id ||
                  (tab.id === 'content' && activeTab === 'backup');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTopTabClick(tab.id)}
                    className={`h-full inline-flex items-center text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#0F5C6E] text-[#1E3A5F]'
                        : 'border-transparent text-[#4A5568] hover:text-[#1E3A5F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Perfectly Aligned Sign In / Sign Up (or Account Menu) + Editor PDF Action */}
            <div className="flex items-center gap-2 shrink-0">
              {authUser ? (
                <div ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsAccountMenuOpen((o) => !o)}
                    aria-expanded={isAccountMenuOpen}
                    className="h-9 inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EDF2F7] hover:border-[#94A3B8] px-2.5 sm:px-3 text-xs font-semibold text-[#1E3A5F] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#1E3A5F] text-white font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                      {userInitials}
                    </span>
                    <span className="hidden sm:inline max-w-[110px] truncate">
                      {authUser.fullName.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
                  </button>

                  {isAccountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_14px_32px_rgba(30,58,95,0.16)] py-1.5 z-50">
                      <div className="px-4 py-3 border-b border-[#E2E8F0]">
                        <div className="text-xs font-bold text-[#1E3A5F] truncate">
                          {authUser.fullName}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                          {authUser.email}
                        </div>
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#E8EBCB] px-2 py-0.5 text-[10px] font-bold text-[#2B4C3F]">
                          Active Session · {authUser.provider === 'google' ? 'Google' : 'Email'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          handleSaveCVToAccount();
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#1E3A5F] hover:bg-[#F4F6F8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5 text-[#0F5C6E]" />
                        Save Current CV
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenMyResumes}
                        className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#1E3A5F] hover:bg-[#F4F6F8] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <FolderOpen className="w-3.5 h-3.5 text-[#0F5C6E]" />
                          My Resumes
                        </span>
                        <span className="font-mono-tabular text-[11px] font-bold text-[#0F5C6E] bg-[#E6F7F8] px-2 py-0.5 rounded-md">
                          {savedCVs.length}
                        </span>
                      </button>

                      <div className="my-1 border-t border-[#E2E8F0]" />

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full px-4 py-2.5 text-left text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthDialog('signin')}
                    className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 sm:px-3.5 text-xs font-semibold text-[#1E3A5F] hover:border-[#0F5C6E] hover:bg-[#F4F6F8] transition-all whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#0F5C6E] shrink-0" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthDialog('signup')}
                    className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E3A5F] px-3 sm:px-3.5 text-xs font-semibold text-white hover:bg-[#0F5C6E] shadow-xs transition-all whitespace-nowrap cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#25B9C5] shrink-0" />
                    <span>Sign Up</span>
                  </button>
                </div>
              )}

              {!isFrontView && (
                <button
                  type="button"
                  onClick={handlePrintPDF}
                  className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5A000] px-3 sm:px-4 text-xs sm:text-sm font-bold text-[#141B24] hover:bg-[#DC8F00] shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Print / Save A4 PDF</span>
                  <span className="sm:hidden">PDF</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* =================================================================
            VIEW 1: PREMIUM STUDIO FRONT & CATEGORY-WISE FLOWCV GALLERY
            ================================================================= */}
        {isFrontView ? (
          <FrontShowcase
            state={cvState}
            readinessScore={aiSummary.readinessScore}
            onSelectTemplateAndEdit={(tplId) => handleSelectTemplate(tplId, true)}
            onPreviewTemplateInHero={(tplId) => handleSelectTemplate(tplId, false)}
            onApplyRolePreset={handleApplyRolePreset}
            onChangeAccent={handleChangeAccent}
            onStartEditing={() => handleTopTabClick('content')}
            onOpenScanner={() => setIsScannerOpen(true)}
            onOpenSocialAutoPlace={() => setIsSocialModalOpen(true)}
            onOpenCoverLetter={() => handleTopTabClick('cover-letter')}
            onOpenSectionOrder={() => {
              setDesignSubTab('sections');
              handleTopTabClick('templates');
            }}
          />
        ) : (
          <>
            {/* MOBILE 3-OPTION COLORED ROUNDED BOX ROW (SYMMETRICAL 3-COLUMN GRID + CLEAN GAPS) */}
            <div className="lg:hidden bg-[#E2E6EC] border-b border-[#CBD5E1] px-4 py-3">
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleMobileSwitch('design')}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 sm:px-3 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    mobilePane === 'design'
                      ? 'bg-[#0F5C6E] text-white border-[#0F5C6E] shadow-sm'
                      : 'bg-[#E6F7F8] text-[#0F5C6E] border-[#9ADBE2] hover:bg-[#d7f2f4]'
                  }`}
                >
                  <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                  <span>Templates</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileSwitch('edit-ai')}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 sm:px-3 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    mobilePane === 'edit-ai'
                      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-sm'
                      : 'bg-[#EDF2F7] text-[#1E3A5F] border-[#B9C9DC] hover:bg-[#e1eaf3]'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5 shrink-0" />
                  <span>Edit &amp; Fill</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileSwitch('preview')}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 sm:px-3 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    mobilePane === 'preview'
                      ? 'bg-[#F5A000] text-[#141B24] border-[#DC8F00] shadow-sm'
                      : 'bg-[#FFF5DC] text-[#7A4F00] border-[#F2C96B] hover:bg-[#ffedc2]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>A4 Preview</span>
                </button>
              </div>
            </div>

            {/* =================================================================
                VIEW 2: LIVE SPLIT-SCREEN EDITOR & A4 WORKSPACE (GRAY CANVAS)
                ================================================================= */}
            <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden min-h-0 bg-[#DCE0E5]">
              {/* LEFT PANE: FORM / COVER LETTER / AI / TEMPLATES / BACKUP */}
              <section
                aria-label="CV Editor"
                className={`${
                  mobilePane !== 'preview' ? 'flex' : 'hidden'
                } lg:flex flex-col w-full lg:w-[46%] xl:w-[580px] shrink-0 bg-[#DCE0E5] lg:border-r border-[#CBD5E1] min-h-0`}
              >
                {/* Mobile Sub-tabs for Edit Pane */}
                {mobilePane === 'edit-ai' && (
                  <div className="lg:hidden grid grid-cols-4 bg-white border-b border-[#CBD5E1] px-2">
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
                        className={`h-10 inline-flex items-center justify-center px-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                          activeTab === id
                            ? 'border-[#0F5C6E] text-[#1E3A5F]'
                            : 'border-transparent text-[#4A5568]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Editor Utility Strip: Uniform h-8 Rounded Buttons, Clean Alignment */}
                <div className="bg-white border-b border-[#CBD5E1] px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setIsScannerOpen(true)}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4DAA8] bg-[#E8EBCB] px-2.5 text-xs font-bold text-[#2B4C3F] hover:bg-[#dfe4bc] transition-colors whitespace-nowrap cursor-pointer"
                      title="Scan NID / Passport or Import PDF / DOC CV"
                    >
                      <FileScan className="w-3.5 h-3.5 text-[#0F5C6E] shrink-0" />
                      <span>Scan NID / Passport</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsSocialModalOpen(true)}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-2.5 text-xs font-semibold text-white hover:bg-[#0F5C6E] transition-colors whitespace-nowrap cursor-pointer"
                      title="LinkedIn & Social ID / Profile Auto-Place"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#25B9C5] shrink-0" />
                      <span>LinkedIn</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveCVToAccount()}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#25B9C5]/60 bg-[#E6F7F8] px-2.5 text-xs font-bold text-[#0F5C6E] hover:bg-[#25B9C5]/20 transition-colors whitespace-nowrap cursor-pointer"
                      title="Save CV to your account (My Resumes)"
                    >
                      <Save className="w-3.5 h-3.5 shrink-0" />
                      <span>Save CV</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenMyResumes}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-semibold text-[#1E3A5F] hover:bg-[#F4F6F8] transition-colors whitespace-nowrap cursor-pointer"
                      title="Open Multi-CV Dashboard (My Resumes)"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#0F5C6E] shrink-0" />
                      <span className="hidden sm:inline">My Resumes</span>
                      {authUser && (
                        <span className="font-mono-tabular text-[10px] text-[#0F5C6E]">
                          ({savedCVs.length})
                        </span>
                      )}
                    </button>

                    <div className="h-8 inline-flex items-center rounded-lg border border-[#CBD5E1] bg-white overflow-hidden">
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={historyPast.length === 0}
                        className="h-full px-2 text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#1E3A5F] disabled:opacity-35 cursor-pointer"
                        title="Undo (Ctrl/Cmd+Z)"
                        aria-label="Undo"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRedo}
                        disabled={historyFuture.length === 0}
                        className="h-full px-2 border-l border-[#CBD5E1] text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#1E3A5F] disabled:opacity-35 cursor-pointer"
                        title="Redo (Ctrl/Cmd+Shift+Z)"
                        aria-label="Redo"
                      >
                        <Redo2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="hidden 2xl:inline-flex items-center gap-1 text-[11px] text-[#64748B] font-mono-tabular whitespace-nowrap mr-0.5">
                      <CheckCircle2 className="w-3 h-3 text-[#2B4C3F] shrink-0" />
                      {lastSavedTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('ai');
                        setMobilePane('edit-ai');
                      }}
                      className="h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-[#0F5C6E]/30 bg-[#E6F7F8]/70 px-2.5 text-xs font-semibold text-[#0F5C6E] hover:bg-[#E6F7F8] transition-colors whitespace-nowrap cursor-pointer"
                      title="Europass Readiness Score — click for AI Auto-Suggest"
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="font-mono-tabular">{aiSummary.readinessScore}%</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('backup');
                        setMobilePane('edit-ai');
                      }}
                      className={`h-8 inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        activeTab === 'backup'
                          ? 'border-[#0F5C6E] bg-[#1E3A5F] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#141B24] hover:bg-[#F4F6F8]'
                      }`}
                      title="JSON Backup, Snapshots & Standalone HTML"
                    >
                      <Database className="w-3.5 h-3.5 shrink-0" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="h-8 inline-flex items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#141B24] hover:bg-[#F4F6F8] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#0F5C6E] shrink-0" />
                      <span>Sample</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowClearConfirm(true)}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                      title="Clear all CV fields"
                      aria-label="Clear all fields"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Sub-switcher inside Design & Order pane for Templates vs Drag-and-Drop Section Order */}
                {activeTab === 'templates' && (
                  <div className="bg-white border-b border-[#CBD5E1] px-4 py-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDesignSubTab('gallery')}
                      className={`h-9 inline-flex items-center justify-center px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        designSubTab === 'gallery'
                          ? 'bg-[#1E3A5F] text-white shadow-xs'
                          : 'bg-[#F4F6F8] text-[#4A5568] border border-[#CBD5E1] hover:bg-[#E2E6EC] hover:text-[#1E3A5F]'
                      }`}
                    >
                      {TEMPLATE_CATALOG.length} Templates &amp; Colors
                    </button>
                    <button
                      type="button"
                      onClick={() => setDesignSubTab('sections')}
                      className={`h-9 inline-flex items-center justify-center px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        designSubTab === 'sections'
                          ? 'bg-[#1E3A5F] text-white shadow-xs'
                          : 'bg-[#F4F6F8] text-[#4A5568] border border-[#CBD5E1] hover:bg-[#E2E6EC] hover:text-[#1E3A5F]'
                      }`}
                    >
                      Section Order (Drag &amp; Drop)
                    </button>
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
                      onOpenScanner={() => setIsScannerOpen(true)}
                      onOpenSocialAutoPlace={() => setIsSocialModalOpen(true)}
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
                      onToast={(msg) => showToast(msg)}
                    />
                  )}
                  {activeTab === 'templates' && designSubTab === 'gallery' && (
                    <DesignPanel
                      state={cvState}
                      onChange={updateCVState}
                      onOpenTemplateModal={() => setIsTemplateModalOpen(true)}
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
                      onSaveSnapshot={handleSaveSnapshot}
                      onRestoreSnapshot={handleRestoreSnapshot}
                      onDeleteSnapshot={handleDeleteSnapshot}
                      onLoadSample={handleLoadSample}
                      onRequestClearAll={() => setShowClearConfirm(true)}
                    />
                  )}
                </div>
              </section>

              {/* RIGHT PANE: INTERACTIVE A4 LIVE CANVAS (80% GRAY DRAFTING TABLE) */}
              <section
                aria-label="Live A4 Preview"
                className={`${
                  mobilePane === 'preview' ? 'flex' : 'hidden'
                } lg:flex flex-1 flex-col bg-[#DCE0E5] min-w-0 min-h-0`}
              >
                {/* Preview Control Toolbar: Uniform h-8 Baseline Alignment */}
                <div className="bg-white border-b border-[#CBD5E1] px-4 py-2.5 flex items-center justify-between gap-2.5 flex-wrap">
                  {/* Document Mode + FlowCV Template Picker Modal Trigger */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="h-8 inline-flex items-center gap-0.5 bg-[#E2E6EC] p-0.5 rounded-lg">
                      {(
                        [
                          ['cv', 'CV'],
                          ['cover-letter', 'Cover Letter'],
                          ['both', 'Both'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPreviewMode(mode)}
                          className={`h-7 px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            previewMode === mode
                              ? 'bg-white text-[#1E3A5F] shadow-xs border border-[#25B9C5]/40'
                              : 'text-[#4A5568] hover:text-[#141B24]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* FlowCV-style Live Template Picker Modal Button */}
                    <button
                      type="button"
                      onClick={() => setIsTemplateModalOpen(true)}
                      className="h-8 inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#1E3A5F] hover:border-[#0F5C6E] hover:bg-[#F4F6F8] transition-colors whitespace-nowrap cursor-pointer"
                      title="Open FlowCV-style Template Gallery with live miniature A4 previews"
                    >
                      <LayoutTemplate className="w-3.5 h-3.5 text-[#0F5C6E] shrink-0" />
                      <span className="tracking-wide uppercase text-[11px]">
                        {activeTemplateMeta.uppercaseTitle}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                    </button>
                  </div>

                  {/* Smart Layout, Density, Page Guides, Zoom, Print Preview, Page Count & PWA */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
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
                      className={`h-8 inline-flex items-center justify-center px-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        cvState.settings.smartLayout
                          ? 'bg-[#E6F7F8] text-[#0F5C6E] border-[#25B9C5]/45'
                          : 'bg-white text-[#64748B] border-[#CBD5E1] hover:text-[#141B24]'
                      }`}
                      title="Automatically hides empty sections and compresses spacing to fit one A4 page cleanly"
                    >
                      Smart Fit
                    </button>

                    <div className="hidden xl:inline-flex h-8 items-center gap-0.5 bg-[#E2E6EC] p-0.5 rounded-lg">
                      {(['compact', 'normal', 'spacious'] as FontScale[]).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            updateCVState(
                              (prev) => ({
                                ...prev,
                                settings: { ...prev.settings, fontSize: sz },
                              }),
                              true
                            )
                          }
                          className={`h-7 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            cvState.settings.fontSize === sz
                              ? 'bg-white text-[#1E3A5F] shadow-xs'
                              : 'text-[#64748B] hover:text-[#141B24]'
                          }`}
                          title={`Density: ${sz}`}
                        >
                          {sz === 'compact' ? 'S' : sz === 'normal' ? 'M' : 'L'}
                        </button>
                      ))}
                    </div>

                    {/* Zoom Controls (Fit + 65% - 115%) */}
                    <div className="h-8 inline-flex items-center gap-0.5 bg-[#E2E6EC] p-0.5 rounded-lg font-mono-tabular">
                      {zoomOptions.map((z) => (
                        <button
                          key={String(z)}
                          type="button"
                          onClick={() => setZoomMode(z)}
                          className={`h-7 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                            zoomMode === z
                              ? 'bg-white text-[#141B24] shadow-xs'
                              : 'text-[#64748B] hover:text-[#141B24]'
                          }`}
                        >
                          {z === 'fit' ? 'Fit' : `${Math.round(z * 100)}%`}
                        </button>
                      ))}
                    </div>

                    {/* A4 Page-Break & Smart Break Guides Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowPageGuides((v) => !v)}
                      className={`h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        showPageGuides
                          ? smartBreakCount > 0
                            ? 'bg-[#FFF5DC] text-[#7A4F00] border-[#F5A000]'
                            : 'bg-[#E6F7F8] text-[#0F5C6E] border-[#25B9C5]/45'
                          : 'bg-white text-[#64748B] border-[#CBD5E1] hover:text-[#141B24]'
                      }`}
                      title="Toggle A4 page-break boundary guides and Smart Page Break overflow alerts"
                    >
                      <Scissors className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {smartBreakCount > 0 ? `${smartBreakCount} Break Alert` : 'Breaks'}
                      </span>
                    </button>

                    {/* Full-Screen Clean Print Preview Toggle */}
                    <button
                      type="button"
                      onClick={() => setIsPrintPreviewOpen(true)}
                      aria-pressed={isPrintPreviewOpen}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 text-xs font-semibold text-white hover:bg-[#0F5C6E] transition-colors whitespace-nowrap cursor-pointer"
                      title="Open full-screen clean Print Preview & Quick Summary"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-[#25B9C5] shrink-0" />
                      <span>Print Preview</span>
                    </button>

                    {/* Page Count Metadata */}
                    <span className="text-xs text-[#64748B] font-mono-tabular whitespace-nowrap px-1">
                      {previewMode === 'both'
                        ? `${estimatedPages + 1} A4 pages`
                        : `${estimatedPages} A4 ${estimatedPages === 1 ? 'page' : 'pages'}`}
                      {previewMode === 'cv' && cvState.settings.smartLayout && smartTightenLevel > 0
                        ? ' · Auto-Fit'
                        : ''}
                    </span>

                    <PWAInstallButton />
                  </div>
                </div>

                {/* Scrollable A4 Drafting Canvas (Clean Gray Background Framing Crisp White A4 Paper) */}
                <div
                  ref={previewViewportRef}
                  className="flex-1 overflow-auto workspace-scroll p-5 flex justify-center items-start bg-[#DCE0E5]"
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
                          className="relative shadow-[0_14px_38px_rgba(30,58,95,0.14)] border border-[#CBD5E1] bg-white transition-opacity duration-150"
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
                                className="pointer-events-none absolute left-0 right-0 z-10 border-t-2 border-dashed border-[#25B9C5]/70 flex justify-end"
                              >
                                <span className="-mt-3 mr-2 rounded bg-[#E6F7F8] border border-[#25B9C5]/40 px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#0F5C6E]">
                                  A4 Page {index + 1} / {index + 2} Boundary
                                </span>
                              </div>
                            ))}
                        </div>
                      )}

                      {(previewMode === 'cover-letter' || previewMode === 'both') && (
                        <div
                          ref={previewMode === 'cover-letter' ? sheetMeasureRef : undefined}
                          className="relative shadow-[0_14px_38px_rgba(30,58,95,0.14)] border border-[#CBD5E1] bg-white"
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
        <footer className="shrink-0 bg-white border-t border-[#CBD5E1] px-4 sm:px-6 lg:px-8 py-3 text-xs text-[#4A5568]">
          <div
            className={`mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left ${
              isFrontView ? 'max-w-[1280px]' : 'max-w-[1440px]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
              <span>
                <strong className="font-semibold text-[#1E3A5F]">Web Page Creator:</strong>{' '}
                Shikkat Hossain Shuvo
              </span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                |
              </span>
              <span>
                <strong className="font-semibold text-[#1E3A5F]">Powered By:</strong>{' '}
                Sanaf Creative
              </span>
            </div>
            <div className="text-[11px] font-semibold text-[#0F5C6E] tracking-wide">
              Connected with Supabase, GitHub &amp; TrebEdit
            </div>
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
      />

      {/* =================================================================
          FLOWCV-STYLE TEMPLATE PICKER MODAL (LIVE A4 MINIATURES)
          ================================================================= */}
      <TemplatePickerModal
        isOpen={isTemplateModalOpen}
        state={cvState}
        onClose={() => setIsTemplateModalOpen(false)}
        onSelectTemplate={(tplId) => handleSelectTemplate(tplId, activeTab === 'home')}
        onChangeAccent={handleChangeAccent}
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
          CLEAR ALL CONFIRMATION MODAL
          ================================================================= */}
      {showClearConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-cv-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1E3A5F]/45 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="clear-cv-title"
                className="font-display text-base font-bold text-[#141B24]"
              >
                Clear all CV &amp; Cover Letter fields?
              </h3>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="rounded-md p-1 text-[#64748B] hover:bg-[#E2E6EC] cursor-pointer"
                aria-label="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-[#4A5568] leading-relaxed">
              This will reset your current draft. You can immediately press Undo or restore a
              saved resume, snapshot, or JSON backup at any time.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#E2E6EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSIENT TOAST FEEDBACK */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-12 right-4 z-50 rounded-lg border px-4 py-2.5 text-xs font-semibold shadow-md transition-opacity ${
            toast.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-[#D4DAA8] bg-[#E8EBCB] text-[#2B4C3F]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* OFFLINE CONNECTIVITY INDICATOR */}
      <OfflineIndicator />
    </>
  );
}
