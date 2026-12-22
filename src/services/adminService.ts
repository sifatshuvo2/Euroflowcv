import { PaperFinish, RoleTone, TEMPLATE_CATALOG, TemplateId } from '../types/cv';
import { SummarySuggestion } from '../utils/roleSuggestions';

/**
 * =========================================================================
 * ISOLATED MASTER ADMIN LOCAL DEV GATE & CONFIGURATION
 * -------------------------------------------------------------------------
 * WARNING: Browser-only checks cannot protect private data on a public site.
 * Real server-side authentication (with hashed credentials & server-issued
 * sessions) is REQUIRED before exposing admin routes or shared APIs publicly.
 *
 * Zero plaintext passwords or private API secrets live in client code:
 * - If `MASTER_ADMIN_DEV_GATE.passcodeHash` is set to a real 64-char SHA-256
 *   hex digest in a controlled local build, sign-in compares hashes using a
 *   constant-time helper.
 * - While it stays the placeholder string, the one-time local setup claim
 *   derives a 150,000-iteration PBKDF2-SHA256 hash stored in a namespaced
 *   localStorage key (`careercanvas_isolated_admin_v1`) and locks itself.
 * =========================================================================
 */

export const MASTER_ADMIN_DEV_GATE = {
  email: 'admin@careercanvas.local',
  // Keep a SHA-256 hex digest here in controlled builds — never a plaintext password.
  passcodeHash: 'replace_with_sha256_hex_hash_in_production',
  isLocalOnly: true,
} as const;

export const ADMIN_CONFIG = {
  configuredAdminEmail: MASTER_ADMIN_DEV_GATE.email,
  minPasswordLength: 10,
  pbkdf2Iterations: 150000,
  maxImportBytes: 256 * 1024, // Strict 256 KB limit for admin JSON backup imports
  schemaVersion: 2,
} as const;

export interface AdminSession {
  id: string;
  email: string;
  displayName: string;
  role: 'admin';
  signedInAt: string;
  mode: 'isolated-local';
}

export interface BrandConfig {
  appNamePrefix: string; // "Career"
  firstLetter: string; // "C"
  firstLetterColor: string; // "#0F4E77"
  middleText: string; // "areer"
  secondLetter: string; // "C"
  secondLetterColor: string; // "#89A377"
  endText: string; // "anvas"
  footerAttribution: string;
}

export interface PaletteTokens {
  seaBlue: string; // #0F4E77
  lemonade: string; // #FBD271
  matcha: string; // #89A377
  honeyDrizzle: string; // #E7BD8B
  coffeeGrounds: string; // #372516
}

export interface AdminProfileDefaults {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  address: string;
  companyName: string;
  secondaryCompanyName: string;
  defaultPhotoUrl: string;
}

export interface CloudflareSyncConfigSlot {
  enabled: false;
  provider: 'cloudflare';
  workerEndpointPlaceholder: string;
  storageBindingLabel: string;
  notes: string;
}

export interface FutureCountryPricingTier {
  regionCode: string;
  regionName: string;
  currency: string;
  suggestedMonthly: string;
  status: 'planned-inactive';
}

export interface AdminSystemSettings {
  schemaVersion: number;
  defaultTemplate: TemplateId;
  defaultPaperFinish: PaperFinish;
  defaultRoleTone: RoleTone;
  requireAccountForExport: boolean;
  enableWordExport: boolean;
  announcementBanner: string;
  brand: BrandConfig;
  palette: PaletteTokens;
  hiddenTemplateIds: TemplateId[];
  summaryPresets: SummarySuggestion[];
  profileDefaults: AdminProfileDefaults;
  cloudflareSync: CloudflareSyncConfigSlot;
  /**
   * Extension hook for future phase — strictly disabled so all downloads
   * remain 100% free with an account and never blocked by a paywall.
   */
  futurePricingHooks: {
    enabled: false;
    providerSlot: 'none' | 'stripe' | 'sslcommerz';
    countryTiers: FutureCountryPricingTier[];
  };
  updatedAt: string;
}

