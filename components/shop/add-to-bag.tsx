'use client'

import { useState } from 'react'
import { useBag, type BagItem } from '@/components/bag/bag-provider'
import { formatNaira } from '@/lib/format'
import type { ProductStatus } from '@/lib/types'
import { MAX_BAG_ITEMS } from '@/lib/validation'

export function AddToBag({ product, status }: { product: BagItem; status: ProductStatus }) {
  const { add, has, open, ready } = useBag()
  const [message, setMessage] = useState<string | null>(null)
  const inBag = ready && has(product.id)

  if (status !== 'available') {
    return (
      <button disabled className="min-h-[48px] w-full border border-foreground/30 py-4 text-sm tracking-[0.2em] text-muted-foreground uppercase">
        {status === 'sold' ? 'Sold' : 'Reserved — check back soon'}
      </button>
    )
  }

  function handleClick() {
    if (inBag) return open()
    const result = add(product)
    if (result === 'full') setMessage(`Your bag can hold up to ${MAX_BAG_ITEMS} pieces.`)
    else {
      setMessage(null)
      open()
    }
  }

  const label = inBag ? 'In your bag — view' : 'Add to bag'

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleClick}
        className="min-h-[48px] w-full bg-primary py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase hover:-translate-y-0.5 hover:shadow-md"
      >
        {label}
      </button>
      {message && (
        <p role="alert" className="animate-slide-down text-sm text-destructive">
          {message}
        </p>
      )}
      <div className="animate-page-in fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t hairline bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{product.name}</p>
          <p className="font-serif text-xl leading-tight">{formatNaira(product.price)}</p>
        </div>
        <button
          onClick={handleClick}
          className="min-h-[44px] shrink-0 bg-primary px-6 py-3 text-xs tracking-[0.2em] text-primary-foreground uppercase"
        >
          {label}
        </button>
      </div>
    </div>
  )
}
