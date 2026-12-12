/**
 * Single place mapping the app to the existing Supabase schema (supabase-schema.sql).
 * If a function argument or column name differs in your schema, change it here only.
 */
import type { Order, OrderItem, OrderStatus } from './types'

export const BUCKETS = {
  receipts: 'receipts',
  productImages: 'product-images',
} as const

export const ADMINS_USER_COLUMN = 'user_id'

export const RPC = {
  placeOrder: (input: {
    fullName: string
    phone: string
    email: string
    deliveryMethod: 'delivery' | 'pickup'
    address: string
    city: string
    state: string
    productIds: string[]
  }) => ({
    p_customer_name: input.fullName,
    p_phone: input.phone,
    p_email: input.email || null,
    p_delivery_method: input.deliveryMethod,
    p_address: input.deliveryMethod === 'delivery' ? input.address : null,
    p_city: input.deliveryMethod === 'delivery' ? input.city : null,
    p_state: input.deliveryMethod === 'delivery' ? input.state : null,
    p_product_ids: input.productIds,
  }),
  submitReceipt: (input: {
    orderId: string
    filePath: string
    senderName: string
    transferAt: string
    amount: number
  }) => ({
    p_order_id: input.orderId,
    p_file_path: input.filePath,
    p_sender_name: input.senderName,
    p_transfer_at: input.transferAt,
    p_amount: input.amount,
  }),
  confirmOrder: (orderId: string) => ({ p_order_id: orderId }),
  rejectOrder: (orderId: string, reason: string) => ({ p_order_id: orderId, p_reason: reason }),
  setOrderStatus: (orderId: string, status: OrderStatus) => ({ p_order_id: orderId, p_status: status }),
  cancelOrder: (orderId: string) => ({ p_order_id: orderId }),
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string) {
  return UUID_RE.test(value)
}

type Row = Record<string, unknown>

const str = (v: unknown) => (v === null || v === undefined ? null : String(v))
const num = (v: unknown) => Number(v ?? 0)

/** Reads the result of place_order whether it returns a row, an array, or a bare reference. */
export function readPlaceOrderResult(data: unknown): { reference: string; orderId: string | null } | null {
  const row = (Array.isArray(data) ? data[0] : data) as Row | string | null
  if (!row) return null
  if (typeof row === 'string') return { reference: row, orderId: null }
  const reference = str(row.reference ?? row.order_reference)
  if (!reference) return null
  return { reference, orderId: str(row.id ?? row.order_id) }
}

export function normalizeOrder(row: Row): Order {
  return {
    id: String(row.id),
    reference: String(row.reference),
    customer_name: String(row.customer_name ?? row.full_name ?? ''),
    phone: String(row.phone ?? ''),
    email: str(row.email),
    delivery_method: (row.delivery_method as Order['delivery_method']) ?? 'pickup',
    address: str(row.address),
    city: str(row.city),
    state: str(row.state),
    subtotal: num(row.subtotal),
    delivery_fee: num(row.delivery_fee),
    total: num(row.total),
    status: row.status as OrderStatus,
    expires_at: str(row.expires_at),
    created_at: String(row.created_at ?? ''),
    rejection_reason: str(row.rejection_reason),
  }
}

export function normalizeOrderItem(row: Row): OrderItem {
  const product = (row.product ?? null) as Row | null
  const images = (product?.images as string[] | null) ?? null
  return {
    id: String(row.id),
    product_id: str(row.product_id),
    name: String(row.name ?? row.product_name ?? product?.name ?? 'Item'),
    price: num(row.price ?? row.unit_price ?? product?.price),
    size: str(row.size ?? product?.size),
    image: images?.[0] ?? null,
  }
}

export const ORDER_ITEMS_SELECT = '*, product:products(name, price, size, images)'

export function friendlyRpcError(message: string) {
  if (message.includes('ITEM_UNAVAILABLE')) return 'ITEM_UNAVAILABLE'
  if (message.includes('INVALID_CART')) return 'INVALID_CART'
  if (message.includes('DELIVERY_DISABLED')) return 'DELIVERY_DISABLED'
  if (message.includes('PICKUP_DISABLED')) return 'PICKUP_DISABLED'
  return 'UNKNOWN'
}
