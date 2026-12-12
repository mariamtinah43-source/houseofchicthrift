import Link from 'next/link'
import { Reveal } from '@/components/motion'
import { ProductCard, ProductCardSkeleton } from '@/components/product-card'
import { getLatestProducts } from '@/lib/catalog'

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-20 md:px-10 md:py-28">
      <div className="flex items-end justify-between gap-6">
        <h2 className="font-serif text-4xl font-light md:text-6xl">
          Just <em>in</em>
        </h2>
        <Link href="/shop" className="border-b border-gold pb-0.5 text-xs tracking-[0.2em] uppercase">
          View all
        </Link>
      </div>
      {children}
    </section>
  )
}

export async function JustIn() {
  let products: Awaited<ReturnType<typeof getLatestProducts>> = []
  let failed = false
  try {
    products = await getLatestProducts(6)
  } catch {
    failed = true
  }

  return (
    <Shell>
      {failed ? (
        <p className="text-muted-foreground">New arrivals couldn&apos;t load right now. Please refresh in a moment.</p>
      ) : products.length === 0 ? (
        <p className="font-serif text-xl text-muted-foreground italic">The rail is being restocked — check back soon.</p>
      ) : (
        <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 md:-mx-10 md:px-10">
          {products.map((product, i) => (
            <li key={product.id} className="w-[68vw] shrink-0 snap-start sm:w-[42vw] lg:w-[23vw]">
              <Reveal delay={i * 90}>
                <ProductCard product={product} sizes="(min-width: 1024px) 23vw, 68vw" />
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  )
}

export function JustInSkeleton() {
  return (
    <Shell>
      <div className="flex gap-5 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-[68vw] shrink-0 sm:w-[42vw] lg:w-[23vw]">
            <ProductCardSkeleton />
          </div>
        ))}
      </div>
    </Shell>
  )
}
