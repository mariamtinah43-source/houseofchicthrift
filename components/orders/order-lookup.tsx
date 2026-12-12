'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { Field, Honeypot } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import { formatDate, formatNaira } from '@/lib/format'
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types'
import { fieldErrors, lookupSchema } from '@/lib/validation'

type LookupResult = {
  reference: string
  status: OrderStatus
  subtotal: number
  delivery_fee: number
  total: number
  created_at: string
  expires_at: string | null
  items: { name: string; price: number; size: string | null }[]
}

export function OrderLookup() {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<LookupResult | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const raw = Object.fromEntries(new FormData(e.currentTarget))
    const parsed = lookupSchema.safeParse(raw)
    if (!parsed.success) return setErrors(fieldErrors(parsed.error))
    setErrors({})
    setPending(true)
    setResult(null)
    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(raw),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) setErrors({ form: body.error ?? 'Something went wrong. Please try again.' })
      else setResult(body.order)
    } catch {
      setErrors({ form: 'Network error. Check your connection and try again.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={onSubmit} noValidate className="relative grid gap-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <Honeypot />
        <Field label="Order reference" name="reference" autoComplete="off" placeholder="HCT-XXXXXX" error={errors.reference} className="uppercase" />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="0803 123 4567" error={errors.phone} />
        <button disabled={pending} className="bg-primary px-8 py-3.5 text-sm tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60">
          {pending ? 'Checking…' : 'Check'}
        </button>
      </form>

      {errors.form && <Notice tone="error">{errors.form}</Notice>}

      {result && (
        <section aria-live="polite" className="flex animate-fade-in flex-col gap-6 border-t hairline pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-serif text-3xl font-light">{result.reference}</h2>
            <span className="border border-gold px-3 py-1 text-xs tracking-[0.2em] uppercase">{ORDER_STATUS_LABEL[result.status] ?? result.status}</span>
          </div>
          <p className="text-sm text-muted-foreground">Placed {formatDate(result.created_at)}</p>
          <ul className="flex flex-col">
            {result.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-4 border-b hairline py-3">
                <span>
                  {item.name}
                  {item.size && <span className="text-muted-foreground"> · {item.size}</span>}
                </span>
                <span>{formatNaira(item.price)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-1 self-end text-right">
            <div className="flex justify-between gap-10 text-muted-foreground">
              <dt>Delivery</dt>
              <dd>{formatNaira(result.delivery_fee)}</dd>
            </div>
            <div className="flex justify-between gap-10 font-serif text-2xl">
              <dt>Total</dt>
              <dd>{formatNaira(result.total)}</dd>
            </div>
          </dl>
          {result.status === 'pending_payment' && (
            <Link href={`/pay/${encodeURIComponent(result.reference)}`} className="self-start border-b border-gold pb-0.5 text-xs tracking-[0.2em] uppercase">
              Go to payment
            </Link>
          )}
        </section>
      )}
    </div>
  )
}
