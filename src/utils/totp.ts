// RFC 6238 / RFC 4226 TOTP (Google Authenticator compatible) using Web Crypto API

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Generates a cryptographically secure random Base32 secret (default 20 bytes / 32 Base32 chars).
 */
export function generateBase32Secret(byteLength: number = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);

  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

/**
 * Decodes a Base32 string (ignoring spaces/hyphens/padding) into a Uint8Array.
 */
function decodeBase32(secret: string): Uint8Array {
  const cleaned = secret.toUpperCase().replace(/[\s=-]+/g, '');
  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(output);
}

/**
 * Generates a 6-digit TOTP code for a given Base32 secret and time step offset.
 */
export async function generateTotpCode(
  secret: string,
  stepOffset: number = 0,
  periodSeconds: number = 30
): Promise<string> {
  const keyBytes = decodeBase32(secret);
  if (keyBytes.length === 0) {
    throw new Error('Invalid Base32 secret');
  }

  const counter = Math.floor(Date.now() / 1000 / periodSeconds) + stepOffset;
  const counterBuffer = new ArrayBuffer(8);
  const view = new DataView(counterBuffer);
  // Big-endian 64-bit counter (safe for timestamps well past year 2200)
  view.setUint32(0, Math.floor(counter / 0x100000000), false);
  view.setUint32(4, counter >>> 0, false);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, counterBuffer));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1_000_000;
  return otp.toString().padStart(6, '0');
}

/**
 * Verifies a 6-digit user TOTP code allowing ±1 time step (30s drift window).
 */
export async function verifyTotpCode(secret: string, token: string): Promise<boolean> {
  const normalizedToken = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalizedToken)) return false;

  try {
    for (const offset of [-1, 0, 1]) {
      const expected = await generateTotpCode(secret, offset);
      if (expected === normalizedToken) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Builds an otpauth:// URI compatible with Google Authenticator, Authy, and 1Password.
 */
export function buildOtpAuthUri(
  secret: string,
  accountLabel: string = 'admin@puresleeppharma.co.uk',
  issuer: string = 'PureSleep Pharma'
): string {
  const cleanSecret = secret.toUpperCase().replace(/\s+/g, '');
  const label = encodeURIComponent(`${issuer}:${accountLabel}`);
  const issuerParam = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${cleanSecret}&issuer=${issuerParam}&algorithm=SHA1&digits=6&period=30`;
}
