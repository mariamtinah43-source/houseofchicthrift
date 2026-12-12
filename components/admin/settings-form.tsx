'use client'

import { useActionState } from 'react'
import { saveSettings } from '@/app/admin/actions'
import { Field } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import type { Settings } from '@/lib/types'

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, pending] = useActionState(saveSettings, null)
  const f = state?.fields ?? {}
  return (
    <form action={action} className="flex flex-col gap-10">
      <input type="hidden" name="id" value={String(settings.id)} />
      <fieldset className="grid gap-6 sm:grid-cols-2">
        <legend className="mb-6 font-serif text-2xl">Bank details</legend>
        <Field label="Bank name" name="bank_name" defaultValue={settings.bank_name ?? ''} error={f.bank_name} />
        <Field label="Account name" name="account_name" defaultValue={settings.account_name ?? ''} error={f.account_name} />
        <Field label="Account number" name="account_number" inputMode="numeric" defaultValue={settings.account_number ?? ''} error={f.account_number} />
      </fieldset>
      <fieldset className="grid gap-6 sm:grid-cols-2">
        <legend className="mb-6 font-serif text-2xl">Orders</legend>
        <Field label="Reservation (minutes)" name="reservation_minutes" type="number" min={5} defaultValue={settings.reservation_minutes ?? 60} error={f.reservation_minutes} />
        <Field label="Delivery fee (₦)" name="delivery_fee" type="number" min={0} defaultValue={settings.delivery_fee ?? 0} error={f.delivery_fee} />
        <Field label="WhatsApp number" name="whatsapp_number" defaultValue={settings.whatsapp_number ?? ''} error={f.whatsapp_number} hint="International format, e.g. 2348031234567" />
        <div className="flex flex-col gap-3 sm:col-span-2">
          <label className="flex items-center gap-3">
            <input type="checkbox" name="delivery_enabled" defaultChecked={settings.delivery_enabled} className="size-4 accent-gold" />
            Offer delivery
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="pickup_enabled" defaultChecked={settings.pickup_enabled} className="size-4 accent-gold" />
            Offer pickup
          </label>
        </div>
      </fieldset>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice>Settings saved.</Notice>}
      <button disabled={pending} className="self-start bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60">
        {pending ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  )
}