export interface PlatformAdminStats {
  registeredUserAccounts: number;
  totalSavedResumes: number;
  visibleTemplateCount: number;
  hiddenTemplateCount: number;
  hasRecoverySnapshot: boolean;
  adminInitialized: boolean;
  devGateHashConfigured: boolean;
}

interface StoredIsolatedAdminCredential {
  id: string;
  email: string;
  displayName: string;
  saltHex: string;
  passwordHashHex: string;
  createdAt: string;
}

// Strict namespaced localStorage keys
export const ADMIN_STORAGE_KEYS = {
  credential: 'careercanvas_isolated_admin_v1',
  settings: 'careercanvas_admin_system_settings_v1',
  accounts: 'careercanvas_local_accounts_v1',
  userCvsPrefix: 'careercanvas_user_cvs_v1_',
  recovery: 'careercanvas_autosave_recovery_v1',
} as const;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const SHA256_HEX_RE = /^[0-9a-f]{64}$/i;
const VALID_TEMPLATE_IDS = new Set<string>(TEMPLATE_CATALOG.map((t) => t.id));
const VALID_PAPER_FINISHES = new Set<PaperFinish>(['crisp', 'matte']);
const VALID_ROLE_TONES = new Set<RoleTone>([
  'international-standard',
  'international-corporate',
  'academic-research',
]);
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  appNamePrefix: 'CareerCanvas',
  firstLetter: 'C',
  firstLetterColor: '#0F4E77',
  middleText: 'areer',
  secondLetter: 'C',
  secondLetterColor: '#89A377',
  endText: 'anvas',
  footerAttribution: 'Web Page Creator: Shikkat Hossain Shuvo | Powered By: Sanaf Creative',
};

export const DEFAULT_PALETTE_TOKENS: PaletteTokens = {
  seaBlue: '#0F4E77',
  lemonade: '#FBD271',
  matcha: '#89A377',
  honeyDrizzle: '#E7BD8B',
  coffeeGrounds: '#372516',
};

export const DEFAULT_SUMMARY_PRESETS: SummarySuggestion[] = [
  {
    id: 'executive',
    title: '1. Executive',
    angle: 'Selected by default',
    en: 'Accomplished Proprietor & Operations Manager driving reliable business growth, digital workflow excellence, and high-performance team leadership.',
    bn: 'নির্ভরযোগ্য ব্যবসায়িক প্রবৃদ্ধি, ডিজিটাল ওয়ার্কফ্লো দক্ষতা এবং উচ্চ-কার্যক্ষম দল পরিচালনায় অভিজ্ঞ প্রোপ্রাইটর ও অপারেশনস ম্যানেজার।',
  },
  {
    id: 'operations-strategy',
    title: '2. Operations Strategy',
    angle: 'Efficiency & Clients',
    en: 'Results-driven leader with hands-on experience delivering strategic operational efficiency, client relations, and modern workflows.',
    bn: 'কৌশলগত অপারেশনাল দক্ষতা, ক্লায়েন্ট সম্পর্ক এবং আধুনিক ওয়ার্কফ্লো পরিচালনায় বাস্তব অভিজ্ঞতাসম্পন্ন ফলাফল-ভিত্তিক নেতৃত্ব।',
  },
  {
    id: 'business-growth',
    title: '3. Business Growth',
    angle: 'Scale & Output',
    en: 'Entrepreneurial leader skilled in streamlining processes, scaling multi-disciplinary teams, and maximizing operational output.',
    bn: 'কার্যপ্রণালী সহজীকরণ, বহুমুখী দল সম্প্রসারণ এবং অপারেশনাল উৎপাদনশীলতা সর্বোচ্চ পর্যায়ে নিতে দক্ষ উদ্যোক্তা ও নেতৃত্ব।',
  },
  {
    id: 'project-leadership',
    title: '4. Project Leadership',
    angle: 'Digital & Agile',
    en: 'Specialized in digital workflow management, cross-functional team coordination, and agile execution.',
    bn: 'ডিজিটাল ওয়ার্কফ্লো ব্যবস্থাপনা, ক্রস-ফাংশনাল দল সমন্বয় এবং দ্রুত ও কার্যকর প্রজেক্ট বাস্তবায়নে বিশেষজ্ঞ।',
  },
  {
    id: 'general-management',
    title: '5. General Management',
    angle: 'Brand & Oversight',
    en: 'End-to-end operational oversight, client relationship management, and strategic brand growth.',
    bn: 'সামগ্রিক অপারেশনাল তদারকি, ক্লায়েন্ট সম্পর্ক ব্যবস্থাপনা এবং কৌশলগত ব্র্যান্ড প্রবৃদ্ধিতে অভিজ্ঞ।',
  },
];

