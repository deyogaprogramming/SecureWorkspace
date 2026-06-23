/**
 * Client-Side E2E Encryption Utility
 * Uses the Web Crypto API for secure symmetric AES-GCM encryption in the browser.
 * Decryption keys are managed purely in the client-side state.
 */

// Generate a random high-entropy encryption key
export function generateKeyAlias(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `KEY-${result}`;
}

// Convert ArrayBuffer to Base64
function bufferToBase64(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

// Convert Base64 to ArrayBuffer
function base64ToBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Derives a cryptographic key from a client passphrase and salt
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a plaintext string using a passphrase
 * Returns a Base64 encoded string containing the salt, iv, and ciphertext
 */
export async function encryptText(plaintext: string, secretKey: string): Promise<string> {
  if (!plaintext) return '';
  try {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    
    const key = await deriveKey(secretKey, salt);
    const encoder = new TextEncoder();
    
    const ciphertextBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      encoder.encode(plaintext)
    );

    // Build package: Salt (16B) + IV (12B) + Ciphertext
    const combined = new Uint8Array(salt.length + iv.length + ciphertextBuffer.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(ciphertextBuffer), salt.length + iv.length);

    const base64Content = bufferToBase64(combined.buffer);
    return `e2e:${base64Content}`;
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Gagal mengenkripsi data secara end-to-end');
  }
}

/**
 * Decrypts a ciphertext string using a passphrase
 */
export async function decryptText(encryptedString: string, secretKey: string): Promise<string> {
  if (!encryptedString) return '';
  if (!encryptedString.startsWith('e2e:')) {
    // Return unchanged if it is not marked as encrypted
    return encryptedString;
  }

  try {
    const base64Content = encryptedString.replace(/^e2e:/, '');
    const combinedBuffer = base64ToBuffer(base64Content);
    const combinedArray = new Uint8Array(combinedBuffer);

    const salt = combinedArray.slice(0, 16);
    const iv = combinedArray.slice(16, 28);
    const ciphertext = combinedArray.slice(28);

    const key = await deriveKey(secretKey, salt);
    
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      ciphertext.buffer
    );

    const decoder = new TextDecoder();
    return decoder.decode(decryptedBuffer);
  } catch (error) {
    console.warn('Decryption failed (likely incorrect passphrase):', error);
    return `[DECRYPT-FAILED: Kunci Salah atau Rusak]`;
  }
}
