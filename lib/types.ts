export type ProductStatus = 'available' | 'reserved' | 'sold' | 'hidden'

export const PRODUCT_STATUSES: ProductStatus[] = ['available', 'reserved', 'sold', 'hidden']

export const CONDITIONS = ['New with tags', 'Like new', 'Excellent', 'Very good', 'Good'] as const

export type Category = {
  id: string
  name: string
  slug: string
}

export type Product = {
  id: string
  name: string
  slug: string
  price: number
  size: string | null
  brand: string | null
  condition: string | null
  category_id: string | null
  description: string | null
  status: ProductStatus
  images: string[] | null
  created_at: string
  category?: Category | null
}

export type OrderStatus =
  | 'pending_payment'
  | 'awaiting_verification'
  | 'confirmed'
  | 'shipped'
  | 'completed'
  | 'rejected'
  | 'expired'
  | 'cancelled'

export const ORDER_STATUSES: OrderStatus[] = [
  'awaiting_verification',
  'pending_payment',
  'confirmed',
  'shipped',
  'completed',
  'rejected',
  'expired',
  'cancelled',
]

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  awaiting_verification: 'Awaiting verification',
  confirmed: 'Payment confirmed',
  shipped: 'Shipped',
  completed: 'Completed',
  rejected: 'Payment rejected',
  expired: 'Expired',
  cancelled: 'Cancelled',
}

export type DeliveryMethod = 'delivery' | 'pickup'

export type Settings = {
  id: string | number
  bank_name: string | null
  account_name: string | null
  account_number: string | null
  reservation_minutes: number | null
  delivery_fee: number | null
  delivery_enabled: boolean
  pickup_enabled: boolean
  whatsapp_number: string | null
}

export type OrderItem = {
  id: string
  product_id: string | null
  name: string
  price: number
  size: string | null
  image: string | null
}

export type Order = {
  id: string
  reference: string
  customer_name: string
  phone: string
  email: string | null
  delivery_method: DeliveryMethod
  address: string | null
  city: string | null
  state: string | null
  subtotal: number
  delivery_fee: number
  total: number
  status: OrderStatus
  expires_at: string | null
  created_at: string
  rejection_reason: string | null
}

export type Receipt = {
  id: string
  order_id: string
  file_path: string
  sender_name: string | null
  transfer_at: string | null
  amount: number | null
  created_at: string
}
