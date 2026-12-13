import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from '@/lib/env'

let publicClient: SupabaseClient | null = null

/** Anon client for public catalog reads (products, categories) on the server. */
export function getPublicClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  if (!publicClient) {
    const isOpaqueKey = SUPABASE_ANON_KEY.startsWith('sb_publishable_')
    publicClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      ...(isOpaqueKey
        ? {
            global: {
              fetch: (input, init) => {
                const headers = new Headers(init?.headers)
                if (headers.get('authorization') === `Bearer ${SUPABASE_ANON_KEY}`) {
                  headers.delete('authorization')
                }
                return fetch(input, { ...init, headers })
              },
            },
          }
        : {}),
    })
  }
  return publicClient
}
