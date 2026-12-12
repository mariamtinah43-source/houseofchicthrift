import type { MetadataRoute } from 'next'
import { getShopProducts, isDemoCatalog } from '@/lib/catalog'
import { SITE_URL } from '@/lib/env'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = ['', '/shop', '/how-to-order', '/about', '/contact', '/order-status'].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'daily' as const,
    priority: path === '' || path === '/shop' ? 1 : 0.7,
  }))

  if (isDemoCatalog()) return staticRoutes

  try {
    const products = await getShopProducts({})
    const productRoutes = products
      .filter((p) => p.status !== 'hidden')
      .map((p) => ({
        url: `${SITE_URL}/shop/${p.slug}`,
        lastModified: p.created_at ? new Date(p.created_at) : undefined,
        changeFrequency: 'daily' as const,
        priority: 0.8,
      }))
    return [...staticRoutes, ...productRoutes]
  } catch {
    return staticRoutes
  }
}
