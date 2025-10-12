/**
 * Security utility for encrypting sensitive data before database storage
 * Used for 2FA secrets and other sensitive profile information
 */

/**
 * Encrypts data using AES-GCM with a key from Supabase Vault
 * @param plaintext - The data to encrypt
 * @param vaultKey - Encryption key from Supabase Vault
 * @returns Base64-encoded encrypted data with IV prepended
 */
export async function encrypt(plaintext: string, vaultKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  
  // Derive key from vault key
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(vaultKey),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('whaile-2fa-salt'), // In production, use unique salt per secret
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  
  // Generate random IV
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  // Encrypt
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );
  
  // Combine IV + encrypted data
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  
  // Return as base64
  return btoa(String.fromCharCode(...combined));
}

/**
 * Decrypts data encrypted with encrypt()
 * @param encryptedBase64 - Base64-encoded encrypted data with IV
 * @param vaultKey - Encryption key from Supabase Vault
 * @returns Decrypted plaintext
 */
export async function decrypt(encryptedBase64: string, vaultKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  
  // Decode base64
  const combined = new Uint8Array(
    atob(encryptedBase64).split('').map(c => c.charCodeAt(0))
  );
  
  // Extract IV and encrypted data
  const iv = combined.slice(0, 12);
  const encrypted = combined.slice(12);
  
  // Derive key
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(vaultKey),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('whaile-2fa-salt'),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  
  // Decrypt
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    encrypted
  );
  
  return decoder.decode(decrypted);
}

/**
 * Hashes backup codes using SHA-256 (one-way)
 * Backup codes should be hashed, not encrypted, for security
 * @param code - Backup code to hash
 * @returns Hex-encoded hash
 */
export async function hashBackupCode(code: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(code);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Verifies a backup code against its hash
 * @param code - Backup code to verify
 * @param hash - Stored hash
 * @returns True if code matches
 */
export async function verifyBackupCode(code: string, hash: string): Promise<boolean> {
  const codeHash = await hashBackupCode(code);
  return codeHash === hash;
}
