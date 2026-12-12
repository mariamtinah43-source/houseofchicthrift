import Image from 'next/image'
import Link from 'next/link'
import { ProductRowActions } from '@/components/admin/product-row-actions'
import { Notice } from '@/components/page-intro'
import { requireAdmin } from '@/lib/admin-auth'
import { formatNaira } from '@/lib/format'
import { PRODUCT_STATUSES, type Product, type ProductStatus } from '@/lib/types'

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { supabase } = await requireAdmin()
  if (!supabase) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="font-serif text-4xl font-light">Products</h1>
        <Notice tone="error">Supabase service role is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env or Vercel.</Notice>
      </div>
    )
  }
  const params = await searchParams
  const q = (params.q ?? '').trim().slice(0, 80)
  const status = PRODUCT_STATUSES.includes(params.status as ProductStatus) ? (params.status as ProductStatus) : undefined

  let query = supabase.from('products').select('*').order('created_at', { ascending: false }).limit(300)
  if (status) query = query.eq('status', status)
  if (q) query = query.ilike('name', `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`)
  const { data, error } = await query
  const products = (data ?? []) as Product[]

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">Products</h1>
        <Link href="/admin/products/new" className="inline-flex min-h-[44px] items-center bg-primary px-5 py-3 text-xs tracking-[0.2em] text-primary-foreground uppercase">
          New piece
        </Link>
      </div>

      <form className="flex flex-wrap items-end gap-4" role="search">
        <label className="flex min-w-48 flex-1 flex-col gap-1">
          <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Search</span>
          <input name="q" defaultValue={q} placeholder="Name" className="min-h-[44px] border-0 border-b hairline bg-transparent py-2 text-base focus:border-gold focus:ring-0 focus:outline-none sm:text-sm" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Status</span>
          <select name="status" defaultValue={status ?? ''} className="min-h-[44px] border-0 border-b hairline bg-transparent py-2 text-base capitalize focus:ring-0 focus:outline-none sm:text-sm">
            <option value="">All</option>
            {PRODUCT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <button className="min-h-[44px] border border-foreground px-4 py-2 text-xs tracking-[0.2em] uppercase">Filter</button>
      </form>

      {error ? (
        <Notice tone="error">Could not load products.</Notice>
      ) : products.length === 0 ? (
        <p className="py-16 text-center font-serif text-xl text-muted-foreground italic">{q || status ? 'No matching pieces.' : 'No pieces yet — add your first.'}</p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-border/40 border-y hairline md:hidden">
            {products.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 py-4">
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                  <span className="relative size-14 shrink-0 overflow-hidden bg-secondary">
                    {p.images?.[0] && <Image src={p.images[0]} alt="" fill sizes="56px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-lg">{p.name}</span>
                    <span className="block text-xs text-muted-foreground capitalize">
                      {[p.size && `Size ${p.size}`, p.status].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="shrink-0 font-serif text-lg">{formatNaira(p.price)}</span>
                </Link>
                <div className="flex items-center justify-between gap-4">
                  <Link href={`/admin/products/${p.id}`} className="text-xs tracking-[0.15em] text-muted-foreground uppercase underline-offset-4 hover:underline">
                    Edit
                  </Link>
                  <ProductRowActions id={p.id} status={p.status} />
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
                <tr className="border-b hairline">
                  <th className="py-3 font-normal">Piece</th>
                  <th className="py-3 font-normal">Size</th>
                  <th className="py-3 font-normal">Status</th>
                  <th className="py-3 text-right font-normal">Price</th>
                  <th className="py-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b hairline">
                    <td className="py-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 underline-offset-4 hover:underline">
                        <span className="relative size-12 shrink-0 overflow-hidden bg-secondary">
                          {p.images?.[0] && <Image src={p.images[0]} alt="" fill sizes="48px" className="object-cover" />}
                        </span>
                        {p.name}
                      </Link>
                    </td>
                    <td className="py-3">{p.size ?? '—'}</td>
                    <td className="py-3 capitalize">{p.status}</td>
                    <td className="py-3 text-right">{formatNaira(p.price)}</td>
                    <td className="py-3">
                      <ProductRowActions id={p.id} status={p.status} />
                    </td>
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
