'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export function AdminNav({ awaiting }: { awaiting: number }) {
  const pathname = usePathname()
  const links = [
    { href: '/admin/orders', label: 'Orders', badge: awaiting },
    { href: '/admin/products', label: 'Products' },
    { href: '/admin/categories', label: 'Categories' },
    { href: '/admin/settings', label: 'Settings' },
  ]
  return (
    <nav aria-label="Studio" className="no-scrollbar mx-auto flex max-w-7xl gap-6 overflow-x-auto px-5 md:px-10">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname.startsWith(l.href) ? 'page' : undefined}
          className={cn(
            'flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 py-3 text-xs tracking-[0.2em] whitespace-nowrap uppercase',
            pathname.startsWith(l.href) ? 'border-gold' : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {l.label}
          {l.badge ? <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] text-primary-foreground">{l.badge}</span> : null}
        </Link>
      ))}
    </nav>
  )
}
