import { notFound } from 'next/navigation'
import { ProductForm } from '@/components/admin/product-form'
import { Notice } from '@/components/page-intro'
import { requireAdmin } from '@/lib/admin-auth'
import { isUuid } from '@/lib/db-contract'
import type { Category, Product } from '@/lib/types'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) notFound()
  const { supabase } = await requireAdmin()
  if (!supabase) {
    return <Notice tone="error">Supabase service role is not connected yet.</Notice>
  }
  const [{ data: product }, { data: categories }] = await Promise.all([
    supabase.from('products').select('*').eq('id', id).maybeSingle(),
    supabase.from('categories').select('id, name, slug').order('name'),
  ])
  if (!product) notFound()
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-serif text-4xl font-light">Edit piece</h1>
      <ProductForm product={product as Product} categories={(categories ?? []) as Category[]} />
    </div>
  )
}
