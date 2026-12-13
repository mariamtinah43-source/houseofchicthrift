'use server'

import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import {
  ADMIN_COOKIE_NAME,
  createAdminCookieValue,
  isAdminPasswordConfigured,
  verifyAdminPassword,
} from '@/lib/admin-session'
import { RPC, isUuid, normalizeOrder } from '@/lib/db-contract'
import { notifyCustomerDecision } from '@/lib/email'
import { slugify } from '@/lib/format'
import { rateLimit } from '@/lib/rate-limit'
import { CONDITIONS, PRODUCT_STATUSES, type OrderStatus } from '@/lib/types'

export type ActionState = { error?: string; fields?: Record<string, string>; ok?: boolean } | null

const fail = (error: string): ActionState => ({ error })

async function requireAdminDb() {
  const { supabase } = await requireAdmin()
  if (!supabase) return null
  return supabase
}

/* ---------- Auth ---------- */

const loginSchema = z.object({ password: z.string().min(1, 'Enter the admin password').max(200) })

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  if (!isAdminPasswordConfigured()) {
    return fail('ADMIN_PASSWORD is not configured yet. Set it in .env or Vercel environment variables.')
  }
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
  if (!rateLimit(`admin-login:${ip}`, 5, 15 * 60_000)) {
    return fail('Too many sign-in attempts. Wait 15 minutes and try again.')
  }

  const parsed = loginSchema.safeParse({ password: form.get('password') })
  if (!parsed.success) return fail('Enter the admin password.')

  const expected = process.env.ADMIN_PASSWORD!
  if (!(await verifyAdminPassword(parsed.data.password, expected))) {
    await new Promise((r) => setTimeout(r, 400))
    return fail('Incorrect password.')
  }

  const token = await createAdminCookieValue()
  if (!token) return fail('Could not start admin session.')

  const cookieStore = await cookies()
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  redirect('/admin/orders')
}

export async function signOut() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE_NAME)
  redirect('/admin/login')
}

/* ---------- Products ---------- */

const productSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(2, 'Enter a name').max(120),
  slug: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? slugify(v) : '')),
  price: z.coerce.number({ error: 'Enter a price' }).int('Use whole naira').min(0).max(100_000_000),
  size: z.string().trim().max(30).optional(),
  brand: z.string().trim().max(80).optional(),
  condition: z.enum(CONDITIONS).optional().or(z.literal('')),
  category_id: z.string().max(64).optional(),
  description: z.string().trim().max(4000).optional(),
  status: z.enum(PRODUCT_STATUSES as [string, ...string[]]),
  images: z
    .array(
      z
        .url()
        .max(1000)
        .refine((u) => {
          const proto = new URL(u).protocol
          return proto === 'https:' || proto === 'http:'
        }, 'Image URL must use http or https'),
    )
    .max(12),
})

export async function saveProduct(_: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  const parsed = productSchema.safeParse({
    id: form.get('id') || undefined,
    name: form.get('name'),
    slug: form.get('slug') || undefined,
    price: form.get('price'),
    size: form.get('size') || undefined,
    brand: form.get('brand') || undefined,
    condition: form.get('condition') || undefined,
    category_id: form.get('category_id') || undefined,
    description: form.get('description') || undefined,
    status: form.get('status'),
    images: form.getAll('images').filter((v) => typeof v === 'string' && v),
  })
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message
    return { fields }
  }
  const { id, ...values } = parsed.data
  if (id && !isUuid(id)) return fail('Invalid piece.')
  if (values.category_id && !isUuid(values.category_id)) {
    return { fields: { category_id: 'Select a valid category' } }
  }

  const finalSlug = values.slug || slugify(values.name)
  if (!finalSlug) return { fields: { name: 'Enter a name with letters or numbers' } }

  const row = {
    ...values,
    slug: finalSlug,
    size: values.size || null,
    brand: values.brand || null,
    condition: values.condition || null,
    category_id: values.category_id || null,
    description: values.description || null,
  }

  const query = id ? supabase.from('products').update(row).eq('id', id) : supabase.from('products').insert(row)
  const { error } = await query
  if (error) {
    if (error.code === '23505') return { fields: { slug: 'That slug is already used by another piece' } }
    console.error('[admin/saveProduct]', error)
    return fail(`Could not save this piece (${error.code ?? 'error'}: ${error.message}).`)
  }
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath(`/shop/${finalSlug}`)
  revalidatePath('/')
  redirect('/admin/products')
}

const idSchema = z.string().min(1).max(64).refine(isUuid, 'Invalid ID')

export async function setProductVisibility(id: string, status: 'hidden' | 'available') {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success) return fail('Invalid piece')
  const { error } = await supabase.from('products').update({ status }).eq('id', id).in('status', ['hidden', 'available'])
  if (error) return fail('Could not update this piece.')
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath('/')
  return { ok: true }
}

export async function deleteProduct(id: string) {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success) return fail('Invalid piece')
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) return fail(error.code === '23503' ? 'This piece is part of an order — hide it instead.' : 'Could not delete this piece.')
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath('/')
  return { ok: true }
}

