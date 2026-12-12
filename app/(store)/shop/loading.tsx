import { ProductCardSkeleton } from '@/components/product-card'

export default function ShopLoading() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-14 md:px-10 md:py-20" aria-busy="true">
      <span className="sr-only">Loading pieces…</span>
      <div className="flex flex-col gap-4 border-b hairline pb-10">
        <div className="h-3 w-20 animate-pulse bg-secondary" />
        <div className="h-14 w-64 animate-pulse bg-secondary" />
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <li key={i}>
            <ProductCardSkeleton />
          </li>
        ))}
      </ul>
    </div>
  )
}
