import type { Metadata } from 'next'
import Image from 'next/image'
import { LoginForm } from '@/components/admin/login-form'
import { isAdminPasswordConfigured } from '@/lib/admin-session'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Admin sign in', robots: { index: false } }

export default function AdminLoginPage() {
  const configured = isAdminPasswordConfigured()
  return (
    <main className="flex min-h-svh items-center justify-center px-5">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Image src="/logo.png" alt="House of Chic Thrift" width={64} height={64} className="size-16 rounded-full" />
          <h1 className="font-serif text-4xl font-light">
            Studio <em>sign in</em>
          </h1>
        </div>
        <LoginForm
          initialError={
            configured ? undefined : 'ADMIN_PASSWORD is not set yet. Add it in .env or Vercel environment variables.'
          }
        />
      </div>
    </main>
  )
}
