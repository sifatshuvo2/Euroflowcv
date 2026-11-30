import { CVState } from '../types/cv';
import { createId, normalizeCVState } from '../store/cvState';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  provider: 'email' | 'google';
  createdAt: string;
}

export interface SavedCVRecord {
  id: string;
  userId: string;
  title: string;
  updatedAt: string;
  state: CVState;
}

interface LocalAccountRecord {
  id: string;
  email: string;
  fullName: string;
  provider: 'email' | 'google';
  saltHex?: string;
  passwordHashHex?: string;
  createdAt: string;
}

const ACCOUNTS_STORAGE_KEY = 'euroflow_local_accounts_v1';
const ACTIVE_USER_ID_KEY = 'euroflow_active_user_id_v1';
const USER_CVS_PREFIX = 'euroflow_user_cvs_v1_';

/**
 * Optional Supabase configuration from environment variables (never hardcoded).
 * When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured in .env / Vercel,
 * authentication calls use Supabase GoTrue REST endpoints directly.
 */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && /^https:\/\/.+/.test(SUPABASE_URL));
}

// Keep any Supabase access token strictly in JS memory (never written to localStorage)
let inMemoryAccessToken: string | null = null;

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

/**
 * Hashes password client-side using Web Crypto PBKDF2-SHA256 (100,000 iterations)
 * for local preview accounts when Supabase is not yet connected.
 */
async function hashPasswordPBKDF2(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function loadLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: LocalAccountRecord[]): void {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

function toPublicUser(rec: LocalAccountRecord): AuthUser {
  return {
    id: rec.id,
    email: rec.email,
    fullName: rec.fullName,
    provider: rec.provider,
    createdAt: rec.createdAt,
  };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Restores active user profile on reload (non-secret local user ID lookup).
 */
export function getInitialSessionUser(): AuthUser | null {
  try {
    const activeId = sessionStorage.getItem(ACTIVE_USER_ID_KEY);
    if (!activeId) return null;
    const accounts = loadLocalAccounts();
    const match = accounts.find((a) => a.id === activeId);
    return match ? toPublicUser(match) : null;
  } catch {
    return null;
  }
}

function persistSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      sessionStorage.setItem(ACTIVE_USER_ID_KEY, userId);
    } else {
      sessionStorage.removeItem(ACTIVE_USER_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * #1 Email + Password Sign Up (Supabase Auth when configured, PBKDF2 local fallback otherwise)
 */
export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
}): Promise<AuthUser> {
  const email = params.email.trim().toLowerCase();
  const fullName = params.fullName.trim() || email.split('@')[0];
  const password = params.password;

  if (!validateEmail(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  if (isSupabaseConfigured()) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        data: { full_name: fullName },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.msg || data?.error_description || 'Could not create Supabase account.');
    }
    inMemoryAccessToken = data?.access_token ?? null;
    const user: AuthUser = {
      id: data?.user?.id || createId('usr'),
      email,
      fullName,
      provider: 'email',
      createdAt: data?.user?.created_at || new Date().toISOString(),
    };
    const accounts = loadLocalAccounts().filter((a) => a.email !== email);
    accounts.push({ ...user });
    saveLocalAccounts(accounts);
    persistSessionUserId(user.id);
    return user;
  }

  const accounts = loadLocalAccounts();
  if (accounts.some((a) => a.email === email)) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const saltHex = bytesToHex(salt);
  const passwordHashHex = await hashPasswordPBKDF2(password, saltHex);

  const newRecord: LocalAccountRecord = {
    id: createId('usr'),
    email,
    fullName,
    provider: 'email',
    saltHex,
    passwordHashHex,
    createdAt: new Date().toISOString(),
  };

  accounts.push(newRecord);
  saveLocalAccounts(accounts);
  persistSessionUserId(newRecord.id);
  return toPublicUser(newRecord);
}

/**
 * #1 Email + Password Sign In
 */
export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!validateEmail(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  if (isSupabaseConfigured()) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error_description || data?.msg || 'Invalid email or password.');
    }
    inMemoryAccessToken = data?.access_token ?? null;
    const user: AuthUser = {
      id: data?.user?.id || createId('usr'),
      email,
      fullName: data?.user?.user_metadata?.full_name || email.split('@')[0],
      provider: 'email',
      createdAt: data?.user?.created_at || new Date().toISOString(),
    };
    const accounts = loadLocalAccounts().filter((a) => a.id !== user.id);
    accounts.push({ ...user });
    saveLocalAccounts(accounts);
    persistSessionUserId(user.id);
    return user;
  }

  const accounts = loadLocalAccounts();
  const existing = accounts.find((a) => a.email === email && a.provider === 'email');
  if (!existing || !existing.saltHex || !existing.passwordHashHex) {
    throw new Error('No account found for this email. Create an account or use Continue with Google.');
  }

  const candidateHash = await hashPasswordPBKDF2(password, existing.saltHex);
  if (candidateHash !== existing.passwordHashHex) {
    throw new Error('Incorrect password. Please try again.');
  }

  persistSessionUserId(existing.id);
  return toPublicUser(existing);
}

