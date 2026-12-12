import 'server-only'
import { ORDER_ITEMS_SELECT, normalizeOrder, normalizeOrderItem } from './db-contract'
import { getServiceClient, isServiceRoleConfigured } from './supabase/service'
import type { Order, OrderItem, Settings } from './types'

export async function getSettings(): Promise<Settings | null> {
  if (!isServiceRoleConfigured()) return null
  const { data, error } = await getServiceClient().from('settings').select('*').limit(1).maybeSingle()
  if (error) {
    console.error('[settings] load failed')
    return null
  }
  return (data as Settings | null) ?? null
}

export async function getOrderItems(orderId: string): Promise<OrderItem[]> {
  const { data, error } = await getServiceClient().from('order_items').select(ORDER_ITEMS_SELECT).eq('order_id', orderId)
  if (error) throw new Error('Could not load order items')
  return (data ?? []).map((row) => normalizeOrderItem(row as Record<string, unknown>))
}

export async function getOrderByReference(reference: string): Promise<{ order: Order; items: OrderItem[] } | null> {
  const ref = reference.trim().toUpperCase()
  const { data, error } = await getServiceClient().from('orders').select('*').eq('reference', ref).maybeSingle()
  if (error) throw new Error('Could not load order')
  if (!data) return null
  const order = normalizeOrder(data as Record<string, unknown>)
  return { order, items: await getOrderItems(order.id) }
}

export async function findOrderByReferenceAndPhone(reference: string, phone: string): Promise<Order | null> {
  const ref = reference.trim().toUpperCase()
  const { data, error } = await getServiceClient()
    .from('orders')
    .select('*')
    .eq('reference', ref)
    .eq('phone', phone)
    .maybeSingle()
  if (error) throw new Error('Could not load order')
  return data ? normalizeOrder(data as Record<string, unknown>) : null
}
