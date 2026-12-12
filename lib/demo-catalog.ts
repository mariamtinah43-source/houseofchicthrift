import type { Category, Product } from './types'

/** Shown only while Supabase isn't connected, so the storefront can be previewed. */
export const DEMO_CATEGORIES: Category[] = [
  { id: 'cat-tops', name: 'Tops', slug: 'tops' },
  { id: 'cat-outerwear', name: 'Outerwear', slug: 'outerwear' },
  { id: 'cat-dresses', name: 'Dresses & skirts', slug: 'dresses-skirts' },
  { id: 'cat-knitwear', name: 'Knitwear', slug: 'knitwear' },
]

const day = 86_400_000
const at = (daysAgo: number) => new Date(Date.UTC(2026, 11, 12) - daysAgo * day).toISOString()

function product(p: Omit<Product, 'category'>): Product {
  return { ...p, category: DEMO_CATEGORIES.find((c) => c.id === p.category_id) ?? null }
}

export const DEMO_PRODUCTS: Product[] = [
  product({
    id: 'demo-silk-blouse',
    name: 'Ivory silk blouse with pearl buttons',
    slug: 'ivory-silk-blouse',
    price: 18500,
    size: 'M',
    brand: 'Vintage',
    condition: 'Excellent',
    category_id: 'cat-tops',
    description: 'Fluid ivory silk with a soft collar and a row of pearl buttons. Light, breathable and easy to dress up or down.',
    status: 'available',
    images: ['/demo/silk-blouse.png'],
    created_at: at(0),
  }),
  product({
    id: 'demo-slip-dress',
    name: 'Champagne satin slip dress',
    slug: 'champagne-satin-slip-dress',
    price: 24000,
    size: 'S',
    brand: 'Reformation',
    condition: 'Like new',
    category_id: 'cat-dresses',
    description: 'Bias-cut satin that skims the body, with adjustable straps. Worn once.',
    status: 'available',
    images: ['/demo/slip-dress.png'],
    created_at: at(1),
  }),
  product({
    id: 'demo-camel-coat',
    name: 'Camel wool overcoat',
    slug: 'camel-wool-overcoat',
    price: 42000,
    size: 'L',
    brand: 'Max Mara',
    condition: 'Very good',
    category_id: 'cat-outerwear',
    description: 'A classic double-breasted camel coat in heavy wool. Fully lined, with deep pockets.',
    status: 'reserved',
    images: ['/demo/camel-coat.png'],
    created_at: at(2),
  }),
  product({
    id: 'demo-pleated-skirt',
    name: 'Blush pleated midi skirt',
    slug: 'blush-pleated-midi-skirt',
    price: 15000,
    size: 'M',
    brand: 'Zara',
    condition: 'Excellent',
    category_id: 'cat-dresses',
    description: 'Sunray pleats in a soft blush, with an elasticated waist and a gentle swing.',
    status: 'available',
    images: ['/demo/pleated-skirt.png'],
    created_at: at(3),
  }),
  product({
    id: 'demo-knit-cardigan',
    name: 'Cream cable-knit cardigan',
    slug: 'cream-cable-knit-cardigan',
    price: 16500,
    size: 'M',
    brand: 'Vintage',
    condition: 'Good',
    category_id: 'cat-knitwear',
    description: 'Chunky cable knit with gold buttons. Cosy, slightly oversized fit.',
    status: 'available',
    images: ['/demo/knit-cardigan.png'],
    created_at: at(4),
  }),
  product({
    id: 'demo-denim-jacket',
    name: 'Light-wash denim jacket',
    slug: 'light-wash-denim-jacket',
    price: 20000,
    size: 'L',
    brand: "Levi's",
    condition: 'Very good',
    category_id: 'cat-outerwear',
    description: 'A softly faded trucker jacket that only gets better with wear.',
    status: 'sold',
    images: ['/demo/denim-jacket.png'],
    created_at: at(5),
  }),
]
