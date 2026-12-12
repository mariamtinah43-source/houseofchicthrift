import Link from 'next/link'

export default function PayNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-5 py-32 text-center">
      <h1 className="font-serif text-5xl font-light">
        Order <em>not found</em>
      </h1>
      <p className="text-muted-foreground">Check the reference and try again, or track your order with your phone number.</p>
      <Link href="/order-status" className="bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase">
        Track an order
      </Link>
    </div>
  )
}
