'use client'

import Image from 'next/image'
import { useState } from 'react'
import { StatusBadge } from '@/components/product-card'
import type { ProductStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export function Gallery({ images, name, status }: { images: string[]; name: string; status: ProductStatus }) {
  const [active, setActive] = useState(0)
  const current = images[active]

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
        {current ? (
          <Image
            key={current}
            src={current}
            alt={`${name}${images.length > 1 ? `, photo ${active + 1} of ${images.length}` : ''}`}
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="animate-fade-in object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-serif text-muted-foreground italic">No photo yet</div>
        )}
        <StatusBadge status={status} />
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-2" aria-label="Photos">
          {images.map((src, i) => (
            <li key={src}>
              <button
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  'relative block aspect-square w-full overflow-hidden border transition-all duration-300',
                  i === active ? 'border-gold scale-[1.02]' : 'border-transparent opacity-65 hover:opacity-100',
                )}
              >
                <Image src={src} alt="" fill sizes="20vw" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
