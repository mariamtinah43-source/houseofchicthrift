import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ADMIN_COOKIE_NAME, verifyAdminCookieValue } from './admin-session'
import { getServiceClient, isServiceRoleConfigured } from './supabase/service'

export async function isAdminAuthenticated() {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
  return verifyAdminCookieValue(token)
}

/** Verifies the admin session cookie. Returns service-role Supabase client when configured. Fails closed. */
export async function requireAdmin() {
  const ok = await isAdminAuthenticated()
  if (!ok) redirect('/admin/login')
  const supabase = isServiceRoleConfigured() ? getServiceClient() : null
  return { supabase }
}