export const DEFAULT_PROFILE_DEFAULTS: AdminProfileDefaults = {
  fullName: 'SHIKKAT HOSSAIN SHUVO',
  jobTitle: 'Proprietor / CEO — Operations & Management',
  email: 'sshikkat@gmail.com',
  phone: '+880 1988090202',
  city: 'Dhaka-1212',
  country: 'Bangladesh',
  address: 'H-10, Road-10, Niketon, Gulshan-1',
  companyName: 'SANAF CREATIVE',
  secondaryCompanyName: 'GALAXY TRAVEL CONSULTANCY',
  defaultPhotoUrl: '/assets/aistudio/IMG_20261215_121927_5bc24316.png',
};

export const DEFAULT_CLOUDFLARE_SYNC_SLOT: CloudflareSyncConfigSlot = {
  enabled: false,
  provider: 'cloudflare',
  workerEndpointPlaceholder: '',
  storageBindingLabel: 'CAREERCANVAS_D1_KV',
  notes:
    'Disabled for now. Never store Cloudflare API tokens in localStorage — keep tokens and session verification strictly inside server-side Worker secrets.',
};

export const DEFAULT_ADMIN_SYSTEM_SETTINGS: AdminSystemSettings = {
  schemaVersion: ADMIN_CONFIG.schemaVersion,
  defaultTemplate: 'classic-clear',
  defaultPaperFinish: 'crisp',
  defaultRoleTone: 'international-standard',
  requireAccountForExport: true,
  enableWordExport: true,
  announcementBanner: '',
  brand: { ...DEFAULT_BRAND_CONFIG },
  palette: { ...DEFAULT_PALETTE_TOKENS },
  hiddenTemplateIds: [],
  summaryPresets: DEFAULT_SUMMARY_PRESETS.map((item) => ({ ...item })),
  profileDefaults: { ...DEFAULT_PROFILE_DEFAULTS },
  cloudflareSync: { ...DEFAULT_CLOUDFLARE_SYNC_SLOT },
  futurePricingHooks: {
    enabled: false,
    providerSlot: 'none',
    countryTiers: [
      {
        regionCode: 'EU',
        regionName: 'European Union (SEPA)',
        currency: 'EUR',
        suggestedMonthly: '€0 (Free Phase)',
        status: 'planned-inactive',
      },
      {
        regionCode: 'BD',
        regionName: 'Bangladesh (Local)',
        currency: 'BDT',
        suggestedMonthly: '৳0 (Free Phase)',
        status: 'planned-inactive',
      },
      {
        regionCode: 'US',
        regionName: 'United States & Global',
        currency: 'USD',
        suggestedMonthly: '$0 (Free Phase)',
        status: 'planned-inactive',
      },
      {
        regionCode: 'UK',
        regionName: 'United Kingdom',
        currency: 'GBP',
        suggestedMonthly: '£0 (Free Phase)',
        status: 'planned-inactive',
      },
    ],
  },
  updatedAt: new Date().toISOString(),
};

// Isolated Admin Session lives STRICTLY in JS memory (never written to localStorage/sessionStorage)
let inMemoryAdminSession: AdminSession | null = null;

