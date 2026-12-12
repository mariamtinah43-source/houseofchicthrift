import { NextResponse } from 'next/server'
import { findOrderByReferenceAndPhone, getOrderItems } from '@/lib/orders'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { isServiceRoleConfigured } from '@/lib/supabase/service'
import { lookupSchema } from '@/lib/validation'

const NOT_FOUND = 'We couldn’t find an order with that reference and phone number.'

export async function POST(request: Request) {
  if (!rateLimit(`lookup:${clientIp(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 })
  }
  const parsed = lookupSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Check the reference and phone number.' }, { status: 400 })
  if (parsed.data.company) return NextResponse.json({ error: NOT_FOUND }, { status: 404 })
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: 'Order tracking is not available yet. Please contact us.' }, { status: 503 })
  }

  try {
    const order = await findOrderByReferenceAndPhone(parsed.data.reference, parsed.data.phone)
    if (!order) return NextResponse.json({ error: NOT_FOUND }, { status: 404 })
    const items = await getOrderItems(order.id)
    return NextResponse.json({
      order: {
        reference: order.reference,
        status: order.status,
        subtotal: order.subtotal,
        delivery_fee: order.delivery_fee,
        total: order.total,
        created_at: order.created_at,
        expires_at: order.expires_at,
        items: items.map(({ name, price, size }) => ({ name, price, size })),
      },
    })
  } catch {
    console.error('[lookup] failed')
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
