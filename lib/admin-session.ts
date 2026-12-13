export const ADMIN_COOKIE_NAME = 'hoc_admin_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export function isAdminPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0)
}

function getSigningSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD
  return secret && secret.length > 0 ? `hoc-admin-v1:${secret}` : null
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return new Uint8Array(buf)
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function safeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/** Constant-time password comparison (hashes both inputs first so length isn't leaked). */
export async function verifyAdminPassword(input: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256Bytes(input), sha256Bytes(expected)])
  return safeEqualBytes(a, b)
}

export async function createAdminCookieValue(): Promise<string | null> {
  const secret = getSigningSecret()
  if (!secret) return null
  const expiresAt = String(Date.now() + SESSION_TTL_MS)
  const nonce = crypto.randomUUID().replace(/-/g, '')
  const payload = `v1.${expiresAt}.${nonce}`
  const sig = await hmacSha256Hex(secret, payload)
  return `${payload}.${sig}`
}

export async function verifyAdminCookieValue(token: string | undefined | null): Promise<boolean> {
  if (!token || !isAdminPasswordConfigured()) return false
  const secret = getSigningSecret()
  if (!secret) return false
  const parts = token.split('.')
  if (parts.length !== 4 || parts[0] !== 'v1') return false
  const [, expiresAt, nonce, sig] = parts
  if (!expiresAt || !nonce || !sig) return false
  const expNum = Number(expiresAt)
  if (!Number.isFinite(expNum) || expNum <= Date.now()) return false
  const expected = await hmacSha256Hex(secret, `v1.${expiresAt}.${nonce}`)
  const [a, b] = await Promise.all([sha256Bytes(sig), sha256Bytes(expected)])
  return safeEqualBytes(a, b)
}
