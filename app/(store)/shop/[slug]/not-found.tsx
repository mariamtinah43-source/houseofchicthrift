import Link from 'next/link'

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-5 py-32 text-center">
      <h1 className="font-serif text-5xl font-light">
        This piece has <em>moved on</em>
      </h1>
      <p className="text-muted-foreground">It may have been sold or taken off the rail.</p>
      <Link href="/shop" className="bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase">
        Back to the rail
      </Link>
    </div>
  )
}
