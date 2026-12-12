'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { MAX_BAG_ITEMS } from '@/lib/validation'

export type BagItem = {
  id: string
  slug: string
  name: string
  price: number
  size: string | null
  image: string | null
}

type AddResult = 'added' | 'exists' | 'full'

type BagContextValue = {
  items: BagItem[]
  ready: boolean
  total: number
  isOpen: boolean
  open: () => void
  close: () => void
  add: (item: BagItem) => AddResult
  remove: (id: string) => void
  removeMany: (ids: string[]) => void
  clear: () => void
  has: (id: string) => boolean
}

const STORAGE_KEY = 'hoc-bag-v1'
const BagContext = createContext<BagContextValue | null>(null)

function readStoredBag(): BagItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    const seen = new Set<string>()
    return parsed
      .filter((i): i is BagItem => typeof i?.id === 'string' && typeof i?.name === 'string' && typeof i?.price === 'number')
      .filter((i) => !seen.has(i.id) && Boolean(seen.add(i.id)))
      .slice(0, MAX_BAG_ITEMS)
  } catch {
    return []
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([])
  const [ready, setReady] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setItems(readStoredBag())
    setReady(true)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(readStoredBag())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items, ready])

  const add = useCallback(
    (item: BagItem): AddResult => {
      if (items.some((i) => i.id === item.id)) return 'exists'
      if (items.length >= MAX_BAG_ITEMS) return 'full'
      setItems((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item]))
      return 'added'
    },
    [items],
  )

  const value = useMemo<BagContextValue>(
    () => ({
      items,
      ready,
      total: items.reduce((sum, i) => sum + i.price, 0),
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      add,
      remove: (id) => setItems((prev) => prev.filter((i) => i.id !== id)),
      removeMany: (ids) => setItems((prev) => prev.filter((i) => !ids.includes(i.id))),
      clear: () => setItems([]),
      has: (id) => items.some((i) => i.id === id),
    }),
    [items, ready, isOpen, add],
  )

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>
}

export function useBag() {
  const ctx = useContext(BagContext)
  if (!ctx) throw new Error('useBag must be used inside BagProvider')
  return ctx
}
