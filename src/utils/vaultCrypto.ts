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

const PBKDF2_ITERATIONS = 100000;
const PBKDF2_PREFIX = `pbkdf2_sha256_${PBKDF2_ITERATIONS}:`;

function getWebCrypto(): Crypto {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (!cryptoApi) {
    throw new Error('이 브라우저 환경에서는 Web Crypto API를 사용할 수 없습니다.');
  }
  return cryptoApi;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Generate a cryptographically secure random salt (hex string)
 */
export function generateSalt(bytes = 16): string {
  const cryptoApi = getWebCrypto();
  if (typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('안전한 난수 생성기(crypto.getRandomValues)를 사용할 수 없습니다.');
  }
  const array = new Uint8Array(bytes);
  cryptoApi.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Compute salted PBKDF2 (100,000 iterations, SHA-256) PIN hash using Web Crypto API
 */
export async function computePinHash(pin: string, salt: string): Promise<string> {
  const cryptoApi = getWebCrypto();
  if (!cryptoApi.subtle) {
    throw new Error('이 브라우저 환경에서는 Web Crypto Subtle API를 사용할 수 없습니다.');
  }
  const enc = new TextEncoder();
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    enc.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(`atelier_vault_pin:${salt}`),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hashHex = Array.from(new Uint8Array(derivedBits), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${PBKDF2_PREFIX}${hashHex}`;
}

async function computeLegacySha256PinHash(pin: string, salt: string): Promise<string> {
  const cryptoApi = getWebCrypto();
  const enc = new TextEncoder();
  const data = enc.encode(`atelier_vault:${salt}:${pin}`);
  const hashBuffer = await cryptoApi.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Derive an AES-GCM Key using PBKDF2 from a PIN and Salt
 */
async function deriveAesKey(pin: string, saltHex: string): Promise<CryptoKey | null> {
  if (typeof globalThis === 'undefined' || !globalThis.crypto?.subtle) return null;
  const enc = new TextEncoder();
  const pinKeyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const saltBytes = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || [0]
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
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
    getWebCrypto().getRandomValues(iv);
    const enc = new TextEncoder();
    const encodedData = enc.encode(markdown);

    const encrypted = await getWebCrypto().subtle.encrypt(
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

    const decrypted = await getWebCrypto().subtle.decrypt(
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
 * Verify input PIN against stored hash (migrating legacy SHA-256 hashes transparently to PBKDF2)
 */
export async function verifyVaultPin(pin: string): Promise<boolean> {
  const storedHash = localStorage.getItem(STORAGE_KEYS.PIN_HASH);
  const storedSalt = localStorage.getItem(STORAGE_KEYS.PIN_SALT);
  if (!storedHash || !storedSalt) return false;

  if (storedHash.startsWith(PBKDF2_PREFIX)) {
    const inputHash = await computePinHash(pin, storedSalt);
    return constantTimeEqual(inputHash, storedHash);
  }

  // Legacy 64-char SHA-256 hash migration path
  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const legacyHash = await computeLegacySha256PinHash(pin, storedSalt);
    if (constantTimeEqual(legacyHash, storedHash.toLowerCase())) {
      const upgradedHash = await computePinHash(pin, storedSalt);
      localStorage.setItem(STORAGE_KEYS.PIN_HASH, upgradedHash);
      return true;
    }
  }

  return false;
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

