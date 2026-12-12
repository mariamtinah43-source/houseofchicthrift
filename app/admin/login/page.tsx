import type { Metadata } from 'next'
import Image from 'next/image'
import { LoginForm } from '@/components/admin/login-form'

export const metadata: Metadata = { title: 'Admin sign in', robots: { index: false } }

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <main className="flex min-h-svh items-center justify-center px-5">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Image src="/logo.png" alt="House of Chic Thrift" width={64} height={64} className="size-16 rounded-full" />
          <h1 className="font-serif text-4xl font-light">
            Studio <em>sign in</em>
          </h1>
        </div>
        <LoginForm initialError={error === 'not_admin' ? 'This account does not have admin access.' : undefined} />
      </div>
    </main>
  )
}
