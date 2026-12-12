import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Notice } from '@/components/page-intro'
import { OrderActions } from '@/components/admin/order-actions'
import { requireAdmin } from '@/lib/admin-auth'
import { releaseExpired } from '@/lib/catalog'
import { BUCKETS, ORDER_ITEMS_SELECT, isUuid, normalizeOrder, normalizeOrderItem } from '@/lib/db-contract'
import { formatDate, formatNaira, whatsappLink } from '@/lib/format'
import { ORDER_STATUS_LABEL, type Receipt } from '@/lib/types'

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) notFound()
  const { supabase } = await requireAdmin()
  if (!supabase) {
    return <Notice tone="error">Supabase service role is not connected yet.</Notice>
  }
  await releaseExpired()

  const { data: orderRow } = await supabase.from('orders').select('*').eq('id', id).maybeSingle()
  if (!orderRow) notFound()
  const order = normalizeOrder(orderRow)

  const [{ data: itemRows }, { data: receiptRows }] = await Promise.all([
    supabase.from('order_items').select(ORDER_ITEMS_SELECT).eq('order_id', id),
    supabase.from('receipts').select('*').eq('order_id', id).order('created_at', { ascending: false }),
  ])
  const items = (itemRows ?? []).map(normalizeOrderItem)
  const receipts = (receiptRows ?? []) as Receipt[]

  const signed = await Promise.all(
    receipts.map(async (r) => {
      const { data } = await supabase.storage.from(BUCKETS.receipts).createSignedUrl(r.file_path, 300)
      return { ...r, url: data?.signedUrl ?? null, isPdf: r.file_path.endsWith('.pdf') }
    }),
  )

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <Link href={`/admin/orders?status=${order.status}`} className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
          ← Orders
        </Link>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-4xl font-light">{order.reference}</h1>
          <span className="border border-gold px-3 py-1 text-xs tracking-[0.2em] uppercase">{ORDER_STATUS_LABEL[order.status]}</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Placed {formatDate(order.created_at)}
          {order.expires_at && order.status === 'pending_payment' && ` · Reservation ends ${formatDate(order.expires_at)}`}
        </p>
      </div>

      <OrderActions id={order.id} status={order.status} />

      <div className="grid gap-10 md:grid-cols-2">
        <section className="flex flex-col gap-4">
          <h2 className="font-serif text-2xl">Customer</h2>
          <dl className="flex flex-col border-t hairline text-sm">
            <Detail label="Name" value={order.customer_name} />
            <Detail label="Phone" value={order.phone} />
            <Detail label="Email" value={order.email} />
            <Detail label="Method" value={order.delivery_method === 'delivery' ? 'Delivery' : 'Pickup'} />
            {order.delivery_method === 'delivery' && (
              <Detail label="Address" value={[order.address, order.city, order.state].filter(Boolean).join(', ')} />
            )}
            {order.rejection_reason && <Detail label="Rejection reason" value={order.rejection_reason} />}
          </dl>
          <a
            href={whatsappLink(order.phone, `Hello ${order.customer_name}, this is House of Chic Thrift about order ${order.reference}.`)}
            target="_blank"
            rel="noreferrer"
            className="self-start border border-foreground px-4 py-2 text-xs tracking-[0.2em] uppercase"
          >
            Chat on WhatsApp
          </a>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-serif text-2xl">Items</h2>
          <ul className="flex flex-col border-t hairline text-sm">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 border-b hairline py-3">
                <span>
                  {item.name}
                  {item.size && <span className="text-muted-foreground"> · {item.size}</span>}
                </span>
                <span>{formatNaira(item.price)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-1 text-sm">
            <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd>{formatNaira(order.subtotal)}</dd></div>
            <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>{formatNaira(order.delivery_fee)}</dd></div>
            <div className="flex justify-between font-serif text-2xl"><dt>Total</dt><dd>{formatNaira(order.total)}</dd></div>
          </dl>
        </section>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl">Receipts</h2>
        {signed.length === 0 ? (
          <p className="text-sm text-muted-foreground">No receipt uploaded yet.</p>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {signed.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 border-t hairline pt-4 text-sm">
                <p>
                  {r.sender_name ?? 'Unknown sender'} · {formatNaira(r.amount)} · {formatDate(r.transfer_at)}
                </p>
                {r.url ? (
                  r.isPdf ? (
                    <a href={r.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                      Open PDF receipt (link valid 5 minutes)
                    </a>
                  ) : (
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not suitable for next/image caching */}
                      <img src={r.url} alt={`Receipt from ${r.sender_name ?? 'customer'}`} className="max-h-[480px] w-auto border hairline" />
                    </a>
                  )
                ) : (
                  <p className="text-destructive">Could not load this receipt.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4 border-b hairline py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{value || '—'}</dd>
    </div>
  )
}
