'use client'

import { useTransition } from 'react'
import { deleteProduct, setProductVisibility } from '@/app/admin/actions'
import type { ProductStatus } from '@/lib/types'

export function ProductRowActions({ id, status }: { id: string; status: ProductStatus }) {
  const [pending, startTransition] = useTransition()
  const canToggle = status === 'available' || status === 'hidden'

  const run = (fn: () => Promise<{ error?: string } | { ok: boolean } | null>) =>
    startTransition(async () => {
      const result = await fn()
      if (result && 'error' in result && result.error) window.alert(result.error)
    })

  return (
    <div className="flex justify-end gap-4 text-xs tracking-[0.15em] uppercase">
      {canToggle && (
        <button
          disabled={pending}
          onClick={() => run(() => setProductVisibility(id, status === 'hidden' ? 'available' : 'hidden'))}
          className="underline-offset-4 hover:underline disabled:opacity-50"
        >
          {status === 'hidden' ? 'Show' : 'Hide'}
        </button>
      )}
      <button
        disabled={pending}
        onClick={() => {
          if (window.confirm('Delete this piece permanently?')) run(() => deleteProduct(id))
        }}
        className="text-destructive underline-offset-4 hover:underline disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  )
}
