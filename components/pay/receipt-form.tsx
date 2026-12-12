'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Field, Honeypot, inputClass } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import { MAX_RECEIPT_BYTES, RECEIPT_TYPES, fieldErrors, receiptSchema } from '@/lib/validation'

export function ReceiptForm({ reference, total }: { reference: string; total: number }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    data.set('reference', reference)
    const parsed = receiptSchema.safeParse(Object.fromEntries(data))
    const next = parsed.success ? {} : fieldErrors(parsed.error)
    const file = data.get('file')
    if (!(file instanceof File) || file.size === 0) next.file = 'Attach your receipt'
    else if (!(file.type in RECEIPT_TYPES)) next.file = 'Use a JPG, PNG, WEBP or PDF file'
    else if (file.size > MAX_RECEIPT_BYTES) next.file = 'The file must be 5MB or smaller'
    if (Object.keys(next).length) return setErrors(next)

    setErrors({})
    setPending(true)
    try {
      const res = await fetch('/api/receipt', { method: 'POST', body: data })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) return setErrors(body.fields ?? { form: body.error ?? 'Upload failed. Please try again.' })
      setDone(true)
      form.reset()
      router.refresh()
    } catch {
      setErrors({ form: 'Network error. Please try again.' })
    } finally {
      setPending(false)
    }
  }

  if (done) {
    return (
      <div role="status" className="flex animate-fade-in flex-col gap-3 border-y border-gold py-8">
        <p className="font-serif text-3xl font-light">
          We&apos;re verifying <em>your payment</em>
        </p>
        <p className="text-muted-foreground">Thank you. We&apos;ll confirm shortly — you can track progress on the Track order page.</p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative flex flex-col gap-6">
      <Honeypot />
      <Field label="Phone used at checkout" name="phone" type="tel" autoComplete="tel" error={errors.phone} />
      <Field label="Sender name" name="senderName" autoComplete="name" error={errors.senderName} hint="Name on the account you paid from." />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Transfer date & time" name="transferAt" type="datetime-local" error={errors.transferAt} />
        <Field label="Amount sent (₦)" name="amount" type="number" inputMode="numeric" min={1} defaultValue={total} error={errors.amount} />
      </div>
      <Field label="Receipt" name="file" error={errors.file} hint="JPG, PNG, WEBP or PDF · max 5MB">
        <input
          id="f-file"
          name="file"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
          aria-invalid={Boolean(errors.file) || undefined}
          className={`${inputClass} file:mr-4 file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-xs file:tracking-[0.15em] file:uppercase`}
        />
      </Field>
      {errors.form && <Notice tone="error">{errors.form}</Notice>}
      <button disabled={pending} className="bg-primary py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60">
        {pending ? 'Uploading…' : 'Submit receipt'}
      </button>
    </form>
  )
}
