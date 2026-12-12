export const ADMIN_COOKIE_NAME = 'hoc_admin_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export function isAdminPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0)
}

function getSigningSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD
  return secret && secret.length > 0 ? secret : null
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

export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  if (ab.length !== bb.length) return false
  let diff = 0
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i]
  return diff === 0
}

export async function createAdminCookieValue(): Promise<string | null> {
  const secret = getSigningSecret()
  if (!secret) return null
  const expiresAt = String(Date.now() + SESSION_TTL_MS)
  const sig = await hmacSha256Hex(secret, expiresAt)
  return `${expiresAt}.${sig}`
}

export async function verifyAdminCookieValue(token: string | undefined | null): Promise<boolean> {
  if (!token || !isAdminPasswordConfigured()) return false
  const secret = getSigningSecret()
  if (!secret) return false
  const dot = token.indexOf('.')
  if (dot <= 0) return false
  const expiresAt = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  const expNum = Number(expiresAt)
  if (!Number.isFinite(expNum) || expNum <= Date.now()) return false
  const expected = await hmacSha256Hex(secret, expiresAt)
  return safeEqual(sig, expected)
}
