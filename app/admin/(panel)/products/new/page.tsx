import { ProductForm } from '@/components/admin/product-form'
import { requireAdmin } from '@/lib/admin-auth'
import type { Category } from '@/lib/types'

export default async function NewProductPage() {
  const { supabase } = await requireAdmin()
  const { data } = await supabase.from('categories').select('id, name, slug').order('name')
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-serif text-4xl font-light">New piece</h1>
      <ProductForm categories={(data ?? []) as Category[]} />
    </div>
  )
}
