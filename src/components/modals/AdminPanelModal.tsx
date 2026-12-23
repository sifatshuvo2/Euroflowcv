import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Cloud,
  Download,
  Eye,
  EyeOff,
  FileJson,
  LayoutTemplate,
  Lock,
  LogOut,
  Palette,
  RotateCcw,
  Save,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ADMIN_CONFIG,
  ADMIN_STORAGE_KEYS,
  AdminProfileDefaults,
  AdminSession,
  AdminSystemSettings,
  DEFAULT_BRAND_CONFIG,
  DEFAULT_PALETTE_TOKENS,
  DEFAULT_PROFILE_DEFAULTS,
  DEFAULT_SUMMARY_PRESETS,
  MASTER_ADMIN_DEV_GATE,
  PlatformAdminStats,
  collectPlatformAdminStats,
  exportAdminConfigJSON,
  initializeMainAdminAccount,
  isDevGateHashConfigured,
  isMainAdminInitialized,
  parseAndValidateAdminConfigJSON,
  resetAdminSystemSettingsToDefaults,
  saveAdminSystemSettings,
  sha256Hex,
  signInMainAdmin,
  signOutAdminSession,
} from '../../services/adminService';
import {
  PaperFinish,
  RoleTone,
  TEMPLATE_CATALOG,
  TemplateId,
} from '../../types/cv';

interface AdminPanelModalProps {
  isOpen: boolean;
  adminSession: AdminSession | null;
  systemSettings: AdminSystemSettings;
  onAdminSessionChange: (session: AdminSession | null) => void;
  onSystemSettingsSaved: (settings: AdminSystemSettings) => void;
  onApplyProfileDefaultsToCV?: (defaults: AdminProfileDefaults) => void;
  onClose: () => void;
}

type AdminTab = 'overview' | 'brand' | 'templates' | 'summaries' | 'profile-backup';

