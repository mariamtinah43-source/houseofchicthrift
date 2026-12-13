import Link from 'next/link'
import { Notice } from '@/components/page-intro'
import { requireAdmin } from '@/lib/admin-auth'
import { releaseExpired } from '@/lib/catalog'
import { normalizeOrder } from '@/lib/db-contract'
import { formatDate, formatNaira } from '@/lib/format'
import { ORDER_STATUSES, ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { supabase } = await requireAdmin()
  if (!supabase) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="font-serif text-4xl font-light">Orders</h1>
        <Notice tone="error">Supabase service role is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env or Vercel.</Notice>
      </div>
    )
  }
  await releaseExpired()
  const params = await searchParams
  const requested = params.status
  const q = (params.q ?? '').trim().slice(0, 80)
  const status: OrderStatus = ORDER_STATUSES.includes(requested as OrderStatus) ? (requested as OrderStatus) : 'awaiting_verification'

  let ordersQuery = supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200)
  if (q) {
    const safe = q.replace(/[^a-zA-Z0-9\s@+\-']/g, '').trim()
    if (safe) {
      ordersQuery = ordersQuery.or(`reference.ilike.%${safe}%,customer_name.ilike.%${safe}%,phone.ilike.%${safe}%`)
    }
  } else {
    ordersQuery = ordersQuery.eq('status', status)
  }

  const [{ data, error }, counts, paidRows] = await Promise.all([
    ordersQuery,
    Promise.all(
      ORDER_STATUSES.map(async (s) => {
        const { count } = await supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', s)
        return [s, count ?? 0] as const
      }),
    ),
    supabase.from('orders').select('total').in('status', ['confirmed', 'shipped', 'completed']),
  ])

  const countBy = Object.fromEntries(counts) as Record<OrderStatus, number>
  const orders = (data ?? []).map(normalizeOrder)
  const confirmedRevenue = (paidRows.data ?? []).reduce((sum, row) => sum + Number(row.total ?? 0), 0)

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">Orders</h1>
        <dl className="flex flex-wrap gap-6 text-sm">
          <div>
            <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Awaiting check</dt>
            <dd className="font-serif text-2xl">{countBy.awaiting_verification ?? 0}</dd>
          </div>
          <div>
            <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Confirmed revenue</dt>
            <dd className="font-serif text-2xl">{formatNaira(confirmedRevenue)}</dd>
          </div>
        </dl>
      </div>

      <form className="flex flex-wrap items-end gap-3" role="search">
        <label className="flex min-w-52 flex-1 flex-col gap-1">
          <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Search all orders</span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Reference, customer name or phone"
            className="min-h-[44px] border-0 border-b hairline bg-transparent py-2 text-base focus:border-gold focus:ring-0 focus:outline-none sm:text-sm"
          />
        </label>
        <button className="min-h-[44px] border border-foreground px-5 py-2 text-xs tracking-[0.2em] uppercase">Search</button>
        {q && (
          <Link href="/admin/orders" className="inline-flex min-h-[44px] items-center px-2 text-xs tracking-[0.2em] text-muted-foreground uppercase underline-offset-4 hover:underline">
            Clear
          </Link>
        )}
      </form>

      {!q && (
        <nav aria-label="Order status" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {ORDER_STATUSES.map((s) => (
            <Link
              key={s}
              href={`/admin/orders?status=${s}`}
              aria-current={s === status ? 'page' : undefined}
              className={cn(
                'flex min-h-[40px] shrink-0 items-center gap-2 border px-3 py-2 text-xs tracking-[0.15em] whitespace-nowrap uppercase',
                s === status ? 'border-gold bg-secondary' : 'hairline text-muted-foreground',
              )}
            >
              {ORDER_STATUS_LABEL[s]}
              <span className={cn('rounded-full px-1.5 text-[10px]', s === 'awaiting_verification' && countBy[s] ? 'bg-gold text-primary-foreground' : 'bg-secondary')}>
                {countBy[s]}
              </span>
            </Link>
          ))}
        </nav>
      )}

      {error ? (
        <Notice tone="error">Could not load orders. Check that your account has admin access.</Notice>
      ) : orders.length === 0 ? (
        <p className="py-16 text-center font-serif text-xl text-muted-foreground italic">
          {q ? 'No orders match that search.' : 'No orders here.'}
        </p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-border/40 border-y hairline md:hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex flex-col gap-2 py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium underline-offset-4">{o.reference}</span>
                    <span className="font-serif text-xl">{formatNaira(o.total)}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                    <span>{o.customer_name} · <span className="capitalize">{o.delivery_method}</span></span>
                    <span className="border border-gold/60 px-2 py-0.5 text-[10px] tracking-[0.15em] text-foreground uppercase">
                      {ORDER_STATUS_LABEL[o.status]}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDate(o.created_at)}</p>
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                <tr className="border-b hairline">
                  <th className="py-3 font-normal">Reference</th>
                  <th className="py-3 font-normal">Customer</th>
                  <th className="py-3 font-normal">Method</th>
                  {q && <th className="py-3 font-normal">Status</th>}
                  <th className="py-3 font-normal">Placed</th>
                  <th className="py-3 text-right font-normal">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b hairline hover:bg-secondary/50">
                    <td className="py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-4 hover:underline">
                        {o.reference}
                      </Link>
                    </td>
                    <td className="py-3">{o.customer_name}</td>
                    <td className="py-3 capitalize">{o.delivery_method}</td>
                    {q && <td className="py-3">{ORDER_STATUS_LABEL[o.status]}</td>}
                    <td className="py-3 text-muted-foreground">{formatDate(o.created_at)}</td>
                    <td className="py-3 text-right">{formatNaira(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