// -------------------- Safe Sanitization & Validation Helpers --------------------

export function sanitizePlainText(input: unknown, fallback: string, maxLen: number): string {
  if (typeof input !== 'string') return fallback;
  // Remove ASCII control characters (except standard space) to prevent weird rendering issues
  const cleaned = input.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

export function sanitizeOptionalText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function sanitizeHexColor(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim().toUpperCase();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function sanitizeSafeImageUrl(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  // Allow only relative /assets/ paths or explicit https/http URLs — block javascript:, vbscript:, data:text/html, etc.
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..')) {
    return trimmed.slice(0, 260);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 320);
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function sanitizeOptionalEndpointUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.origin + parsed.pathname.slice(0, 120);
    }
  } catch {
    return '';
  }
  return '';
}

function hasDangerousKeys(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousKeys(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(key)) return true;
    if (hasDangerousKeys(obj[key], depth + 1)) return true;
  }
  return false;
}

export function normalizeAdminSystemSettings(raw: unknown): AdminSystemSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid configuration format: expected a JSON object.');
  }
  if (hasDangerousKeys(raw)) {
    throw new Error('Rejected JSON payload containing disallowed object keys.');
  }

  const src = raw as Record<string, unknown>;
  const rawBrand =
    src.brand && typeof src.brand === 'object' && !Array.isArray(src.brand)
      ? (src.brand as Record<string, unknown>)
      : {};
  const rawPalette =
    src.palette && typeof src.palette === 'object' && !Array.isArray(src.palette)
      ? (src.palette as Record<string, unknown>)
      : {};
  const rawProfile =
    src.profileDefaults &&
    typeof src.profileDefaults === 'object' &&
    !Array.isArray(src.profileDefaults)
      ? (src.profileDefaults as Record<string, unknown>)
      : {};
  const rawCf =
    src.cloudflareSync &&
    typeof src.cloudflareSync === 'object' &&
    !Array.isArray(src.cloudflareSync)
      ? (src.cloudflareSync as Record<string, unknown>)
      : {};

  const defaultTemplate: TemplateId =
    typeof src.defaultTemplate === 'string' && VALID_TEMPLATE_IDS.has(src.defaultTemplate)
      ? (src.defaultTemplate as TemplateId)
      : DEFAULT_ADMIN_SYSTEM_SETTINGS.defaultTemplate;

  const defaultPaperFinish: PaperFinish =
    typeof src.defaultPaperFinish === 'string' &&
    VALID_PAPER_FINISHES.has(src.defaultPaperFinish as PaperFinish)
      ? (src.defaultPaperFinish as PaperFinish)
      : DEFAULT_ADMIN_SYSTEM_SETTINGS.defaultPaperFinish;

  const defaultRoleTone: RoleTone =
    typeof src.defaultRoleTone === 'string' &&
    VALID_ROLE_TONES.has(src.defaultRoleTone as RoleTone)
      ? (src.defaultRoleTone as RoleTone)
      : DEFAULT_ADMIN_SYSTEM_SETTINGS.defaultRoleTone;

  // Ensure at least 1 template always remains visible
  const rawHidden = Array.isArray(src.hiddenTemplateIds) ? src.hiddenTemplateIds : [];
  const dedupedHidden = Array.from(
    new Set(
      rawHidden.filter(
        (id): id is TemplateId => typeof id === 'string' && VALID_TEMPLATE_IDS.has(id)
      )
    )
  ).slice(0, Math.max(0, TEMPLATE_CATALOG.length - 1));

  // Normalize exactly 5 AI summary presets (EN | বাংলা)
  const rawPresets = Array.isArray(src.summaryPresets) ? src.summaryPresets : [];
  const normalizedPresets: SummarySuggestion[] = DEFAULT_SUMMARY_PRESETS.map((fallback, idx) => {
    const candidate = rawPresets[idx];
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      return { ...fallback };
    }
    const c = candidate as Record<string, unknown>;
    return {
      id: sanitizePlainText(c.id, fallback.id, 40).replace(/[^a-zA-Z0-9_-]/g, ''),
      title: sanitizePlainText(c.title, fallback.title, 60),
      angle: sanitizePlainText(c.angle, fallback.angle, 40),
      en: sanitizePlainText(c.en, fallback.en, 420),
      bn: sanitizePlainText(c.bn, fallback.bn, 420),
    };
  });

  const safeDefaultTemplate = dedupedHidden.includes(defaultTemplate)
    ? (TEMPLATE_CATALOG.find((t) => !dedupedHidden.includes(t.id))?.id ?? 'classic-clear')
    : defaultTemplate;

  const rawFirst = sanitizePlainText(rawBrand.firstLetter, DEFAULT_BRAND_CONFIG.firstLetter, 2);
  const rawMid = sanitizePlainText(rawBrand.middleText, DEFAULT_BRAND_CONFIG.middleText, 24);
  const rawSecond = sanitizePlainText(rawBrand.secondLetter, DEFAULT_BRAND_CONFIG.secondLetter, 2);
  const rawEnd = sanitizePlainText(rawBrand.endText, DEFAULT_BRAND_CONFIG.endText, 24);

  return {
    schemaVersion: ADMIN_CONFIG.schemaVersion,
    defaultTemplate: safeDefaultTemplate,
    defaultPaperFinish,
    defaultRoleTone,
    requireAccountForExport:
      typeof src.requireAccountForExport === 'boolean'
        ? src.requireAccountForExport
        : DEFAULT_ADMIN_SYSTEM_SETTINGS.requireAccountForExport,
    enableWordExport:
      typeof src.enableWordExport === 'boolean'
        ? src.enableWordExport
        : DEFAULT_ADMIN_SYSTEM_SETTINGS.enableWordExport,
    announcementBanner: sanitizeOptionalText(src.announcementBanner, 180),
    brand: {
      appNamePrefix: `${rawFirst}${rawMid}${rawSecond}${rawEnd}`,
      firstLetter: rawFirst,
      firstLetterColor: sanitizeHexColor(
        rawBrand.firstLetterColor,
        DEFAULT_BRAND_CONFIG.firstLetterColor
      ),
      middleText: rawMid,
      secondLetter: rawSecond,
      secondLetterColor: sanitizeHexColor(
        rawBrand.secondLetterColor,
        DEFAULT_BRAND_CONFIG.secondLetterColor
      ),
      endText: rawEnd,
      footerAttribution: sanitizePlainText(
        rawBrand.footerAttribution,
        DEFAULT_BRAND_CONFIG.footerAttribution,
        140
      ),
    },
    palette: {
      seaBlue: sanitizeHexColor(rawPalette.seaBlue, DEFAULT_PALETTE_TOKENS.seaBlue),
      lemonade: sanitizeHexColor(rawPalette.lemonade, DEFAULT_PALETTE_TOKENS.lemonade),
      matcha: sanitizeHexColor(rawPalette.matcha, DEFAULT_PALETTE_TOKENS.matcha),
      honeyDrizzle: sanitizeHexColor(rawPalette.honeyDrizzle, DEFAULT_PALETTE_TOKENS.honeyDrizzle),
      coffeeGrounds: sanitizeHexColor(
        rawPalette.coffeeGrounds,
        DEFAULT_PALETTE_TOKENS.coffeeGrounds
      ),
    },
    hiddenTemplateIds: dedupedHidden,
    summaryPresets: normalizedPresets,
    profileDefaults: {
      fullName: sanitizePlainText(rawProfile.fullName, DEFAULT_PROFILE_DEFAULTS.fullName, 100),
      jobTitle: sanitizePlainText(rawProfile.jobTitle, DEFAULT_PROFILE_DEFAULTS.jobTitle, 120),
      email: sanitizePlainText(rawProfile.email, DEFAULT_PROFILE_DEFAULTS.email, 120),
      phone: sanitizePlainText(rawProfile.phone, DEFAULT_PROFILE_DEFAULTS.phone, 40),
      city: sanitizePlainText(rawProfile.city, DEFAULT_PROFILE_DEFAULTS.city, 60),
      country: sanitizePlainText(rawProfile.country, DEFAULT_PROFILE_DEFAULTS.country, 60),
      address: sanitizePlainText(rawProfile.address, DEFAULT_PROFILE_DEFAULTS.address, 140),
      companyName: sanitizePlainText(
        rawProfile.companyName,
        DEFAULT_PROFILE_DEFAULTS.companyName,
        100
      ),
      secondaryCompanyName: sanitizePlainText(
        rawProfile.secondaryCompanyName,
        DEFAULT_PROFILE_DEFAULTS.secondaryCompanyName,
        100
      ),
      defaultPhotoUrl: sanitizeSafeImageUrl(
        rawProfile.defaultPhotoUrl,
        DEFAULT_PROFILE_DEFAULTS.defaultPhotoUrl
      ),
    },
    cloudflareSync: {
      // Strictly disabled in current local-only phase
      enabled: false,
      provider: 'cloudflare',
      workerEndpointPlaceholder: sanitizeOptionalEndpointUrl(rawCf.workerEndpointPlaceholder),
      storageBindingLabel: sanitizePlainText(
        rawCf.storageBindingLabel,
        DEFAULT_CLOUDFLARE_SYNC_SLOT.storageBindingLabel,
        48
      ).replace(/[^a-zA-Z0-9_-]/g, ''),
      notes: DEFAULT_CLOUDFLARE_SYNC_SLOT.notes,
    },
    futurePricingHooks: {
      ...DEFAULT_ADMIN_SYSTEM_SETTINGS.futurePricingHooks,
      enabled: false,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function applyPaletteTokensToDocument(settings: AdminSystemSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--brand-sea', sanitizeHexColor(settings.palette.seaBlue, '#0F4E77'));
  root.style.setProperty('--brand-lemon', sanitizeHexColor(settings.palette.lemonade, '#FBD271'));
  root.style.setProperty('--brand-matcha', sanitizeHexColor(settings.palette.matcha, '#89A377'));
  root.style.setProperty(
    '--brand-honey',
    sanitizeHexColor(settings.palette.honeyDrizzle, '#E7BD8B')
  );
  root.style.setProperty(
    '--brand-coffee',
    sanitizeHexColor(settings.palette.coffeeGrounds, '#372516')
  );
  root.style.setProperty(
    '--ink-primary',
    sanitizeHexColor(settings.palette.coffeeGrounds, '#372516')
  );
  root.style.setProperty('--ink-amber', sanitizeHexColor(settings.palette.seaBlue, '#0F4E77'));
}

// -------------------- Crypto Helpers (SHA-256 & PBKDF2-SHA256) --------------------

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export function isDevGateHashConfigured(): boolean {
  return SHA256_HEX_RE.test(MASTER_ADMIN_DEV_GATE.passcodeHash);
}

async function deriveAdminHash(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: ADMIN_CONFIG.pbkdf2Iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

// -------------------- Credential & Session Management --------------------

function loadStoredAdminCredential(): StoredIsolatedAdminCredential | null {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.credential);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      typeof parsed.saltHex === 'string' &&
      typeof parsed.passwordHashHex === 'string'
    ) {
      return parsed as StoredIsolatedAdminCredential;
    }
    return null;
  } catch {
    return null;
  }
}