/* ---------- Categories ---------- */

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Enter a category name').max(60),
  slug: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v ? slugify(v) : '')),
})

export async function createCategory(_: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  const parsed = categorySchema.safeParse({
    name: form.get('name'),
    slug: form.get('slug') || undefined,
  })
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message
    return { fields }
  }
  const slug = parsed.data.slug || slugify(parsed.data.name)
  if (!slug) return { fields: { name: 'Enter a valid category name' } }

  const { error } = await supabase.from('categories').insert({ name: parsed.data.name, slug })
  if (error) {
    if (error.code === '23505') return { fields: { slug: 'That category slug already exists' } }
    return fail('Could not create category.')
  }
  revalidatePath('/admin/categories')
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  return { ok: true }
}

export async function deleteCategory(id: string): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success) return fail('Invalid category')
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) return fail('Could not delete this category.')
  revalidatePath('/admin/categories')
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  return { ok: true }
}

/* ---------- Orders ---------- */

async function loadOrderForEmail(supabase: NonNullable<Awaited<ReturnType<typeof requireAdmin>>['supabase']>, id: string) {
  const { data } = await supabase.from('orders').select('*').eq('id', id).maybeSingle()
  return data ? normalizeOrder(data) : null
}

export async function confirmOrder(id: string): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success) return fail('Invalid order')
  const { error } = await supabase.rpc('confirm_order', RPC.confirmOrder(id))
  if (error) return fail('Could not confirm this order. It may have changed — refresh and try again.')
  const order = await loadOrderForEmail(supabase, id)
  if (order?.email) await notifyCustomerDecision(order.email, order, 'confirmed')
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath('/')
  return { ok: true }
}

const reasonSchema = z.string().trim().min(3, 'Give a short reason').max(300)

export async function rejectOrder(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success) return fail('Invalid order')
  const reason = reasonSchema.safeParse(form.get('reason'))
  if (!reason.success) return { fields: { reason: reason.error.issues[0].message } }
  const { error } = await supabase.rpc('reject_order', RPC.rejectOrder(id, reason.data))
  if (error) return fail('Could not reject this order. Refresh and try again.')
  const order = await loadOrderForEmail(supabase, id)
  if (order?.email) await notifyCustomerDecision(order.email, order, 'rejected', reason.data)
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath('/')
  return { ok: true }
}

export async function cancelOrder(id: string): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success) return fail('Invalid order')
  const { error } = await supabase.rpc('cancel_order', RPC.cancelOrder(id))
  if (error) return fail('Could not cancel this order. Refresh and try again.')
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/admin/products')
  revalidatePath('/shop')
  revalidatePath('/')
  return { ok: true }
}

const NEXT_STATUS: OrderStatus[] = ['shipped', 'completed']

export async function setOrderStatus(id: string, status: OrderStatus): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  if (!idSchema.safeParse(id).success || !NEXT_STATUS.includes(status)) return fail('Invalid update')
  const { error } = await supabase.rpc('set_order_status', RPC.setOrderStatus(id, status))
  if (error) return fail('Could not update the order status.')
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
  return { ok: true }
}

/* ---------- Settings ---------- */

const settingsSchema = z.object({
  id: z.string().min(1).max(64),
  bank_name: z.string().trim().max(100),
  account_name: z.string().trim().max(120),
  account_number: z.string().trim().regex(/^\d{0,20}$/, 'Digits only'),
  reservation_minutes: z.coerce.number().int().min(5, 'At least 5 minutes').max(10_080),
  delivery_fee: z.coerce.number().int().min(0).max(10_000_000),
  delivery_enabled: z.boolean(),
  pickup_enabled: z.boolean(),
  whatsapp_number: z.string().trim().max(20).regex(/^\+?\d*$/, 'Digits only, e.g. 2348031234567'),
})

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await requireAdminDb()
  if (!supabase) return fail('Supabase service role is not configured yet.')
  const parsed = settingsSchema.safeParse({
    id: form.get('id'),
    bank_name: form.get('bank_name') ?? '',
    account_name: form.get('account_name') ?? '',
    account_number: form.get('account_number') ?? '',
    reservation_minutes: form.get('reservation_minutes'),
    delivery_fee: form.get('delivery_fee'),
    delivery_enabled: form.get('delivery_enabled') === 'on',
    pickup_enabled: form.get('pickup_enabled') === 'on',
    whatsapp_number: form.get('whatsapp_number') ?? '',
  })
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message
    return { fields }
  }
  const { id, ...values } = parsed.data
  if (!isUuid(id)) return fail('Invalid settings ID.')
  const { error } = await supabase
    .from('settings')
    .update({
      ...values,
      bank_name: values.bank_name || null,
      account_name: values.account_name || null,
      account_number: values.account_number || null,
      whatsapp_number: values.whatsapp_number || null,
    })
    .eq('id', id)
  if (error) return fail('Could not save settings.')
  revalidatePath('/admin/settings')
  revalidatePath('/checkout')
  revalidatePath('/contact')
  return { ok: true }
}
