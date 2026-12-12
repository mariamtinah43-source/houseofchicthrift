import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AddToBag } from '@/components/shop/add-to-bag'
import { Gallery } from '@/components/shop/gallery'
import { getProductBySlug, releaseExpired } from '@/lib/catalog'
import { formatNaira } from '@/lib/format'

export const dynamic = 'force-dynamic'

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug).catch(() => null)
  if (!product) return { title: 'Piece not found' }
  return {
    title: product.name,
    description: product.description?.slice(0, 160) ?? `${product.name} — one of a kind at House of Chic Thrift.`,
    openGraph: { images: product.images?.[0] ? [product.images[0]] : undefined },
  }
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params
  await releaseExpired()
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const details = [
    ['Size', product.size],
    ['Condition', product.condition],
    ['Brand', product.brand],
    ['Category', product.category?.name],
  ].filter((d): d is [string, string] => Boolean(d[1]))

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 pt-8 pb-28 md:px-10 md:py-16">
      <nav aria-label="Breadcrumb" className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
        <Link href="/shop" className="hover:text-foreground">
          The rail
        </Link>{' '}
        / <span aria-current="page">{product.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <Gallery images={product.images ?? []} name={product.name} status={product.status} />

        <div className="flex flex-col gap-8 md:sticky md:top-28 md:self-start">
          <div className="flex flex-col gap-3">
            <h1 className="font-serif text-4xl leading-tight font-light text-balance md:text-5xl">{product.name}</h1>
            <p className="font-serif text-3xl">{formatNaira(product.price)}</p>
          </div>

          <dl className="grid grid-cols-2 border-t hairline">
            {details.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1 border-b hairline py-4">
                <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <AddToBag
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              size: product.size,
              image: product.images?.[0] ?? null,
            }}
            status={product.status}
          />

          {product.description && (
            <div className="flex flex-col gap-2">
              <h2 className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">About this piece</h2>
              <p className="whitespace-pre-line text-pretty">{product.description}</p>
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            Only one available. Reserving holds it for you while you pay by transfer.{' '}
            <Link href="/how-to-order" className="underline underline-offset-4">
              How ordering works
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
