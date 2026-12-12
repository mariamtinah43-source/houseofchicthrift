import Image from 'next/image'
import Link from 'next/link'
import { formatNaira } from '@/lib/format'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StatusBadge({ status }: { status: Product['status'] }) {
  if (status === 'available') return null
  return (
    <span
      className={cn(
        'absolute top-3 left-3 px-3 py-1 text-[11px] tracking-[0.2em] uppercase',
        status === 'sold' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground',
      )}
    >
      {status === 'sold' ? 'Sold' : status === 'reserved' ? 'Reserved' : 'Hidden'}
    </span>
  )
}

export function ProductCard({ product, sizes = '(min-width: 1024px) 25vw, 50vw' }: { product: Product; sizes?: string }) {
  const image = product.images?.[0]
  const unavailable = product.status !== 'available'
  return (
    <Link href={`/shop/${product.slug}`} className="group flex flex-col gap-3 transition-transform duration-300 active:scale-[0.99]">
      <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            sizes={sizes}
            className={cn(
              'object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105',
              unavailable && 'opacity-60 grayscale-[40%]',
            )}
          />
        ) : (
          <div className="flex h-full items-center justify-center font-serif text-muted-foreground italic">No photo yet</div>
        )}
        <StatusBadge status={product.status} />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-serif text-base leading-snug text-pretty transition-colors duration-300 group-hover:text-gold sm:text-lg">{product.name}</h3>
        <p className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs text-muted-foreground sm:text-sm">
          <span className="truncate">{[product.size && `Size ${product.size}`, product.condition].filter(Boolean).join(' · ')}</span>
          <span className={cn('shrink-0 text-foreground', product.status === 'sold' && 'line-through')}>{formatNaira(product.price)}</span>
        </p>
      </div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="aspect-[3/4] animate-pulse bg-secondary" />
      <div className="h-5 w-3/4 animate-pulse bg-secondary" />
      <div className="h-4 w-1/2 animate-pulse bg-secondary" />
    </div>
  )
}
