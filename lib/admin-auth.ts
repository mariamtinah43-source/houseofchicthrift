import 'server-only'
import { redirect } from 'next/navigation'
import { ADMINS_USER_COLUMN } from './db-contract'
import { isSupabaseConfigured } from './env'
import { createSupabaseServerClient } from './supabase/server'

/** Verifies the signed-in user is an admin. Returns their RLS-bound client. Fails closed. */
export async function requireAdmin() {
  if (!isSupabaseConfigured()) redirect('/admin/login')
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')
  const { data: admin } = await supabase
    .from('admins')
    .select(ADMINS_USER_COLUMN)
    .eq(ADMINS_USER_COLUMN, user.id)
    .maybeSingle()
  if (!admin) redirect('/admin/login?error=not_admin')
  return { supabase, user }
}
