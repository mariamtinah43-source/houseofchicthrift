import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Notice, PageIntro } from '@/components/page-intro'
import { CopyButton } from '@/components/pay/copy-button'
import { Countdown } from '@/components/pay/countdown'
import { ReceiptForm } from '@/components/pay/receipt-form'
import { releaseExpired } from '@/lib/catalog'
import { formatNaira } from '@/lib/format'
import { getOrderByReference, getSettings } from '@/lib/orders'
import { isServiceRoleConfigured } from '@/lib/supabase/service'
import { ORDER_STATUS_LABEL } from '@/lib/types'
import { referenceSchema } from '@/lib/validation'

export const metadata: Metadata = { title: 'Payment', robots: { index: false } }

export default async function PayPage({ params }: { params: Promise<{ reference: string }> }) {
  const parsedRef = referenceSchema.safeParse(decodeURIComponent((await params).reference))
  if (!parsedRef.success) notFound()
  const reference = parsedRef.data

  if (!isServiceRoleConfigured()) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20">
        <Notice tone="error">Payments are not available yet — the store is still being set up.</Notice>
      </div>
    )
  }

  await releaseExpired()
  const [found, settings] = await Promise.all([getOrderByReference(reference), getSettings()])
  if (!found) notFound()
  const { order, items } = found

  const expired = order.status === 'expired' || order.status === 'cancelled'
  const canUpload = order.status === 'pending_payment' || order.status === 'awaiting_verification'

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-12 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow={ORDER_STATUS_LABEL[order.status] ?? order.status} title={<>Order <em>{order.reference}</em></>}>
        {expired
          ? 'This reservation has ended.'
          : order.status === 'pending_payment'
            ? 'Your pieces are reserved. Transfer the total below and upload your receipt.'
            : order.status === 'awaiting_verification'
              ? 'We’re verifying your payment. You’ll hear from us soon.'
              : 'Thank you — your payment has been processed.'}
      </PageIntro>

      {expired ? (
        <div className="flex flex-col items-start gap-6">
          <Notice tone="error">The payment window for this order has passed and the pieces have gone back on the rail.</Notice>
          <Link href="/shop" className="bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase">
            Back to the shop
          </Link>
        </div>
      ) : (
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          <section className="flex flex-col gap-6">
            {order.status === 'pending_payment' && order.expires_at && <Countdown expiresAt={order.expires_at} />}

            <div className="flex flex-col gap-1">
              <p className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Amount to transfer</p>
              <p className="font-serif text-5xl font-light">{formatNaira(order.total)}</p>
            </div>

            <dl className="flex flex-col border-t hairline">
              <Row label="Bank" value={settings?.bank_name} />
              <Row label="Account name" value={settings?.account_name} />
              <Row label="Account number" value={settings?.account_number} copy />
              <Row label="Narration" value={order.reference} copy />
            </dl>
            {!settings?.account_number && <Notice tone="error">Bank details aren&apos;t set yet. Please contact us before paying.</Notice>}

            <ul className="flex flex-col">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 border-b hairline py-3 text-sm">
                  <span>{item.name}{item.size && <span className="text-muted-foreground"> · {item.size}</span>}</span>
                  <span>{formatNaira(item.price)}</span>
                </li>
              ))}
              <li className="flex justify-between gap-4 py-3 text-sm text-muted-foreground">
                <span>{order.delivery_method === 'delivery' ? 'Delivery' : 'Pickup'}</span>
                <span>{order.delivery_fee ? formatNaira(order.delivery_fee) : 'Free'}</span>
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-6">
            {canUpload ? (
              <>
                <h2 className="font-serif text-3xl font-light">
                  {order.status === 'awaiting_verification' ? 'Upload another receipt' : 'Upload your receipt'}
                </h2>
                <ReceiptForm reference={order.reference} total={order.total} />
              </>
            ) : (
              <Notice>
                Status: {ORDER_STATUS_LABEL[order.status]}.{' '}
                {order.status === 'rejected' && order.rejection_reason ? `Reason: ${order.rejection_reason}. ` : ''}
                <Link href="/order-status" className="underline underline-offset-4">Track your order</Link>
              </Notice>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function Row({ label, value, copy }: { label: string; value: string | null | undefined; copy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b hairline py-4">
      <div className="flex flex-col gap-1">
        <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">{label}</dt>
        <dd className="font-serif text-xl">{value || '—'}</dd>
      </div>
      {copy && value && <CopyButton value={value} label={label} />}
    </div>
  )
}
