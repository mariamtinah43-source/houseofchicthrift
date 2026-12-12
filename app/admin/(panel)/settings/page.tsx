import { SettingsForm } from '@/components/admin/settings-form'
import { Notice } from '@/components/page-intro'
import { requireAdmin } from '@/lib/admin-auth'
import { isAdminPasswordConfigured } from '@/lib/admin-session'
import { isSupabaseConfigured } from '@/lib/env'
import { isServiceRoleConfigured } from '@/lib/supabase/service'
import type { Settings } from '@/lib/types'

export default async function AdminSettingsPage() {
  const { supabase } = await requireAdmin()
  const data = supabase ? (await supabase.from('settings').select('*').limit(1).maybeSingle()).data : null

  const checks = [
    ['Admin password configured', isAdminPasswordConfigured()],
    ['Supabase public client', isSupabaseConfigured()],
    ['Supabase service role (admin, checkout & receipts)', isServiceRoleConfigured()],
    ['Settings row seeded', Boolean(data)],
    ['Email notifications (Resend)', Boolean(process.env.RESEND_API_KEY)],
  ] as const

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <h1 className="font-serif text-4xl font-light">Settings</h1>
      {!supabase ? (
        <Notice tone="error">Supabase service role is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env or Vercel.</Notice>
      ) : data ? (
        <SettingsForm settings={data as Settings} />
      ) : (
        <Notice tone="error">No settings row found. Run supabase-schema.sql in the Supabase SQL Editor first.</Notice>
      )}

      <section className="flex flex-col gap-4 border-t hairline pt-8">
        <h2 className="font-serif text-2xl font-light">Backend connections</h2>
        <dl className="divide-y divide-border/40 border-y hairline text-sm">
          {checks.map(([label, ok]) => (
            <div key={label} className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className={ok ? 'text-foreground' : 'text-destructive'}>
                {ok ? 'Connected' : 'Missing'}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
