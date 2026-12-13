import { NextResponse } from 'next/server'
import { isAdminPasswordConfigured } from '@/lib/admin-session'
import { SUPABASE_URL, isSupabaseConfigured } from '@/lib/env'
import { getPublicClient } from '@/lib/supabase/public'
import { getServiceClient, isServiceRoleConfigured } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'

export async function GET() {
  const adminPasswordConfigured = isAdminPasswordConfigured()
  const supabaseConfigured = isSupabaseConfigured()
  const serviceRoleConfigured = isServiceRoleConfigured()
  const emailConfigured = Boolean(process.env.RESEND_API_KEY)

  let dbConnected = false
  let settingsReady = false

  if (supabaseConfigured) {
    const pub = getPublicClient()
    if (pub) {
      const { error } = await pub.from('categories').select('id').limit(1)
      dbConnected = !error
    }
  }

  if (serviceRoleConfigured) {
    const { data, error } = await getServiceClient().from('settings').select('id').limit(1).maybeSingle()
    settingsReady = !error && Boolean(data)
  }

  return NextResponse.json({
    ok: !supabaseConfigured || dbConnected,
    mode: supabaseConfigured ? 'live' : 'demo',
    adminPasswordConfigured,
    supabaseConfigured,
    supabaseHost: SUPABASE_URL ? new URL(SUPABASE_URL).hostname : null,
    serviceRoleConfigured,
    emailConfigured,
    dbConnected,
    settingsReady,
  })
}
