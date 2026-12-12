import type { Metadata } from 'next'
import { CheckoutForm } from '@/components/checkout/checkout-form'
import { Notice, PageIntro } from '@/components/page-intro'
import { getSettings } from '@/lib/orders'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false },
}

export default async function CheckoutPage() {
  const settings = await getSettings()

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow="Checkout" title={<>Reserve your <em>pieces</em></>}>
        Your pieces are held for you while you complete the bank transfer.
      </PageIntro>
      {!settings ? (
        <Notice tone="error">Checkout is not open yet — the store is still being set up. Please check back soon or contact us.</Notice>
      ) : !settings.delivery_enabled && !settings.pickup_enabled ? (
        <Notice tone="error">We&apos;re not taking orders right now. Please check back soon.</Notice>
      ) : (
        <CheckoutForm
          deliveryEnabled={settings.delivery_enabled}
          pickupEnabled={settings.pickup_enabled}
          deliveryFee={Number(settings.delivery_fee ?? 0)}
        />
      )}
    </div>
  )
}
