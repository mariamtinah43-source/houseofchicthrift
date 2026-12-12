'use client'

import { ChevronDown } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useRef, useTransition, type FormEvent } from 'react'
import type { ShopFilters as Filters } from '@/lib/catalog'
import type { Category } from '@/lib/types'

const fieldClass =
  'min-h-[44px] w-full appearance-none border-0 border-b hairline bg-transparent py-2 pr-7 text-base sm:text-sm focus:border-gold focus:ring-0 focus:outline-none'

export function ShopFilters({
  categories,
  sizes,
  conditions,
  current,
}: {
  categories: Category[]
  sizes: string[]
  conditions: string[]
  current: Filters
}) {
  const router = useRouter()
  const pathname = usePathname()
  const formRef = useRef<HTMLFormElement>(null)
  const [pending, startTransition] = useTransition()

  function apply(form: HTMLFormElement) {
    const params = new URLSearchParams()
    for (const [key, value] of new FormData(form)) {
      if (typeof value === 'string' && value.trim()) params.set(key, value.trim())
    }
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    apply(e.currentTarget)
  }

  function clear() {
    formRef.current?.reset()
    startTransition(() => router.push(pathname, { scroll: false }))
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={(e) => {
        if ((e.target as HTMLElement).tagName === 'SELECT') apply(e.currentTarget)
      }}
      aria-label="Filter pieces"
      className="grid grid-cols-2 items-end gap-x-4 gap-y-4 sm:gap-x-6 sm:gap-y-6 md:grid-cols-6"
      data-pending={pending || undefined}
    >
      <label className="flex flex-col gap-1">
        <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Category</span>
        <div className="relative">
          <select name="category" defaultValue={current.category ?? ''} className={fieldClass}>
            <option value="">All</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </div>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Size</span>
        <div className="relative">
          <select name="size" defaultValue={current.size ?? ''} className={fieldClass}>
            <option value="">All</option>
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </div>
      </label>
      <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
        <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Condition</span>
        <div className="relative">
          <select name="condition" defaultValue={current.condition ?? ''} className={fieldClass}>
            <option value="">All</option>
            {conditions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-1 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </div>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Min ₦</span>
        <input name="min" type="number" min={0} inputMode="numeric" defaultValue={current.min ?? ''} className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Max ₦</span>
        <input name="max" type="number" min={0} inputMode="numeric" defaultValue={current.max ?? ''} className={fieldClass} />
      </label>
      <div className="col-span-2 flex items-center gap-4 md:col-span-1">
        <button
          type="submit"
          className="min-h-[44px] flex-1 border border-foreground px-4 py-2 text-xs tracking-[0.2em] uppercase md:flex-none"
        >
          {pending ? 'Filtering…' : 'Apply'}
        </button>
        <button
          type="button"
          onClick={clear}
          className="min-h-[44px] px-2 text-xs tracking-[0.2em] text-muted-foreground uppercase underline-offset-4 hover:underline"
        >
          Clear
        </button>
      </div>
    </form>
  )
}
