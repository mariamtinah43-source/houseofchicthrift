import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t hairline">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-14 md:flex-row md:justify-between md:px-10">
        <div className="flex max-w-sm flex-col gap-3">
          <p className="font-serif text-3xl font-light">
            House of <em>Chic</em> Thrift
          </p>
          <p className="text-sm text-muted-foreground">
            One-of-a-kind, pre-loved pieces, hand-picked and cared for. When it&apos;s gone, it&apos;s gone.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm">
          <Link href="/shop" className="underline-offset-4 hover:text-gold hover:underline">Shop</Link>
          <Link href="/how-to-order" className="underline-offset-4 hover:text-gold hover:underline">How to order</Link>
          <Link href="/order-status" className="underline-offset-4 hover:text-gold hover:underline">Track an order</Link>
          <Link href="/about" className="underline-offset-4 hover:text-gold hover:underline">About</Link>
          <Link href="/contact" className="underline-offset-4 hover:text-gold hover:underline">Contact</Link>
        </nav>
      </div>
      <div className="border-t hairline">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-muted-foreground md:px-10">
          {'© 2026 House of Chic Thrift · Lagos, Nigeria'}
        </p>
      </div>
    </footer>
  )
}