/**
 * #2 Continue with Google Direct Account Create / Sign In
 * Uses Supabase OAuth URL when Supabase env vars are configured, or a seamless
 * local Google profile sign-in when running standalone without external keys.
 */
export async function signInWithGoogle(googleProfile?: {
  email: string;
  fullName: string;
}): Promise<AuthUser> {
  if (isSupabaseConfigured()) {
    const redirectTo = encodeURIComponent(window.location.origin);
    window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${redirectTo}`);
    return new Promise(() => {
      // Redirecting to Supabase Google OAuth flow
    });
  }

  const email = (googleProfile?.email || 'user@gmail.com').trim().toLowerCase();
  const fullName = (googleProfile?.fullName || 'Google User').trim();

  if (!validateEmail(email)) {
    throw new Error('Please enter a valid Google email address.');
  }

  const accounts = loadLocalAccounts();
  const existing = accounts.find((a) => a.email === email);
  if (existing) {
    persistSessionUserId(existing.id);
    return toPublicUser(existing);
  }

  const created: LocalAccountRecord = {
    id: createId('usr'),
    email,
    fullName,
    provider: 'google',
    createdAt: new Date().toISOString(),
  };
  accounts.push(created);
  saveLocalAccounts(accounts);
  persistSessionUserId(created.id);
  return toPublicUser(created);
}

/**
 * #4 Sign Out cleanly
 */
export async function signOutAccount(): Promise<void> {
  if (isSupabaseConfigured() && inMemoryAccessToken) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${inMemoryAccessToken}`,
        },
      });
    } catch {
      // Proceed with local sign-out even if network fails
    }
  }
  inMemoryAccessToken = null;
  persistSessionUserId(null);
}

/* =========================================================================
   #9 MULTI-CV ACCOUNT STORAGE ("MY RESUMES")
   ========================================================================= */

export function loadUserCVs(userId: string): SavedCVRecord[] {
  try {
    const raw = localStorage.getItem(`${USER_CVS_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === 'string' && item.state)
      .map((item) => ({
        id: item.id,
        userId,
        title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Untitled CV',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        state: normalizeCVState(item.state),
      }));
  } catch {
    return [];
  }
}

function persistUserCVs(userId: string, records: SavedCVRecord[]): void {
  try {
    localStorage.setItem(`${USER_CVS_PREFIX}${userId}`, JSON.stringify(records));
  } catch {
    // Ignore quota errors
  }
}

export function upsertUserCV(
  userId: string,
  state: CVState,
  recordId?: string | null,
  customTitle?: string
): { record: SavedCVRecord; all: SavedCVRecord[] } {
  const existing = loadUserCVs(userId);
  const now = new Date().toISOString();
  const defaultTitle =
    customTitle?.trim() ||
    (state.personal.fullName.trim()
      ? `${state.personal.fullName.trim()} — ${state.personal.jobTitle.trim() || 'CV'}`
      : 'Untitled Europass CV');

  const idx = recordId ? existing.findIndex((r) => r.id === recordId) : -1;
  let saved: SavedCVRecord;
  let updated: SavedCVRecord[];

  if (idx >= 0) {
    saved = {
      ...existing[idx],
      title: customTitle?.trim() || existing[idx].title,
      updatedAt: now,
      state: { ...state, updatedAt: now },
    };
    updated = [saved, ...existing.filter((_, i) => i !== idx)];
  } else {
    saved = {
      id: createId('cv'),
      userId,
      title: defaultTitle,
      updatedAt: now,
      state: { ...state, updatedAt: now },
    };
    updated = [saved, ...existing];
  }

  persistUserCVs(userId, updated);
  return { record: saved, all: updated };
}

export function renameUserCV(
  userId: string,
  recordId: string,
  newTitle: string
): SavedCVRecord[] {
  const trimmed = newTitle.trim();
  if (!trimmed) return loadUserCVs(userId);
  const all = loadUserCVs(userId).map((r) =>
    r.id === recordId ? { ...r, title: trimmed, updatedAt: new Date().toISOString() } : r
  );
  persistUserCVs(userId, all);
  return all;
}

export function duplicateUserCV(userId: string, recordId: string): SavedCVRecord[] {
  const all = loadUserCVs(userId);
  const target = all.find((r) => r.id === recordId);
  if (!target) return all;
  const clone: SavedCVRecord = {
    id: createId('cv'),
    userId,
    title: `${target.title} (Copy)`,
    updatedAt: new Date().toISOString(),
    state: normalizeCVState(JSON.parse(JSON.stringify(target.state))),
  };
  const next = [clone, ...all];
  persistUserCVs(userId, next);
  return next;
}

export function deleteUserCV(userId: string, recordId: string): SavedCVRecord[] {
  const next = loadUserCVs(userId).filter((r) => r.id !== recordId);
  persistUserCVs(userId, next);
  return next;
}