export function isMainAdminInitialized(): boolean {
  return isDevGateHashConfigured() || Boolean(loadStoredAdminCredential());
}

export function getActiveAdminSession(): AdminSession | null {
  return inMemoryAdminSession;
}

export function signOutAdminSession(): void {
  inMemoryAdminSession = null;
}

/**
 * One-time isolated Main Admin initialization (locks itself once claimed).
 */
export async function initializeMainAdminAccount(params: {
  email: string;
  displayName: string;
  password: string;
}): Promise<AdminSession> {
  if (isMainAdminInitialized()) {
    throw new Error(
      'Master Admin Gate is already initialized. Please sign in with your admin credentials.'
    );
  }
  const email = params.email.trim().toLowerCase();
  const displayName = sanitizePlainText(params.displayName, 'Master Administrator', 60);
  const password = params.password;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid Master Admin email address.');
  }
  if (password.length < ADMIN_CONFIG.minPasswordLength) {
    throw new Error(
      `Admin passcode must be at least ${ADMIN_CONFIG.minPasswordLength} characters long.`
    );
  }

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const saltHex = bytesToHex(salt);
  const passwordHashHex = await deriveAdminHash(password, saltHex);

  const record: StoredIsolatedAdminCredential = {
    id: `adm_${Date.now().toString(36)}`,
    email,
    displayName,
    saltHex,
    passwordHashHex,
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(ADMIN_STORAGE_KEYS.credential, JSON.stringify(record));

  inMemoryAdminSession = {
    id: record.id,
    email: record.email,
    displayName: record.displayName,
    role: 'admin',
    signedInAt: new Date().toISOString(),
    mode: 'isolated-local',
  };
  return inMemoryAdminSession;
}

