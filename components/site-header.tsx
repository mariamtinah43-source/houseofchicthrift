'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useBag } from './bag/bag-provider'

const NAV = [
  { href: '/shop', label: 'Shop' },
  { href: '/how-to-order', label: 'How to order' },
  { href: '/about', label: 'About' },
  { href: '/order-status', label: 'Track order' },
  { href: '/contact', label: 'Contact' },
]

export function SiteHeader() {
  const { items, open, ready } = useBag()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-40 border-b hairline bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-5 md:h-20 md:gap-6 md:px-10">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" onClick={() => setMenuOpen(false)}>
          <Image src="/logo.png" alt="" width={36} height={36} className="size-8 shrink-0 rounded-full object-cover sm:size-9" />
          <span className="truncate font-serif text-lg leading-none font-light tracking-wide sm:text-xl md:text-2xl">
            House of <em>Chic</em> Thrift
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'border-b pb-0.5 text-xs tracking-[0.2em] uppercase transition-colors',
                    pathname.startsWith(item.href) ? 'border-gold' : 'border-transparent hover:border-gold',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            onClick={open}
            className="group flex min-h-[44px] items-center gap-2 px-2 text-xs tracking-[0.2em] uppercase hover:text-gold"
          >
            Bag
            <span
              key={ready ? items.length : 'init'}
              className="animate-bag-pop flex size-6 items-center justify-center rounded-full border border-gold text-[11px] tracking-normal transition-colors group-hover:bg-gold group-hover:text-primary-foreground"
            >
              {ready ? items.length : 0}
            </span>
            <span className="sr-only">items, open bag</span>
          </button>
          <button
            className="flex size-11 items-center justify-center lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? <X className="size-5" strokeWidth={1.25} /> : <Menu className="size-5" strokeWidth={1.25} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="animate-slide-down border-t hairline bg-background/95 backdrop-blur lg:hidden"
        >
          <ul className="flex flex-col px-5 py-3">
            {NAV.map((item, i) => {
              const active = pathname.startsWith(item.href)
              return (
                <li
                  key={item.href}
                  style={{ animationDelay: `${i * 45}ms` }}
                  className="animate-fade-in border-b hairline last:border-b-0"
                >
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-[48px] items-center justify-between py-2.5 font-serif text-2xl font-light hover:translate-x-1',
                      active && 'text-gold italic',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </header>
  )
}