const PALETTE_FIELDS: Array<{
  key: keyof AdminSystemSettings['palette'];
  label: string;
  role: string;
  defaultHex: string;
}> = [
  { key: 'seaBlue', label: 'Sea Blue', role: 'Primary actions & headings', defaultHex: '#0F4E77' },
  { key: 'lemonade', label: 'Lemonade', role: 'Active highlights & badges', defaultHex: '#FBD271' },
  { key: 'matcha', label: 'Matcha', role: 'Second C & confirmations', defaultHex: '#89A377' },
  { key: 'honeyDrizzle', label: 'Honey Drizzle', role: 'Framing & warm accents', defaultHex: '#E7BD8B' },
  { key: 'coffeeGrounds', label: 'Coffee Grounds', role: 'High-contrast body ink', defaultHex: '#372516' },
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  adminSession,
  systemSettings,
  onAdminSessionChange,
  onSystemSettingsSaved,
  onApplyProfileDefaultsToCV,
  onClose,
}) => {
  const [initialized, setInitialized] = useState<boolean>(() => isMainAdminInitialized());
  const [devGateConfigured, setDevGateConfigured] = useState<boolean>(() =>
    isDevGateHashConfigured()
  );
  const [email, setEmail] = useState<string>(MASTER_ADMIN_DEV_GATE.email);
  const [displayName, setDisplayName] = useState<string>('Shikkat Hossain Shuvo');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<PlatformAdminStats>(() => collectPlatformAdminStats());
  const [draftSettings, setDraftSettings] = useState<AdminSystemSettings>(systemSettings);
  const [statusNotice, setStatusNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [templateFilter, setTemplateFilter] = useState('');
  const [hashInput, setHashInput] = useState('');
  const [computedHash, setComputedHash] = useState('');
  const [hashCopied, setHashCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setInitialized(isMainAdminInitialized());
    setDevGateConfigured(isDevGateHashConfigured());
    setStats(collectPlatformAdminStats());
    setDraftSettings(systemSettings);
    setAuthError(null);
    setStatusNotice(null);
    setComputedHash('');
    setHashInput('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, systemSettings, onClose]);

  const filteredTemplates = useMemo(() => {
    const q = templateFilter.trim().toLowerCase();
    if (!q) return TEMPLATE_CATALOG;
    return TEMPLATE_CATALOG.filter(
      (tpl) =>
        tpl.uppercaseTitle.toLowerCase().includes(q) ||
        tpl.categoryLabel.toLowerCase().includes(q) ||
        tpl.id.toLowerCase().includes(q)
    );
  }, [templateFilter]);

  if (!isOpen) return null;

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setStatusNotice({ kind, text });
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (!initialized) {
        if (password !== confirmPassword) {
          throw new Error('Admin passcodes do not match.');
        }
        const session = await initializeMainAdminAccount({
          email,
          displayName,
          password,
        });
        setInitialized(true);
        setPassword('');
        setConfirmPassword('');
        onAdminSessionChange(session);
        setStats(collectPlatformAdminStats());
      } else {
        const session = await signInMainAdmin({ email, password });
        setPassword('');
        onAdminSessionChange(session);
        setStats(collectPlatformAdminStats());
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveAll = () => {
    try {
      const saved = saveAdminSystemSettings({
        defaultTemplate: draftSettings.defaultTemplate,
        defaultPaperFinish: draftSettings.defaultPaperFinish,
        defaultRoleTone: draftSettings.defaultRoleTone,
        requireAccountForExport: draftSettings.requireAccountForExport,
        enableWordExport: draftSettings.enableWordExport,
        announcementBanner: draftSettings.announcementBanner,
        brand: draftSettings.brand,
        palette: draftSettings.palette,
        hiddenTemplateIds: draftSettings.hiddenTemplateIds,
        summaryPresets: draftSettings.summaryPresets,
        profileDefaults: draftSettings.profileDefaults,
        cloudflareSync: draftSettings.cloudflareSync,
        futurePricingHooks: draftSettings.futurePricingHooks,
      });
      setDraftSettings(saved);
      onSystemSettingsSaved(saved);
      setStats(collectPlatformAdminStats());
      showNotice('ok', 'All Master Admin settings validated and saved locally.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save settings.');
    }
  };

  const handleResetAll = () => {
    try {
      const fresh = resetAdminSystemSettingsToDefaults();
      setDraftSettings(fresh);
      onSystemSettingsSaved(fresh);
      setStats(collectPlatformAdminStats());
      showNotice('ok', 'Restored CareerCanvas defaults.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  const handleToggleTemplateVisibility = (templateId: TemplateId) => {
    setDraftSettings((prev) => {
      const isHidden = prev.hiddenTemplateIds.includes(templateId);
      if (isHidden) {
        return {
          ...prev,
          hiddenTemplateIds: prev.hiddenTemplateIds.filter((id) => id !== templateId),
        };
      }
      if (prev.hiddenTemplateIds.length >= TEMPLATE_CATALOG.length - 1) {
        showNotice('err', 'At least one template must stay visible.');
        return prev;
      }
      const nextHidden = [...prev.hiddenTemplateIds, templateId];
      const nextDefault =
        prev.defaultTemplate === templateId
          ? (TEMPLATE_CATALOG.find((t) => !nextHidden.includes(t.id))?.id ?? prev.defaultTemplate)
          : prev.defaultTemplate;
      return {
        ...prev,
        hiddenTemplateIds: nextHidden,
        defaultTemplate: nextDefault,
      };
    });
  };

  const handleExportBackupJSON = () => {
    try {
      const jsonText = exportAdminConfigJSON(draftSettings);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careercanvas-admin-config-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('ok', 'Exported validated admin configuration JSON backup.');
    } catch {
      showNotice('err', 'Could not export JSON backup.');
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > ADMIN_CONFIG.maxImportBytes) {
      showNotice(
        'err',
        `Import rejected: file exceeds ${Math.round(ADMIN_CONFIG.maxImportBytes / 1024)} KB limit.`
      );
      return;
    }
    try {
      const text = await file.text();
      const validated = parseAndValidateAdminConfigJSON(text);
      setDraftSettings(validated);
      const saved = saveAdminSystemSettings({
        defaultTemplate: validated.defaultTemplate,
        defaultPaperFinish: validated.defaultPaperFinish,
        defaultRoleTone: validated.defaultRoleTone,
        requireAccountForExport: validated.requireAccountForExport,
        enableWordExport: validated.enableWordExport,
        announcementBanner: validated.announcementBanner,
        brand: validated.brand,
        palette: validated.palette,
        hiddenTemplateIds: validated.hiddenTemplateIds,
        summaryPresets: validated.summaryPresets,
        profileDefaults: validated.profileDefaults,
        cloudflareSync: validated.cloudflareSync,
        futurePricingHooks: validated.futurePricingHooks,
      });
      onSystemSettingsSaved(saved);
      setStats(collectPlatformAdminStats());
      showNotice('ok', 'JSON backup validated, sanitized, and applied safely.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Invalid JSON backup file.');
    }
  };

  const handleGenerateSha256 = async () => {
    if (!hashInput) {
      setComputedHash('');
      return;
    }
    const digest = await sha256Hex(hashInput);
    setComputedHash(digest);
    setHashCopied(false);
  };

  const handleSignOutAdmin = () => {
    signOutAdminSession();
    onAdminSessionChange(null);
    setActiveTab('overview');
  };

  const visibleCount = TEMPLATE_CATALOG.length - draftSettings.hiddenTemplateIds.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="main-admin-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2B207E]/45 backdrop-blur-[4px] p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          {
            '--plate-c1': '#2B207E',
            '--plate-c2': '#D74043',
            '--plate-c3': '#6D428F',
            '--plate-radius': '20px',
          } as React.CSSProperties
        }
        className="modal-rim-plate w-full max-w-4xl my-auto max-h-[92vh]"
      >
        <div className="modal-rim-plate-inner">
        {/* Cohesive Deep-Indigo Header */}
        <div className="bg-gradient-to-r from-[#2B207E] via-[#3A2788] to-[#5B3280] border-b border-white/15 px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[11px] bg-white/18 border border-white/30 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2
                id="main-admin-title"
                className="font-editorial text-lg font-semibold text-white truncate"
              >
                {adminSession ? 'Master Admin Portal' : 'Master Admin Local Gate'}
              </h2>
              <p className="text-xs text-white/85 truncate">
                {adminSession
                  ? `${adminSession.displayName} (${adminSession.email}) · In-memory local session`
                  : 'Local-only dev gate · Zero hardcoded passwords · Namespaced storage'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminSession && (
              <button
                type="button"
                onClick={handleSignOutAdmin}
                className="h-8 inline-flex items-center gap-1.5 rounded-[9px] border border-white/30 bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close Admin Panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY: LOCAL ADMIN GATE OR FULL PORTAL */}
        {!adminSession ? (
          <div className="p-5 sm:p-6 overflow-y-auto workspace-scroll">
            <div className="max-w-md mx-auto space-y-4">
              {/* Required Server-Side Auth Warning */}
              <div className="ef-subplate-lemon rounded-[14px] px-4 py-3 text-xs text-[#2B207E] leading-relaxed flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#8A6A16] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#6E530F]">Local Dev Gate Only</div>
                  <p className="mt-0.5 text-[#544B7D]">
                    Browser-side checks protect local preview editing only. Real server-side
                    authentication and session verification are required before exposing admin
                    routes publicly.
                  </p>
                </div>
              </div>

              <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-6 space-y-4">
                <div className="ef-subplate-mint rounded-xl px-4 py-3 text-xs text-[#544B7D] leading-relaxed">
                  <div className="font-bold text-[#2B207E] flex items-center gap-1.5 mb-1">
                    <Lock className="w-3.5 h-3.5 text-[#6D428F] shrink-0" />
                    {devGateConfigured
                      ? 'SHA-256 Hash Gate Active'
                      : initialized
                      ? 'Isolated Master Admin Sign-In'
                      : 'One-Time Master Admin Setup'}
                  </div>
                  <p>
                    {devGateConfigured
                      ? 'Passcode verification compares SHA-256 hex digests using constant-time equality.'
                      : initialized
                      ? 'Enter your Master Admin credentials. Regular user accounts cannot open this portal.'
                      : 'Set your local Master Admin email and passcode once. It is derived with PBKDF2-SHA256 (150k iterations) and stored only in namespaced localStorage.'}
                  </p>
                </div>

                <form onSubmit={handleAdminAuthSubmit} className="space-y-3.5">
                  {!initialized && !devGateConfigured && (
                    <div>
                      <label
                        htmlFor="admin-display-name"
                        className="block text-xs font-semibold text-[#544B7D] mb-1"
                      >
                        Admin Display Name
                      </label>
                      <input
                        id="admin-display-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2.5 text-sm focus:border-[#6D428F] focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="admin-email"
                      className="block text-xs font-semibold text-[#544B7D] mb-1"
                    >
                      Master Admin Email
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={MASTER_ADMIN_DEV_GATE.email}
                      className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2.5 text-sm focus:border-[#6D428F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-[#544B7D] mb-1"
                    >
                      Admin Passcode (min {ADMIN_CONFIG.minPasswordLength} chars)
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      required
                      minLength={ADMIN_CONFIG.minPasswordLength}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter strong admin passcode"
                      className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2.5 text-sm focus:border-[#6D428F] focus:outline-none"
                    />
                  </div>

                  {!initialized && !devGateConfigured && (
                    <div>
                      <label
                        htmlFor="admin-password-confirm"
                        className="block text-xs font-semibold text-[#544B7D] mb-1"
                      >
                        Confirm Admin Passcode
                      </label>
                      <input
                        id="admin-password-confirm"
                        type="password"
                        required
                        minLength={ADMIN_CONFIG.minPasswordLength}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter passcode"
                        className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2.5 text-sm focus:border-[#6D428F] focus:outline-none"
                      />
                    </div>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                    >
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="btn-mb-sea w-full h-11 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {authLoading
                      ? 'Verifying...'
                      : initialized
                      ? 'Unlock Master Admin Portal'
                      : 'Initialize Local Admin Gate'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="bg-[#F7F5EE] border-b border-[var(--border-warm)] px-5 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full ef-subplate-gray p-1 rounded-[14px]">
                {(
                  [
                    ['overview', 'Overview', ShieldCheck],
                    ['brand', 'Brand & Palette', Palette],
                    ['templates', 'Templates', LayoutTemplate],
                    ['summaries', 'AI Summaries', Sparkles],
                    ['profile-backup', 'Profile & Backup', FileJson],
                  ] as const
                ).map(([tabId, label, Icon]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setActiveTab(tabId)}
                    className={`h-8 inline-flex items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      activeTab === tabId
                        ? 'btn-mb-lemon'
                        : 'text-[#544B7D] border border-transparent hover:text-[#2B207E] hover:bg-white/55'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Main Scrollable Body */}
            <div className="flex-1 overflow-y-auto workspace-scroll p-5 sm:p-6 space-y-5">
              {/* TAB 1: OVERVIEW & SECURITY POSTURE */}
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  <div className="ef-subplate-lemon rounded-[14px] px-4 py-3 text-xs text-[#544B7D] leading-relaxed flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#8A6A16] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#6E530F]">Security Boundary Notice:</span> This Master
                      Admin Portal operates strictly inside your browser with namespaced{' '}
                      <code className="font-mono text-[11px] bg-[#E5DEC9] text-[#2B207E] px-1 rounded">
                        careercanvas_*
                      </code>{' '}
                      keys and an in-memory session. Real server-side authentication is required
                      before exposing admin controls or cloud writes publicly.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-[14px] border border-[var(--border-warm)] bento-plate p-4">
                      <div className="text-[11px] font-semibold text-[#544B7D]">User Accounts</div>
                      <div className="font-mono-tabular text-2xl font-bold text-[#6D428F] mt-1">
                        {stats.registeredUserAccounts}
                      </div>
                      <div className="text-[11px] text-[#544B7D] mt-0.5">Isolated role: user</div>
                    </div>
                    <div className="rounded-[14px] border border-[var(--border-warm)] bento-plate p-4">
                      <div className="text-[11px] font-semibold text-[#544B7D]">Saved Resumes</div>
                      <div className="font-mono-tabular text-2xl font-bold text-[#2B207E] mt-1">
                        {stats.totalSavedResumes}
                      </div>
                      <div className="text-[11px] text-[#544B7D] mt-0.5">Local browser store</div>
                    </div>
                    <div className="rounded-[14px] border border-[var(--border-warm)] bento-plate p-4">
                      <div className="text-[11px] font-semibold text-[#544B7D]">
                        Visible Templates
                      </div>
                      <div className="font-mono-tabular text-2xl font-bold text-[#6D428F] mt-1">
                        {visibleCount} / {TEMPLATE_CATALOG.length}
                      </div>
                      <div className="text-[11px] text-[#544B7D] mt-0.5">
                        {draftSettings.hiddenTemplateIds.length} hidden
                      </div>
                    </div>
                    <div className="rounded-[14px] border border-[var(--border-warm)] bento-plate p-4">
                      <div className="text-[11px] font-semibold text-[#544B7D]">Sync Backend</div>
                      <div className="font-display text-base font-bold text-[#734A22] mt-1.5">
                        Local Only
                      </div>
                      <div className="text-[11px] text-[#544B7D] mt-0.5">Cloudflare disabled</div>
                    </div>
                  </div>

                  {/* Active Protections & Storage Map */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#2B207E]">
                      Active Safeguards &amp; Namespaced Keys
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] p-3">
                        <div className="font-bold text-[#2B207E]">Safe Text Rendering</div>
                        <p className="text-[#544B7D] mt-0.5">
                          Imported strings and labels render through escaped React text bindings
                          with control characters stripped and unsafe URL schemes blocked.
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] p-3">
                        <div className="font-bold text-[#2B207E]">Strict Import Checks</div>
                        <p className="text-[#544B7D] mt-0.5">
                          Admin JSON backups enforce a 256 KB limit, schema tag check, hex color
                          validation, and disallowed-key filtering.
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] p-3 sm:col-span-2">
                        <div className="font-bold text-[#2B207E]">Namespaced Storage Keys</div>
                        <div className="font-mono text-[11px] text-[#544B7D] mt-1 flex flex-wrap gap-1.5">
                          <span className="rounded-md bg-[#E8EEDF] border border-[var(--border-warm)] px-2 py-0.5">
                            {ADMIN_STORAGE_KEYS.settings}
                          </span>
                          <span className="rounded-md bg-[#E8EEDF] border border-[var(--border-warm)] px-2 py-0.5">
                            {ADMIN_STORAGE_KEYS.credential}
                          </span>
                          <span className="rounded-md bg-[#E8EEDF] border border-[var(--border-warm)] px-2 py-0.5">
                            {ADMIN_STORAGE_KEYS.accounts}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Optional SHA-256 Digest Helper (no plaintext stored) */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#2B207E]">
                      Local SHA-256 Passcode Hash Helper
                    </div>
                    <p className="text-xs text-[#544B7D]">
                      Generate a SHA-256 hex digest locally in your browser if you want to populate{' '}
                      <code className="font-mono text-[11px] bg-[#E5EBD8] text-[#2B207E] px-1 rounded">
                        MASTER_ADMIN_DEV_GATE.passcodeHash
                      </code>{' '}
                      without ever writing a plaintext passcode.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="password"
                        value={hashInput}
                        onChange={(e) => setHashInput(e.target.value)}
                        placeholder="Type passcode to compute SHA-256 locally..."
                        className="flex-1 rounded-xl border border-[var(--border-warm)] ef-input px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleGenerateSha256}
                        className="btn-mb-slate rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Compute Hash
                      </button>
                    </div>
                    {computedHash && (
                      <div className="ef-subplate-mint flex items-center gap-2 rounded-xl px-3 py-2">
                        <code className="font-mono text-[11px] text-[#2B207E] break-all flex-1">
                          {computedHash}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(computedHash).catch(() => {});
                            setHashCopied(true);
                          }}
                          className="btn-mb-matcha rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          {hashCopied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: BRAND / DOUBLE-C & 5-COLOR PALETTE TOKENS */}
              {activeTab === 'brand' && (
                <div className="space-y-4">
                  {/* Live Brand Preview */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                          Brand Wordmark &amp; Double-C Styling
                        </h3>
                        <p className="text-xs text-[#544B7D]">
                          Customize the highlighted capital letters and footer attribution.
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] px-4 py-2 font-display text-lg font-bold tracking-tight text-[#2B207E]">
                        <span
                          className="font-extrabold mr-[0.5px]"
                          style={{
                            color: draftSettings.brand.firstLetterColor,
                          }}
                        >
                          {draftSettings.brand.firstLetter}
                        </span>
                        <span>{draftSettings.brand.middleText}</span>
                        <span
                          className="font-extrabold ml-[1px] mr-[0.5px]"
                          style={{
                            color: draftSettings.brand.secondLetterColor,
                          }}
                        >
                          {draftSettings.brand.secondLetter}
                        </span>
                        <span>{draftSettings.brand.endText}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] p-3.5 space-y-2">
                        <label className="block text-xs font-semibold text-[#544B7D]">
                          First Highlighted Letter Color (1st &ldquo;C&rdquo;)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={draftSettings.brand.firstLetterColor}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                brand: { ...prev.brand, firstLetterColor: e.target.value.toUpperCase() },
                              }))
                            }
                            className="w-10 h-9 rounded-lg border border-[var(--border-warm)] bg-white cursor-pointer"
                          />
                          <input
                            type="text"
                            maxLength={7}
                            value={draftSettings.brand.firstLetterColor}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                brand: { ...prev.brand, firstLetterColor: e.target.value.toUpperCase() },
                              }))
                            }
                            className="flex-1 rounded-lg border border-[var(--border-warm)] ef-input px-3 py-2 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] p-3.5 space-y-2">
                        <label className="block text-xs font-semibold text-[#544B7D]">
                          Second Highlighted Letter Color (2nd &ldquo;C&rdquo;)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={draftSettings.brand.secondLetterColor}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                brand: { ...prev.brand, secondLetterColor: e.target.value.toUpperCase() },
                              }))
                            }
                            className="w-10 h-9 rounded-lg border border-[var(--border-warm)] bg-white cursor-pointer"
                          />
                          <input
                            type="text"
                            maxLength={7}
                            value={draftSettings.brand.secondLetterColor}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                brand: { ...prev.brand, secondLetterColor: e.target.value.toUpperCase() },
                              }))
                            }
                            className="flex-1 rounded-lg border border-[var(--border-warm)] ef-input px-3 py-2 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#544B7D] mb-1">
                        Footer Attribution Line
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={draftSettings.brand.footerAttribution}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            brand: { ...prev.brand, footerAttribution: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2 text-xs"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          brand: { ...DEFAULT_BRAND_CONFIG },
                        }))
                      }
                      className="text-xs font-semibold text-[#6D428F] hover:text-[#6D428F] cursor-pointer"
                    >
                      Reset Brand Defaults
                    </button>
                  </div>

                  {/* 5-Color Palette Tokens */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                          5-Color Palette Tokens
                        </h3>
                        <p className="text-xs text-[#544B7D]">
                          Applied directly to global workspace CSS variables upon save.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            palette: { ...DEFAULT_PALETTE_TOKENS },
                          }))
                        }
                        className="text-xs font-semibold text-[#6D428F] hover:text-[#6D428F] cursor-pointer"
                      >
                        Reset 5-Color Palette
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {PALETTE_FIELDS.map(({ key, label, role, defaultHex }) => (
                        <div
                          key={key}
                          className="rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#2B207E]">{label}</span>
                            <span className="font-mono text-[10px] text-[#544B7D]">
                              {defaultHex}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#544B7D]">{role}</div>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={draftSettings.palette[key]}
                              onChange={(e) =>
                                setDraftSettings((prev) => ({
                                  ...prev,
                                  palette: {
                                    ...prev.palette,
                                    [key]: e.target.value.toUpperCase(),
                                  },
                                }))
                              }
                              className="w-10 h-8 rounded-lg border border-[var(--border-warm)] bg-white cursor-pointer"
                            />
                            <input
                              type="text"
                              maxLength={7}
                              value={draftSettings.palette[key]}
                              onChange={(e) =>
                                setDraftSettings((prev) => ({
                                  ...prev,
                                  palette: {
                                    ...prev.palette,
                                    [key]: e.target.value.toUpperCase(),
                                  },
                                }))
                              }
                              className="flex-1 rounded-lg border border-[var(--border-warm)] ef-input px-2.5 py-1.5 font-mono text-xs"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: TEMPLATE VISIBILITY & WORKSPACE DEFAULTS */}
              {activeTab === 'templates' && (
                <div className="space-y-4">
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                          FlowCV-Style Template Visibility ({visibleCount} /{' '}
                          {TEMPLATE_CATALOG.length} visible)
                        </h3>
                        <p className="text-xs text-[#544B7D]">
                          Hide or show individual A4 layouts across the gallery and pickers.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={templateFilter}
                          onChange={(e) => setTemplateFilter(e.target.value)}
                          placeholder="Filter templates..."
                          className="rounded-xl border border-[var(--border-warm)] ef-input px-3 py-1.5 text-xs w-44"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSettings((prev) => ({ ...prev, hiddenTemplateIds: [] }))
                          }
                          className="btn-mb-slate rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Show All
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto workspace-scroll pr-1">
                      {filteredTemplates.map((tpl) => {
                        const isHidden = draftSettings.hiddenTemplateIds.includes(tpl.id);
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleToggleTemplateVisibility(tpl.id)}
                            className={`rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isHidden
                                ? 'border-[var(--border-warm)] bg-[#F7F5EE]/60 text-[#544B7D]'
                                : 'border-[var(--border-warm)] bg-[#FCFBF5] text-[#2B207E] hover:border-[#6D428F]/55'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{tpl.uppercaseTitle}</div>
                              <div className="text-[10px] text-[#544B7D] truncate">
                                {tpl.categoryLabel}
                              </div>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                                isHidden
                                  ? 'bg-[#DDE3D0] text-[#544B7D]'
                                  : 'bg-[#DCE8CC] text-[#2F4A20] border border-[#6D428F]/55'
                              }`}
                            >
                              {isHidden ? (
                                <>
                                  <EyeOff className="w-3 h-3" /> Hidden
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3 h-3" /> Live
                                </>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Workspace Defaults & Export Toggles */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-3.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#2B207E]">
                      Workspace Defaults &amp; Export Policies
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#544B7D] mb-1">
                          Default Template
                        </label>
                        <div className="relative flex items-center">
                          <select
                            value={draftSettings.defaultTemplate}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                defaultTemplate: e.target.value as TemplateId,
                              }))
                            }
                            className="w-full appearance-none rounded-xl border border-[var(--border-warm)] ef-input pl-3 pr-9 py-2 text-xs cursor-pointer"
                          >
                            {TEMPLATE_CATALOG.filter(
                              (t) => !draftSettings.hiddenTemplateIds.includes(t.id)
                            ).map((t) => (
                              <option key={t.id} value={t.id} className="bg-[#FCFBF5] text-[#2B207E]">
                                {t.uppercaseTitle}
                              </option>
                            ))}
                          </select>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none chevron-pill absolute right-1.5 h-6 w-6 rounded-md inline-flex items-center justify-center"
                          >
                            <ChevronDown className="w-3.5 h-3.5 text-[#2B207E]" />
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#544B7D] mb-1">
                          Default Paper Finish
                        </label>
                        <div className="relative flex items-center">
                          <select
                            value={draftSettings.defaultPaperFinish}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                defaultPaperFinish: e.target.value as PaperFinish,
                              }))
                            }
                            className="w-full appearance-none rounded-xl border border-[var(--border-warm)] ef-input pl-3 pr-9 py-2 text-xs cursor-pointer"
                          >
                            <option value="crisp" className="bg-[#FCFBF5] text-[#2B207E]">Crisp Studio Paper</option>
                            <option value="matte" className="bg-[#FCFBF5] text-[#2B207E]">Matte Archival Paper</option>
                          </select>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none chevron-pill absolute right-1.5 h-6 w-6 rounded-md inline-flex items-center justify-center"
                          >
                            <ChevronDown className="w-3.5 h-3.5 text-[#2B207E]" />
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#544B7D] mb-1">
                          Default Heading Tone
                        </label>
                        <div className="relative flex items-center">
                          <select
                            value={draftSettings.defaultRoleTone}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                defaultRoleTone: e.target.value as RoleTone,
                              }))
                            }
                            className="w-full appearance-none rounded-xl border border-[var(--border-warm)] ef-input pl-3 pr-9 py-2 text-xs cursor-pointer"
                          >
                            <option value="international-standard" className="bg-[#FCFBF5] text-[#2B207E]">Modern Standard</option>
                            <option value="international-corporate" className="bg-[#FCFBF5] text-[#2B207E]">Executive Corporate</option>
                            <option value="academic-research" className="bg-[#FCFBF5] text-[#2B207E]">Academic / Research</option>
                          </select>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none chevron-pill absolute right-1.5 h-6 w-6 rounded-md inline-flex items-center justify-center"
                          >
                            <ChevronDown className="w-3.5 h-3.5 text-[#2B207E]" />
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] px-3.5 py-2.5 cursor-pointer">
                        <span className="text-xs font-semibold text-[#2B207E]">
                          Require Free Account for Save / Export
                        </span>
                        <input
                          type="checkbox"
                          checked={draftSettings.requireAccountForExport}
                          onChange={(e) =>
                            setDraftSettings((prev) => ({
                              ...prev,
                              requireAccountForExport: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-[#0F4E77]"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-warm)] bg-[#FCFBF5] px-3.5 py-2.5 cursor-pointer">
                        <span className="text-xs font-semibold text-[#2B207E]">
                          Enable MS Word (.doc) Export
                        </span>
                        <input
                          type="checkbox"
                          checked={draftSettings.enableWordExport}
                          onChange={(e) =>
                            setDraftSettings((prev) => ({
                              ...prev,
                              enableWordExport: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-[#0F4E77]"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#544B7D] mb-1">
                        Announcement Banner (optional, plain text)
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={draftSettings.announcementBanner}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            announcementBanner: e.target.value,
                          }))
                        }
                        placeholder="Leave blank to keep the studio quiet..."
                        className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3.5 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: 5 AI SUMMARY PRESETS (EN | বাংলা) */}
              {activeTab === 'summaries' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                        5 AI Summary Presets (EN | বাংলা)
                      </h3>
                      <p className="text-xs text-[#544B7D]">
                        Shown in both the editor quick-pick and Summary tab when saved.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          summaryPresets: DEFAULT_SUMMARY_PRESETS.map((item) => ({ ...item })),
                        }))
                      }
                      className="text-xs font-semibold text-[#6D428F] hover:text-[#6D428F] cursor-pointer"
                    >
                      Reset 5 Presets
                    </button>
                  </div>

                  {draftSettings.summaryPresets.map((preset, idx) => (
                    <div
                      key={preset.id}
                      className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-4 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#544B7D] mb-1">
                            Preset 0{idx + 1} Title
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={preset.title}
                            onChange={(e) => {
                              const value = e.target.value;
                              setDraftSettings((prev) => {
                                const next = prev.summaryPresets.map((p, i) =>
                                  i === idx ? { ...p, title: value } : p
                                );
                                return { ...prev, summaryPresets: next };
                              });
                            }}
                            className="w-full rounded-lg border border-[var(--border-warm)] ef-input px-3 py-1.5 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#544B7D] mb-1">
                            Short Label / Angle
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={preset.angle}
                            onChange={(e) => {
                              const value = e.target.value;
                              setDraftSettings((prev) => {
                                const next = prev.summaryPresets.map((p, i) =>
                                  i === idx ? { ...p, angle: value } : p
                                );
                                return { ...prev, summaryPresets: next };
                              });
                            }}
                            className="w-full rounded-lg border border-[var(--border-warm)] ef-input px-3 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#544B7D] mb-1">
                          English Summary (EN)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={420}
                          value={preset.en}
                          onChange={(e) => {
                            const value = e.target.value;
                            setDraftSettings((prev) => {
                              const next = prev.summaryPresets.map((p, i) =>
                                i === idx ? { ...p, en: value } : p
                              );
                              return { ...prev, summaryPresets: next };
                            });
                          }}
                          className="w-full rounded-lg border border-[var(--border-warm)] ef-input px-3 py-1.5 text-xs leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6D428F] mb-1">
                          Bengali Meaning (বাংলা)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={420}
                          value={preset.bn}
                          onChange={(e) => {
                            const value = e.target.value;
                            setDraftSettings((prev) => {
                              const next = prev.summaryPresets.map((p, i) =>
                                i === idx ? { ...p, bn: value } : p
                              );
                              return { ...prev, summaryPresets: next };
                            });
                          }}
                          className="w-full rounded-lg border border-[var(--border-warm)] ef-input px-3 py-1.5 text-xs leading-relaxed"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 5: PROFILE DEFAULTS, JSON BACKUP & DISABLED CLOUDFLARE SLOT */}
              {activeTab === 'profile-backup' && (
                <div className="space-y-4">
                  {/* Editable Pre-Filled Profile Defaults */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                          Pre-Filled Profile Defaults
                        </h3>
                        <p className="text-xs text-[#544B7D]">
                          Update default identity fields for quick resets or apply immediately to
                          your active CV.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSettings((prev) => ({
                              ...prev,
                              profileDefaults: { ...DEFAULT_PROFILE_DEFAULTS },
                            }))
                          }
                          className="text-xs font-semibold text-[#544B7D] hover:text-[#2B207E] cursor-pointer"
                        >
                          Reset Defaults
                        </button>
                        {onApplyProfileDefaultsToCV && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyProfileDefaultsToCV(draftSettings.profileDefaults);
                              showNotice('ok', 'Applied profile defaults to your active CV.');
                            }}
                            className="btn-mb-matcha h-8 inline-flex items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Apply to Active CV
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {(
                        [
                          ['fullName', 'Full Name', 100],
                          ['jobTitle', 'Default Job Title', 120],
                          ['companyName', 'Primary Company', 100],
                          ['secondaryCompanyName', 'Secondary Company', 100],
                          ['email', 'Email Address', 120],
                          ['phone', 'Phone Number', 40],
                          ['city', 'City / Postal Code', 60],
                          ['country', 'Country', 60],
                          ['address', 'Street Address', 140],
                          ['defaultPhotoUrl', 'Default Photo URL (/assets/... or https://)', 260],
                        ] as const
                      ).map(([fieldKey, label, maxLen]) => (
                        <div key={fieldKey}>
                          <label className="block font-semibold text-[#544B7D] mb-1">
                            {label}
                          </label>
                          <input
                            type="text"
                            maxLength={maxLen}
                            value={draftSettings.profileDefaults[fieldKey]}
                            onChange={(e) =>
                              setDraftSettings((prev) => ({
                                ...prev,
                                profileDefaults: {
                                  ...prev.profileDefaults,
                                  [fieldKey]: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-[var(--border-warm)] ef-input px-3 py-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* JSON Export / Validated Import Backup */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-3">
                    <div>
                      <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                        JSON Export / Import Backup
                      </h3>
                      <p className="text-xs text-[#544B7D]">
                        Imports are capped at 256 KB, validated against the CareerCanvas admin
                        schema, sanitized, and checked for unsafe URLs or disallowed keys.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleExportBackupJSON}
                        className="btn-mb-sea h-9 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-bold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export Admin JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn-mb-slate h-9 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Import &amp; Validate JSON
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleImportBackupFile}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Disabled-For-Now Cloudflare Sync Config Slot */}
                  <div className="rounded-[18px] border border-[var(--border-warm)] bento-plate p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Cloud className="w-4 h-4 text-[#6D428F]" />
                        <h3 className="font-editorial text-base font-semibold text-[#2B207E]">
                          Cloudflare Sync Slot
                        </h3>
                      </div>
                      <span className="rounded-md border border-[#C99F6D] bg-[#F3E2CA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#734A22]">
                        Disabled for Now
                      </span>
                    </div>
                    <p className="text-xs text-[#544B7D] leading-relaxed">
                      {draftSettings.cloudflareSync.notes}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 opacity-75">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#544B7D] mb-1">
                          Future Cloudflare Worker Endpoint (HTTPS)
                        </label>
                        <input
                          type="url"
                          disabled
                          value={draftSettings.cloudflareSync.workerEndpointPlaceholder}
                          placeholder="https://api.example.workers.dev/cv-sync (inactive)"
                          className="w-full rounded-xl border border-[var(--border-warm)] bg-[#EDF0E5] px-3 py-2 text-xs text-[#544B7D] cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#544B7D] mb-1">
                          Planned Storage Binding Label
                        </label>
                        <input
                          type="text"
                          disabled
                          value={draftSettings.cloudflareSync.storageBindingLabel}
                          className="w-full rounded-xl border border-[var(--border-warm)] bg-[#EDF0E5] px-3 py-2 font-mono text-xs text-[#544B7D] cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Persistent Bottom Save Bar */}
            <div className="bg-gradient-to-b from-[#FCFBF5] to-[#F2ECF8] border-t border-[var(--border-warm)] px-5 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold min-h-[20px]">
                {statusNotice ? (
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      statusNotice.kind === 'ok' ? 'text-[#2F4A20]' : 'text-red-700'
                    }`}
                  >
                    {statusNotice.kind === 'ok' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    {statusNotice.text}
                  </span>
                ) : (
                  <span className="text-[#544B7D] font-normal">
                    Last saved: {new Date(draftSettings.updatedAt).toLocaleString()}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="btn-mb-slate h-9 inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={handleSaveAll}
                  className="btn-mb-lemon h-9 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Admin Changes
                </button>
              </div>
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  );
};