/**
 * Isolated Master Admin Sign-In:
 * - Compares SHA-256 hex digest when `MASTER_ADMIN_DEV_GATE.passcodeHash` is configured
 * - Otherwise verifies against the one-time PBKDF2-SHA256 local credential record
 */
export async function signInMainAdmin(params: {
  email: string;
  password: string;
}): Promise<AdminSession> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (isDevGateHashConfigured()) {
    if (email !== MASTER_ADMIN_DEV_GATE.email.toLowerCase()) {
      throw new Error('Invalid Master Admin credentials.');
    }
    const candidateDigest = await sha256Hex(password);
    if (!timingSafeEqualHex(candidateDigest.toLowerCase(), MASTER_ADMIN_DEV_GATE.passcodeHash.toLowerCase())) {
      throw new Error('Invalid Master Admin credentials.');
    }
    inMemoryAdminSession = {
      id: 'adm_dev_gate',
      email: MASTER_ADMIN_DEV_GATE.email,
      displayName: 'Master Administrator',
      role: 'admin',
      signedInAt: new Date().toISOString(),
      mode: 'isolated-local',
    };
    return inMemoryAdminSession;
  }

  const stored = loadStoredAdminCredential();
  if (!stored) {
    throw new Error('Master Admin Account has not been initialized yet.');
  }
  if (stored.email !== email) {
    throw new Error(
      'Invalid Master Admin credentials. Regular user accounts cannot access Admin Panel.'
    );
  }
  const candidateHash = await deriveAdminHash(password, stored.saltHex);
  if (!timingSafeEqualHex(candidateHash, stored.passwordHashHex)) {
    throw new Error('Invalid Master Admin credentials.');
  }

  inMemoryAdminSession = {
    id: stored.id,
    email: stored.email,
    displayName: stored.displayName,
    role: 'admin',
    signedInAt: new Date().toISOString(),
    mode: 'isolated-local',
  };
  return inMemoryAdminSession;
}

