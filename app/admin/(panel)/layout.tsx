import type { Metadata } from 'next'
import Link from 'next/link'
import { signOut } from '@/app/admin/actions'
import { AdminNav } from '@/components/admin/admin-nav'
import { requireAdmin } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Studio', robots: { index: false } }

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireAdmin()
  const { count } = await supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'awaiting_verification')

  return (
    <div className="min-h-svh">
      <header className="border-b hairline">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-10">
          <Link href="/admin/orders" className="font-serif text-2xl">
            House of Chic <em>Studio</em>
          </Link>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{user.email}</span>
            <Link href="/" className="underline-offset-4 hover:underline">
              View store
            </Link>
            <form action={signOut}>
              <button className="underline-offset-4 hover:underline">Sign out</button>
            </form>
          </div>
        </div>
        <AdminNav awaiting={count ?? 0} />
      </header>
      <main className="mx-auto max-w-7xl px-5 py-10 md:px-10">{children}</main>
    </div>
  )
}
