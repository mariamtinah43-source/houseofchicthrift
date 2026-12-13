import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { normalizeSupabaseUrl } from '@/lib/env'

let serviceClient: SupabaseClient | null = null

export function isServiceRoleConfigured() {
  return Boolean(normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())
}

/** Service-role client. Bypasses RLS — only ever use from server-only code. */
export function getServiceClient(): SupabaseClient {
  if (!isServiceRoleConfigured()) {
    throw new Error('Supabase service role is not configured')
  }
  if (!serviceClient) {
    const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim()
    const isOpaqueSecret = key.startsWith('sb_secret_')

    serviceClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      ...(isOpaqueSecret
        ? {
            global: {
              fetch: (input, init) => {
                const headers = new Headers(init?.headers)
                if (headers.get('authorization') === `Bearer ${key}`) {
                  headers.delete('authorization')
                }
                return fetch(input, { ...init, headers })
              },
            },
          }
        : {}),
    })
  }
  return serviceClient
}