// -------------------- Settings Persistence & Validated JSON Backup --------------------

export function loadAdminSystemSettings(): AdminSystemSettings {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_ADMIN_SYSTEM_SETTINGS;
    if (raw.length > ADMIN_CONFIG.maxImportBytes) return DEFAULT_ADMIN_SYSTEM_SETTINGS;
    const parsed = JSON.parse(raw);
    return normalizeAdminSystemSettings(parsed);
  } catch {
    return DEFAULT_ADMIN_SYSTEM_SETTINGS;
  }
}

export function saveAdminSystemSettings(
  next: Omit<AdminSystemSettings, 'updatedAt' | 'schemaVersion'>
): AdminSystemSettings {
  if (!inMemoryAdminSession || inMemoryAdminSession.role !== 'admin') {
    throw new Error('Unauthorized: Active Master Admin session required.');
  }
  const finalized = normalizeAdminSystemSettings(next);
  try {
    localStorage.setItem(ADMIN_STORAGE_KEYS.settings, JSON.stringify(finalized));
  } catch {
    throw new Error('Could not save settings to local browser storage (quota exceeded).');
  }
  applyPaletteTokensToDocument(finalized);
  return finalized;
}

export function resetAdminSystemSettingsToDefaults(): AdminSystemSettings {
  if (!inMemoryAdminSession || inMemoryAdminSession.role !== 'admin') {
    throw new Error('Unauthorized: Active Master Admin session required.');
  }
  const fresh = normalizeAdminSystemSettings(DEFAULT_ADMIN_SYSTEM_SETTINGS);
  try {
    localStorage.setItem(ADMIN_STORAGE_KEYS.settings, JSON.stringify(fresh));
  } catch {
    // Ignore quota issues on reset
  }
  applyPaletteTokensToDocument(fresh);
  return fresh;
}

