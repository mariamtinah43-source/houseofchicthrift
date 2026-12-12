import 'server-only'
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from './demo-catalog'
import { isUuid } from './db-contract'
import { getPublicClient } from './supabase/public'
import { getServiceClient, isServiceRoleConfigured } from './supabase/service'
import type { Category, Product, ProductStatus } from './types'

export type ShopFilters = {
  category?: string
  size?: string
  condition?: string
  min?: number
  max?: number
}

const PRODUCT_SELECT = '*, category:categories(id, name, slug)'
const STATUS_RANK: Record<ProductStatus, number> = { available: 0, reserved: 1, sold: 2, hidden: 3 }

export function isDemoCatalog() {
  return getPublicClient() === null
}

/** Safety net: frees reservations whose payment window has passed. */
export async function releaseExpired() {
  if (!isServiceRoleConfigured()) return
  try {
    await getServiceClient().rpc('release_expired')
  } catch {
    console.error('[catalog] release_expired failed')
  }
}

export async function getCategories(): Promise<Category[]> {
  const supabase = getPublicClient()
  if (!supabase) return DEMO_CATEGORIES
  const { data, error } = await supabase.from('categories').select('id, name, slug').order('name')
  if (error) throw new Error('Could not load categories')
  return (data ?? []) as Category[]
}

function applyDemoFilters(products: Product[], filters: ShopFilters, categories: Category[]) {
  const categoryId = categories.find((c) => c.slug === filters.category)?.id
  return products.filter(
    (p) =>
      p.status !== 'hidden' &&
      (!filters.category || p.category_id === categoryId) &&
      (!filters.size || p.size === filters.size) &&
      (!filters.condition || p.condition === filters.condition) &&
      (filters.min === undefined || p.price >= filters.min) &&
      (filters.max === undefined || p.price <= filters.max),
  )
}

export async function getShopProducts(filters: ShopFilters): Promise<Product[]> {
  const supabase = getPublicClient()
  const categories = await getCategories()
  let products: Product[]

  if (!supabase) {
    products = applyDemoFilters(DEMO_PRODUCTS, filters, categories)
  } else {
    let query = supabase.from('products').select(PRODUCT_SELECT).neq('status', 'hidden')
    if (filters.category) {
      const categoryId = categories.find((c) => c.slug === filters.category)?.id
      if (!categoryId) return []
      query = query.eq('category_id', categoryId)
    }
    if (filters.size) query = query.eq('size', filters.size)
    if (filters.condition) query = query.eq('condition', filters.condition)
    if (filters.min !== undefined) query = query.gte('price', filters.min)
    if (filters.max !== undefined) query = query.lte('price', filters.max)
    const { data, error } = await query.order('created_at', { ascending: false }).limit(200)
    if (error) throw new Error('Could not load products')
    products = (data ?? []) as Product[]
  }

  return [...products].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status])
}

export async function getAvailableSizes(): Promise<string[]> {
  const supabase = getPublicClient()
  const rows = supabase
    ? ((await supabase.from('products').select('size').neq('status', 'hidden')).data ?? [])
    : DEMO_PRODUCTS
  const sizes = new Set<string>()
  for (const row of rows as { size: string | null }[]) if (row.size) sizes.add(row.size)
  return [...sizes].sort()
}

export async function getLatestProducts(limit = 6): Promise<Product[]> {
  const supabase = getPublicClient()
  if (!supabase) return DEMO_PRODUCTS.filter((p) => p.status === 'available').slice(0, limit)
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('status', 'available')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error('Could not load new arrivals')
  return (data ?? []) as Product[]
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = getPublicClient()
  if (!supabase) return DEMO_PRODUCTS.find((p) => p.slug === slug) ?? null
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .neq('status', 'hidden')
    .maybeSingle()
  if (error) throw new Error('Could not load this piece')
  return (data as Product | null) ?? null
}

/** Current status for each requested product; missing or hidden products are reported as unavailable. */
export async function getProductStatuses(ids: string[]): Promise<{ id: string; name: string; status: ProductStatus }[]> {
  const supabase = getPublicClient()
  if (!supabase) {
    return DEMO_PRODUCTS.filter((p) => ids.includes(p.id)).map(({ id, name, status }) => ({ id, name, status }))
  }
  const validIds = ids.filter(isUuid)
  if (validIds.length === 0) return []
  const { data, error } = await supabase.from('products').select('id, name, status').in('id', validIds)
  if (error) throw new Error('Could not check availability')
  return (data ?? []) as { id: string; name: string; status: ProductStatus }[]
}
