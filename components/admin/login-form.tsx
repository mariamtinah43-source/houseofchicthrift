'use client'

import { useActionState } from 'react'
import { signIn } from '@/app/admin/actions'
import { Field } from '@/components/form-field'
import { Notice } from '@/components/page-intro'

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(signIn, null)
  const error = state?.error ?? initialError
  return (
    <form action={action} className="flex flex-col gap-6">
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      {error && <Notice tone="error">{error}</Notice>}
      <button disabled={pending} className="bg-primary py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
