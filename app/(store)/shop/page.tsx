import type { Metadata } from 'next'
import Link from 'next/link'
import { Reveal } from '@/components/motion'
import { Notice, PageIntro } from '@/components/page-intro'
import { ProductCard } from '@/components/product-card'
import { ShopFilters } from '@/components/shop/shop-filters'
import { getAvailableSizes, getCategories, getShopProducts, isDemoCatalog, releaseExpired, type ShopFilters as Filters } from '@/lib/catalog'
import { CONDITIONS } from '@/lib/types'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Browse one-of-a-kind, pre-loved clothing. Filter by category, size, condition and price.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.slice(0, 80) : undefined)
const money = (v: string | undefined) => {
  const n = Number(v)
  return v && Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const condition = one(params.condition)
  const filters: Filters = {
    category: one(params.category),
    size: one(params.size),
    condition: CONDITIONS.includes(condition as (typeof CONDITIONS)[number]) ? condition : undefined,
    min: money(one(params.min)),
    max: money(one(params.max)),
  }

  await releaseExpired()

  let error = false
  let data: [Awaited<ReturnType<typeof getShopProducts>>, Awaited<ReturnType<typeof getCategories>>, string[]] = [[], [], []]
  try {
    data = await Promise.all([getShopProducts(filters), getCategories(), getAvailableSizes()])
  } catch {
    error = true
  }
  const [products, categories, sizes] = data
  const hasFilters = Object.values(filters).some((v) => v !== undefined)

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow={`${products.length} ${products.length === 1 ? 'piece' : 'pieces'}`} title={<>The <em>rail</em></>}>
        Each piece is the only one. Sold and reserved pieces stay on the rail so you can see what moves fast.
      </PageIntro>

      {isDemoCatalog() && <Notice>Showing sample pieces — the live catalog appears once the store is connected to Supabase.</Notice>}

      <ShopFilters categories={categories} sizes={sizes} conditions={[...CONDITIONS]} current={filters} />

      {error ? (
        <Notice tone="error">We couldn&apos;t load the rail right now. Please refresh the page.</Notice>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <p className="font-serif text-2xl text-muted-foreground italic">
            {hasFilters ? 'Nothing matches those filters.' : 'The rail is empty for now.'}
          </p>
          {hasFilters && (
            <Link href="/shop" className="border-b border-gold pb-0.5 text-xs tracking-[0.2em] uppercase">
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
          {products.map((product, i) => (
            <li key={product.id}>
              <Reveal delay={Math.min(i, 8) * 55}>
                <ProductCard product={product} />
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
