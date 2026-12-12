'use client'

import { X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { saveProduct } from '@/app/admin/actions'
import { Field, inputClass } from '@/components/form-field'
import { Notice } from '@/components/page-intro'
import { BUCKETS } from '@/lib/db-contract'
import { slugify } from '@/lib/format'
import { getBrowserClient } from '@/lib/supabase/browser'
import { CONDITIONS, PRODUCT_STATUSES, type Category, type Product } from '@/lib/types'

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_IMAGE_BYTES = 8 * 1024 * 1024

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveProduct, null)
  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [images, setImages] = useState<string[]>(product?.images ?? [])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const f = state?.fields ?? {}

  async function onFiles(files: FileList | null) {
    if (!files?.length) return
    const supabase = getBrowserClient()
    if (!supabase) return setUploadError('Supabase is not connected.')
    setUploading(true)
    setUploadError(null)
    try {
      const uploaded: string[] = []
      for (const file of Array.from(files).slice(0, 12 - images.length)) {
        const ext = IMAGE_TYPES[file.type]
        if (!ext) throw new Error(`${file.name}: use JPG, PNG or WEBP`)
        if (file.size > MAX_IMAGE_BYTES) throw new Error(`${file.name}: must be 8MB or smaller`)
        const path = `${crypto.randomUUID()}.${ext}`
        const { error } = await supabase.storage.from(BUCKETS.productImages).upload(path, file, { contentType: file.type })
        if (error) throw new Error(`${file.name}: upload failed`)
        uploaded.push(supabase.storage.from(BUCKETS.productImages).getPublicUrl(path).data.publicUrl)
      }
      setImages((prev) => [...prev, ...uploaded])
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <form action={action} className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
      {product && <input type="hidden" name="id" value={product.id} />}
      {images.map((url) => (
        <input key={url} type="hidden" name="images" value={url} />
      ))}

      <div className="flex flex-col gap-6">
        <Field
          label="Name"
          name="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (!slugTouched) setSlug(slugify(e.target.value))
          }}
          error={f.name}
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
          hint={`/shop/${slugify(slug || name) || '…'}`}
        />
        <div className="grid gap-6 sm:grid-cols-3">
          <Field label="Price (₦)" name="price" type="number" inputMode="numeric" min={0} defaultValue={product?.price ?? ''} error={f.price} required />
          <Field label="Size" name="size" defaultValue={product?.size ?? ''} error={f.size} />
          <Field label="Brand" name="brand" defaultValue={product?.brand ?? ''} error={f.brand} />
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          <Field label="Condition" name="condition" error={f.condition}>
            <select id="f-condition" name="condition" defaultValue={product?.condition ?? ''} className={inputClass}>
              <option value="">—</option>
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Category" name="category_id" error={f.category_id}>
            <select id="f-category_id" name="category_id" defaultValue={product?.category_id ?? ''} className={inputClass}>
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Status" name="status" error={f.status}>
            <select id="f-status" name="status" defaultValue={product?.status ?? 'available'} className={`${inputClass} capitalize`}>
              {PRODUCT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Description" name="description" error={f.description}>
          <textarea id="f-description" name="description" rows={6} defaultValue={product?.description ?? ''} className={`${inputClass} resize-y`} />
        </Field>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Photos</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images.map((url, i) => (
            <li key={url} className="relative aspect-square overflow-hidden bg-secondary">
              <Image src={url} alt={`Photo ${i + 1}`} fill sizes="120px" className="object-cover" />
              {i === 0 ? (
                <span className="absolute bottom-1 left-1 bg-background/90 px-1.5 py-0.5 text-[10px] tracking-[0.15em] uppercase">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setImages((prev) => [url, ...prev.filter((u) => u !== url)])}
                  className="absolute bottom-1 left-1 bg-background/90 px-1.5 py-0.5 text-[10px] tracking-[0.15em] uppercase hover:bg-background"
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((u) => u !== url))}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1 right-1 flex size-7 items-center justify-center bg-background/90"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <label className="flex cursor-pointer flex-col items-center gap-1 border border-dashed border-gold px-4 py-8 text-center text-sm">
          {uploading ? 'Uploading…' : 'Add photos'}
          <span className="text-xs text-muted-foreground">JPG, PNG or WEBP · max 8MB each · first photo is the cover</span>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={(e) => {
            void onFiles(e.target.files)
            e.target.value = ''
          }} />
        </label>
        {uploadError && <Notice tone="error">{uploadError}</Notice>}
        {f.images && <Notice tone="error">{f.images}</Notice>}
        {state?.error && <Notice tone="error">{state.error}</Notice>}
        <div className="flex items-center gap-4 pt-4">
          <button disabled={pending || uploading} className="min-h-[48px] bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase disabled:opacity-60">
            {pending ? 'Saving…' : 'Save piece'}
          </button>
          <Link href="/admin/products" className="inline-flex min-h-[44px] items-center text-xs tracking-[0.2em] text-muted-foreground uppercase">
            Cancel
          </Link>
        </div>
      </div>
    </form>
  )
}
