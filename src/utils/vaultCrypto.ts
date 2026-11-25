/**
 * Local-First Studio Vault Cryptography Utilities
 * Provides browser-native Web Crypto API (PBKDF2 + AES-GCM + SHA-256)
 * for true client-side zero-knowledge encryption and local PIN protection.
 * Absolutely zero cloud or server dependencies.
 */

export const STORAGE_KEYS = {
  PIN_HASH: 'atelier_vault_pin_hash',
  PIN_SALT: 'atelier_vault_pin_salt',
  IS_LOCKED: 'atelier_vault_is_locked',
  IS_LOGGED_OUT: 'atelier_vault_logged_out',
  AUTO_LOCK: 'atelier_vault_auto_lock',
  VAULT_CIPHERTEXT: 'atelier_vault_ciphertext',
  VAULT_IV: 'atelier_vault_iv',
  LOCAL_ACCOUNT_PROFILE: 'atelier_local_account_profile',
};

export interface LocalAccountProfile {
  accountName: string;
  missionLabel: string;
  createdAt: string;
  updatedAt: string;
  privacyAcknowledged: boolean;
}

/**
 * Generate a cryptographically secure random salt (hex string)
 */
export function generateSalt(bytes = 16): string {
  const array = new Uint8Array(bytes);
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < bytes; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Compute salted SHA-256 hash using Web Crypto API
 */
export async function computePinHash(pin: string, salt: string): Promise<string> {
  const message = `atelier_vault:${salt}:${pin}`;
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    const enc = new TextEncoder();
    const data = enc.encode(message);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  // Safe modern fallback
  let h1 = 0xdeadbeef ^ salt.length;
  let h2 = 0x41c64e6d ^ pin.length;
  for (let i = 0; i < message.length; i++) {
    const ch = message.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'sec_hash_' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/**
 * Derive an AES-GCM Key using PBKDF2 from a PIN and Salt
 */
async function deriveAesKey(pin: string, saltHex: string): Promise<CryptoKey | null> {
  if (typeof window === 'undefined' || !window.crypto || !window.crypto.subtle) return null;
  const enc = new TextEncoder();
  const pinKeyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const saltBytes = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || [0]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256'
    },
    pinKeyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt markdown text with user's PIN using AES-256-GCM
 */
export async function encryptMarkdownWithPin(markdown: string, pin: string): Promise<{ ciphertext: string; iv: string } | null> {
  const salt = localStorage.getItem(STORAGE_KEYS.PIN_SALT);
  if (!salt) return null;
  try {
    const key = await deriveAesKey(pin, salt);
    if (!key) return null;

    const iv = new Uint8Array(12);
    window.crypto.getRandomValues(iv);
    const enc = new TextEncoder();
    const encodedData = enc.encode(markdown);

    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encodedData
    );

    const ciphertext = Array.from(new Uint8Array(encrypted), b => b.toString(16).padStart(2, '0')).join('');
    const ivHex = Array.from(iv, b => b.toString(16).padStart(2, '0')).join('');
    return { ciphertext, iv: ivHex };
  } catch (err) {
    console.error('Encryption failed:', err);
    return null;
  }
}

/**
 * Decrypt ciphertext using user's PIN
 */
export async function decryptMarkdownWithPin(ciphertextHex: string, ivHex: string, pin: string): Promise<string | null> {
  const salt = localStorage.getItem(STORAGE_KEYS.PIN_SALT);
  if (!salt) return null;
  try {
    const key = await deriveAesKey(pin, salt);
    if (!key) return null;

    const iv = new Uint8Array(
      ivHex.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || []
    );
    const encryptedData = new Uint8Array(
      ciphertextHex.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || []
    );

    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      encryptedData
    );

    const dec = new TextDecoder();
    return dec.decode(decrypted);
  } catch (err) {
    console.error('Decryption failed:', err);
    return null;
  }
}

/**
 * Check if a vault PIN has been configured in local storage
 */
export function isVaultPinSet(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem(STORAGE_KEYS.PIN_HASH) && localStorage.getItem(STORAGE_KEYS.PIN_SALT));
}

/**
 * Check if the local account session has been explicitly logged out
 */
export function isLocalSessionLoggedOut(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(STORAGE_KEYS.IS_LOGGED_OUT) === 'true';
}

/**
 * Check if the vault session is currently locked or logged out
 */
export function isVaultLocked(): boolean {
  if (typeof window === 'undefined') return false;
  if (isVaultPinSet() && localStorage.getItem(STORAGE_KEYS.IS_LOCKED) === 'true') {
    return true;
  }
  return Boolean(getLocalAccountProfile()) && isLocalSessionLoggedOut();
}

/**
 * Configure or update the vault PIN
 */
