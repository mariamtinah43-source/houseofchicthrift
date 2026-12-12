'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { useBag } from '@/components/bag/bag-provider'
import { checkAvailability } from '@/components/bag/check-availability'
import { Field, Honeypot } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import { formatNaira } from '@/lib/format'
import { checkoutSchema, fieldErrors } from '@/lib/validation'
import { cn } from '@/lib/utils'

export function CheckoutForm({
  deliveryEnabled,
  pickupEnabled,
  deliveryFee,
}: {
  deliveryEnabled: boolean
  pickupEnabled: boolean
  deliveryFee: number
}) {
  const router = useRouter()
  const { items, total, ready, removeMany } = useBag()
  const [method, setMethod] = useState<'delivery' | 'pickup'>(deliveryEnabled ? 'delivery' : 'pickup')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  const fee = method === 'delivery' ? deliveryFee : 0

  if (!ready) return <div className="h-96 animate-pulse bg-secondary" aria-busy="true" />

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-6 py-16 text-center">
        <p className="font-serif text-2xl text-muted-foreground italic">Your bag is empty.</p>
        <Link href="/shop" className="bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase">
          Browse the rail
        </Link>
      </div>
    )
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const raw = { ...Object.fromEntries(new FormData(e.currentTarget)), deliveryMethod: method, items: items.map((i) => i.id) }
    const parsed = checkoutSchema.safeParse(raw)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }
    setErrors({})
    setPending(true)
    try {
      const { unavailable } = await checkAvailability(raw.items)
      if (unavailable.length) {
        removeMany(unavailable.map((u) => u.id))
        setErrors({ form: `Sorry — ${unavailable.map((u) => u.name).join(', ')} ${unavailable.length === 1 ? 'was' : 'were'} just taken and removed from your bag.` })
        return
      }
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(raw) })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (Array.isArray(body.unavailable) && body.unavailable.length) removeMany(body.unavailable)
        setErrors(body.fields ?? { form: body.error ?? 'Something went wrong. Please try again.' })
        return
      }
      removeMany(raw.items)
      router.push(`/pay/${encodeURIComponent(body.reference)}`)
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Network error. Please try again.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-12 md:grid-cols-[1.3fr_1fr] md:gap-16">
      <Honeypot />
      <div className="flex flex-col gap-8">
        <fieldset className="flex flex-col gap-6">
          <legend className="mb-6 font-serif text-2xl">Your details</legend>
          <Field label="Full name" name="fullName" autoComplete="name" error={errors.fullName} />
          <Field label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="0803 123 4567" error={errors.phone} hint="Used to track your order." />
          <Field label="Email (optional)" name="email" type="email" autoComplete="email" error={errors.email} hint="We'll send your confirmation here." />
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 font-serif text-2xl">Delivery</legend>
          <div className="grid grid-cols-2 gap-3" role="radiogroup">
            {deliveryEnabled && (
              <MethodOption checked={method === 'delivery'} onSelect={() => setMethod('delivery')} title="Delivery" sub={formatNaira(deliveryFee)} />
            )}
            {pickupEnabled && <MethodOption checked={method === 'pickup'} onSelect={() => setMethod('pickup')} title="Pickup" sub="Free" />}
          </div>
          {errors.deliveryMethod && <p className="text-sm text-destructive">{errors.deliveryMethod}</p>}
          {method === 'delivery' && (
            <div className="grid animate-fade-in gap-6 pt-2 sm:grid-cols-2">
              <Field label="Address" name="address" autoComplete="street-address" error={errors.address} className="sm:col-span-2" />
              <Field label="City" name="city" autoComplete="address-level2" error={errors.city} />
              <Field label="State" name="state" autoComplete="address-level1" error={errors.state} />
            </div>
          )}
        </fieldset>
      </div>

      <aside className="flex flex-col gap-6 md:sticky md:top-28 md:self-start">
        <h2 className="font-serif text-2xl">Your bag</h2>
        <ul className="flex flex-col">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 border-b hairline py-3">
              <div className="relative size-16 shrink-0 overflow-hidden bg-secondary">
                {item.image && <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <span className="flex-1">
                {item.name}
                {item.size && <span className="block text-sm text-muted-foreground">Size {item.size}</span>}
              </span>
              <span>{formatNaira(item.price)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2">
          <div className="flex justify-between text-muted-foreground">
            <dt>Subtotal</dt>
            <dd>{formatNaira(total)}</dd>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <dt>{method === 'delivery' ? 'Delivery' : 'Pickup'}</dt>
            <dd>{fee ? formatNaira(fee) : 'Free'}</dd>
          </div>
          <div className="flex justify-between border-t hairline pt-3 font-serif text-2xl">
            <dt>Total</dt>
            <dd>{formatNaira(total + fee)}</dd>
          </div>
        </dl>
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        {errors.items && <Notice tone="error">{errors.items}</Notice>}
        <button disabled={pending} className="min-h-[48px] bg-primary px-4 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60">
          {pending ? 'Reserving…' : `Reserve & pay · ${formatNaira(total + fee)}`}
        </button>
        <p className="text-xs text-muted-foreground">Final total is confirmed on the next page.</p>
      </aside>
    </form>
  )
}

function MethodOption({ checked, onSelect, title, sub }: { checked: boolean; onSelect: () => void; title: string; sub: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn('flex flex-col items-start gap-1 border px-4 py-3 text-left transition-colors', checked ? 'border-gold bg-secondary' : 'hairline')}
    >
      <span className="font-serif text-xl">{title}</span>
      <span className="text-sm text-muted-foreground">{sub}</span>
    </button>
  )
}
