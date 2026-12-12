import { CategoryManager } from '@/components/admin/category-manager'
import { Notice } from '@/components/page-intro'
import { requireAdmin } from '@/lib/admin-auth'
import type { Category } from '@/lib/types'

export default async function AdminCategoriesPage() {
  const { supabase } = await requireAdmin()
  const [{ data: categories, error }, { data: products }] = await Promise.all([
    supabase.from('categories').select('id, name, slug').order('name'),
    supabase.from('products').select('category_id'),
  ])

  const counts: Record<string, number> = {}
  for (const row of products ?? []) {
    const cid = (row as { category_id: string | null }).category_id
    if (cid) counts[cid] = (counts[cid] ?? 0) + 1
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-serif text-4xl font-light">Categories</h1>
      {error ? (
        <Notice tone="error">Could not load categories.</Notice>
      ) : (
        <CategoryManager categories={(categories ?? []) as Category[]} counts={counts} />
      )}
    </div>
  )
}
