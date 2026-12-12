'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { formatNaira } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useBag } from './bag-provider'
import { checkAvailability } from './check-availability'

export function BagDrawer() {
  const { items, isOpen, close, remove, removeMany, total } = useBag()
  const router = useRouter()
  const closeRef = useRef<HTMLButtonElement>(null)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [isOpen, close])

  async function goToCheckout() {
    setChecking(true)
    setMessage(null)
    try {
      const { unavailable } = await checkAvailability(items.map((i) => i.id))
      if (unavailable.length) {
        removeMany(unavailable.map((u) => u.id))
        setMessage(`Sorry — ${unavailable.map((u) => u.name).join(', ')} ${unavailable.length > 1 ? 'were' : 'was'} just taken and has been removed.`)
        return
      }
      close()
      router.push('/checkout')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className={cn('fixed inset-0 z-50', isOpen ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!isOpen}>
      <div
        className={cn('absolute inset-0 bg-foreground/30 transition-opacity duration-500', isOpen ? 'opacity-100' : 'opacity-0')}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        inert={!isOpen}
        className={cn(
          'absolute top-0 right-0 flex h-full w-full max-w-md flex-col border-l hairline bg-background transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)]',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b hairline px-6 py-5">
          <h2 className="font-serif text-2xl font-light">
            Your <em>bag</em>
          </h2>
          <button ref={closeRef} onClick={close} className="p-2 text-foreground" aria-label="Close bag">
            <X className="size-5" strokeWidth={1.25} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-serif text-xl italic text-muted-foreground">Your bag is empty.</p>
            <Link href="/shop" onClick={close} className="border-b border-gold pb-0.5 text-sm tracking-widest uppercase">
              Browse the rail
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex flex-1 flex-col overflow-y-auto px-6">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 border-b hairline py-5">
                  <div className="relative aspect-[3/4] w-20 shrink-0 bg-secondary">
                    {item.image && <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />}
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <Link href={`/shop/${item.slug}`} onClick={close} className="font-serif text-lg leading-snug">
                      {item.name}
                    </Link>
                    {item.size && <p className="text-sm text-muted-foreground">Size {item.size}</p>}
                    <p className="text-sm">{formatNaira(item.price)}</p>
                    <button
                      onClick={() => remove(item.id)}
                      className="mt-auto self-start text-xs tracking-widest text-muted-foreground uppercase underline-offset-4 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-4 border-t hairline px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {message && (
                <p role="alert" className="text-sm text-destructive">
                  {message}
                </p>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-sm tracking-widest uppercase">Subtotal</span>
                <span className="font-serif text-2xl">{formatNaira(total)}</span>
              </div>
              <p className="text-xs text-muted-foreground">Delivery is calculated at checkout.</p>
              <button
                onClick={goToCheckout}
                disabled={checking}
                className="min-h-[48px] bg-primary py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase transition-opacity disabled:opacity-60"
              >
                {checking ? 'Checking pieces…' : 'Checkout'}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
