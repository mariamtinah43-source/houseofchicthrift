import { NextResponse } from 'next/server'
import { isSupabaseConfigured } from '@/lib/env'
import { getPublicClient } from '@/lib/supabase/public'
import { getServiceClient, isServiceRoleConfigured } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured()
  const serviceRoleConfigured = isServiceRoleConfigured()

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
    dbConnected,
    settingsReady,
  })
}