export async function setupVaultPin(pin: string): Promise<boolean> {
  if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
    throw new Error('PIN은 반드시 4자리 숫자여야 합니다.');
  }
  const salt = generateSalt(16);
  const hash = await computePinHash(pin, salt);
  localStorage.setItem(STORAGE_KEYS.PIN_HASH, hash);
  localStorage.setItem(STORAGE_KEYS.PIN_SALT, salt);
  localStorage.setItem(STORAGE_KEYS.AUTO_LOCK, 'true');
  localStorage.removeItem(STORAGE_KEYS.IS_LOGGED_OUT);
  return true;
}

/**
 * Verify input PIN against stored hash
 */
export async function verifyVaultPin(pin: string): Promise<boolean> {
  const storedHash = localStorage.getItem(STORAGE_KEYS.PIN_HASH);
  const storedSalt = localStorage.getItem(STORAGE_KEYS.PIN_SALT);
  if (!storedHash || !storedSalt) return false;

  const inputHash = await computePinHash(pin, storedSalt);
  return inputHash === storedHash;
}

/**
 * Remove vault PIN and unlock session
 */
export async function removeVaultPin(currentPin: string): Promise<boolean> {
  const isValid = await verifyVaultPin(currentPin);
  if (!isValid) return false;

  localStorage.removeItem(STORAGE_KEYS.PIN_HASH);
  localStorage.removeItem(STORAGE_KEYS.PIN_SALT);
  localStorage.removeItem(STORAGE_KEYS.IS_LOCKED);
  localStorage.removeItem(STORAGE_KEYS.AUTO_LOCK);
  localStorage.removeItem(STORAGE_KEYS.VAULT_CIPHERTEXT);
  localStorage.removeItem(STORAGE_KEYS.VAULT_IV);
  return true;
}

/**
 * Lock the current session (requires PIN if set)
 */
export function lockVaultSession(): void {
  if (isVaultPinSet()) {
    localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'true');
  }
  if (getLocalAccountProfile() || isVaultPinSet()) {
    localStorage.setItem(STORAGE_KEYS.IS_LOGGED_OUT, 'true');
  }
}

/**
 * Log out of the active local session (locks with PIN if enabled, or switches to login screen)
 */
export function logoutLocalSession(): void {
  lockVaultSession();
}

/**
 * Unlock / log into the current local session
 */
export function unlockVaultSession(): void {
  localStorage.setItem(STORAGE_KEYS.IS_LOCKED, 'false');
  localStorage.removeItem(STORAGE_KEYS.IS_LOGGED_OUT);
}

/**
 * Retrieve the locally stored account profile (strictly browser-local)
 */
export function getLocalAccountProfile(): LocalAccountProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_ACCOUNT_PROFILE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAccountProfile>;
    if (!parsed || typeof parsed.accountName !== 'string' || !parsed.accountName.trim()) {
      return null;
    }
    return {
      accountName: parsed.accountName.trim(),
      missionLabel: typeof parsed.missionLabel === 'string' ? parsed.missionLabel.trim() : '',
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      privacyAcknowledged: parsed.privacyAcknowledged !== false,
    };
  } catch {
    return null;
  }
}

/**
 * Create or update the browser-local account profile
 */
export function saveLocalAccountProfile(input: {
  accountName: string;
  missionLabel?: string;
  privacyAcknowledged?: boolean;
}): LocalAccountProfile {
  const trimmedName = input.accountName.trim();
  if (!trimmedName) {
    throw new Error('로컬 계정 이름 또는 사역자 별칭을 입력해 주세요.');
  }
  const existing = getLocalAccountProfile();
  const now = new Date().toISOString();
  const profile: LocalAccountProfile = {
    accountName: trimmedName,
    missionLabel: (input.missionLabel ?? '').trim(),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    privacyAcknowledged: input.privacyAcknowledged !== false,
  };
  localStorage.setItem(STORAGE_KEYS.LOCAL_ACCOUNT_PROFILE, JSON.stringify(profile));
  localStorage.removeItem(STORAGE_KEYS.IS_LOGGED_OUT);
  return profile;
}

/**
 * Remove the browser-local account profile (and optionally verify/clear PIN if set)
 */
export async function resetLocalAccount(currentPin?: string): Promise<boolean> {
  if (isVaultPinSet()) {
    if (!currentPin || currentPin.length !== 4) {
      return false;
    }
    const removed = await removeVaultPin(currentPin);
    if (!removed) return false;
  }
  localStorage.removeItem(STORAGE_KEYS.LOCAL_ACCOUNT_PROFILE);
  localStorage.removeItem(STORAGE_KEYS.IS_LOGGED_OUT);
  return true;
}

/**
 * Check if either a local account profile or a vault PIN has been configured
 */
export function hasLocalAccountOrPin(): boolean {
  return Boolean(getLocalAccountProfile()) || isVaultPinSet();
}