export function exportAdminConfigJSON(settings: AdminSystemSettings): string {
  const payload = {
    app: 'CareerCanvas',
    exportType: 'careercanvas-admin-config',
    schemaVersion: ADMIN_CONFIG.schemaVersion,
    exportedAt: new Date().toISOString(),
    settings: normalizeAdminSystemSettings(settings),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateAdminConfigJSON(rawJsonText: string): AdminSystemSettings {
  if (typeof rawJsonText !== 'string' || !rawJsonText.trim()) {
    throw new Error('Import file is empty.');
  }
  const byteSize = new TextEncoder().encode(rawJsonText).length;
  if (byteSize > ADMIN_CONFIG.maxImportBytes) {
    throw new Error(
      `Import rejected: file exceeds the ${Math.round(ADMIN_CONFIG.maxImportBytes / 1024)} KB safety limit.`
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('Invalid JSON syntax. Please select a valid CareerCanvas admin backup file.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup structure: expected a JSON object.');
  }
  if (hasDangerousKeys(parsed)) {
    throw new Error('Import rejected: disallowed object keys detected.');
  }
  const envelope = parsed as Record<string, unknown>;
  if (envelope.exportType !== 'careercanvas-admin-config' || !envelope.settings) {
    throw new Error(
      'Schema mismatch: file must be a CareerCanvas Master Admin config backup ("careercanvas-admin-config").'
    );
  }
  return normalizeAdminSystemSettings(envelope.settings);
}

export function collectPlatformAdminStats(): PlatformAdminStats {
  let registeredUserAccounts = 0;
  let totalSavedResumes = 0;
  let hasRecoverySnapshot = false;

  try {
    const rawAccounts = localStorage.getItem(ADMIN_STORAGE_KEYS.accounts);
    if (rawAccounts) {
      const parsed = JSON.parse(rawAccounts);
      if (Array.isArray(parsed)) registeredUserAccounts = parsed.length;
    }

    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key.startsWith(ADMIN_STORAGE_KEYS.userCvsPrefix)) {
        const rawList = localStorage.getItem(key);
        if (rawList) {
          const arr = JSON.parse(rawList);
          if (Array.isArray(arr)) totalSavedResumes += arr.length;
        }
      }
      if (key === ADMIN_STORAGE_KEYS.recovery) {
        hasRecoverySnapshot = Boolean(localStorage.getItem(key));
      }
    }
  } catch {
    // Ignore parse errors
  }

  const activeSettings = loadAdminSystemSettings();
  const hiddenCount = activeSettings.hiddenTemplateIds.length;

  return {
    registeredUserAccounts,
    totalSavedResumes,
    visibleTemplateCount: Math.max(1, TEMPLATE_CATALOG.length - hiddenCount),
    hiddenTemplateCount: hiddenCount,
    hasRecoverySnapshot,
    adminInitialized: isMainAdminInitialized(),
    devGateHashConfigured: isDevGateHashConfigured(),
  };
}
