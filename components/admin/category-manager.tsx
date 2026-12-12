'use client'

import { useActionState, useState, useTransition } from 'react'
import { createCategory, deleteCategory, type ActionState } from '@/app/admin/actions'
import { Field } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import { slugify } from '@/lib/format'
import type { Category } from '@/lib/types'

export function CategoryManager({
  categories,
  counts,
}: {
  categories: Category[]
  counts: Record<string, number>
}) {
  const [state, action, pending] = useActionState(createCategory, null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [deleting, startTransition] = useTransition()
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const f = state?.fields ?? {}

  function onDelete(cat: Category) {
    if (!window.confirm(`Delete "${cat.name}"? Any pieces in it will become uncategorized.`)) return
    setDeleteError(null)
    startTransition(async () => {
      const res = await deleteCategory(cat.id)
      if (res?.error) setDeleteError(res.error)
    })
  }

  return (
    <div className="grid gap-12 md:grid-cols-[1fr_1.3fr]">
      <form
        action={async (fd) => {
          await action(fd)
          setName('')
          setSlug('')
          setSlugTouched(false)
        }}
        className="flex flex-col gap-6 border-t hairline pt-6 md:border-t-0 md:pt-0"
      >
        <h2 className="font-serif text-2xl font-light">Add category</h2>
        <Field
          label="Name"
          name="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (!slugTouched) setSlug(slugify(e.target.value))
          }}
          error={f.name}
          placeholder="e.g. Accessories"
          required
        />
        <Field
          label="Slug"
          name="slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true)
            setSlug(e.target.value)
          }}
          error={f.slug}
          hint={`/shop?category=${slugify(slug || name) || '…'}`}
        />
        {state?.error && <Notice tone="error">{state.error}</Notice>}
        {state?.ok && <Notice>Category added.</Notice>}
        <button
          disabled={pending}
          className="min-h-[44px] self-start bg-primary px-6 py-3 text-xs tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60"
        >
          {pending ? 'Adding…' : 'Add category'}
        </button>
      </form>

      <div className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl font-light">Existing categories</h2>
        {deleteError && <Notice tone="error">{deleteError}</Notice>}
        {categories.length === 0 ? (
          <p className="py-10 font-serif text-xl text-muted-foreground italic">No categories yet.</p>
        ) : (
          <ul className="divide-y divide-border/40 border-y hairline">
            {categories.map((cat) => {
              const count = counts[cat.id] ?? 0
              return (
                <li key={cat.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="font-serif text-xl leading-snug">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">
                      /{cat.slug} · {count} {count === 1 ? 'piece' : 'pieces'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => onDelete(cat)}
                    className="min-h-[40px] shrink-0 px-2 text-xs tracking-[0.15em] text-destructive uppercase underline-offset-4 hover:underline disabled:opacity-50"
                  >
                    Delete
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
