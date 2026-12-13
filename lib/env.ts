function normalizeSiteUrl(raw: string | undefined): string {
  const trimmed = raw?.trim()
  if (!trimmed) return ''
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    return new URL(withProtocol).toString().replace(/\/$/, '')
  } catch {
    return ''
  }
}

export function normalizeSupabaseUrl(raw: string | undefined): string {
  const trimmed = raw?.trim()
  if (!trimmed) return ''
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const parsed = new URL(withProtocol)
    // If someone pasted the Supabase Dashboard URL instead of the API URL, derive the API origin.
    if (parsed.hostname === 'supabase.com') {
      const match = parsed.pathname.match(/\/dashboard\/project\/([a-z0-9]+)/i)
      if (match?.[1]) return `https://${match[1]}.supabase.co`
    }
    // Strip any path such as /rest/v1 or /storage/v1 so SDK endpoints resolve cleanly.
    return parsed.origin
  } catch {
    return ''
  }
}

export const SUPABASE_URL = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim()
export const SITE_URL =
  normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
  normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  normalizeSiteUrl(process.env.VERCEL_URL) ||
  'http://localhost:3000'

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
}
