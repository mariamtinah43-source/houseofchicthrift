'use client'

import { useActionState, useState, useTransition } from 'react'
import { cancelOrder, confirmOrder, rejectOrder, setOrderStatus, type ActionState } from '@/app/admin/actions'
import { Field } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import type { OrderStatus } from '@/lib/types'

const btn = 'min-h-[44px] px-5 py-3 text-xs tracking-[0.2em] uppercase disabled:opacity-50'

export function OrderActions({ id, status }: { id: string; status: OrderStatus }) {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<ActionState>(null)
  const [showReject, setShowReject] = useState(false)
  const [rejectState, rejectAction, rejecting] = useActionState(rejectOrder.bind(null, id), null)

  const run = (fn: () => Promise<ActionState>, confirmText: string) => {
    if (!window.confirm(confirmText)) return
    startTransition(async () => setResult(await fn()))
  }

  const canVerify = status === 'awaiting_verification' || status === 'pending_payment'

  return (
    <div className="flex flex-col gap-4 border-y hairline py-6">
      <div className="flex flex-wrap gap-3">
        {canVerify && (
          <>
            <button disabled={pending} onClick={() => run(() => confirmOrder(id), 'Confirm payment for this order?')} className={`${btn} bg-primary text-primary-foreground`}>
              Confirm payment
            </button>
            <button disabled={pending} onClick={() => setShowReject((v) => !v)} className={`${btn} border border-destructive text-destructive`}>
              Reject
            </button>
            <button
              disabled={pending}
              onClick={() => run(() => cancelOrder(id), 'Cancel this order and put its pieces back on the rail?')}
              className={`${btn} border border-foreground/40 text-muted-foreground hover:text-foreground`}
            >
              Cancel order
            </button>
          </>
        )}
        {status === 'confirmed' && (
          <button disabled={pending} onClick={() => run(() => setOrderStatus(id, 'shipped'), 'Mark this order as shipped?')} className={`${btn} bg-primary text-primary-foreground`}>
            Mark shipped
          </button>
        )}
        {(status === 'confirmed' || status === 'shipped') && (
          <button disabled={pending} onClick={() => run(() => setOrderStatus(id, 'completed'), 'Mark this order as completed?')} className={`${btn} border border-foreground`}>
            Mark completed
          </button>
        )}
        {!canVerify && status !== 'confirmed' && status !== 'shipped' && <p className="text-sm text-muted-foreground">No actions for this status.</p>}
      </div>

      {showReject && canVerify && (
        <form action={rejectAction} className="flex max-w-lg animate-fade-in flex-col gap-4">
          <Field label="Reason (shared with the customer)" name="reason" error={rejectState?.fields?.reason} required />
          <button disabled={rejecting} className={`${btn} self-start bg-destructive text-primary-foreground`}>
            {rejecting ? 'Rejecting…' : 'Reject order'}
          </button>
        </form>
      )}

      {(result?.error || rejectState?.error) && <Notice tone="error">{result?.error ?? rejectState?.error}</Notice>}
    </div>
  )
}
