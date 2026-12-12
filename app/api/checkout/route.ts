import { NextResponse } from 'next/server'
import { getProductStatuses } from '@/lib/catalog'
import { RPC, friendlyRpcError, isUuid, readPlaceOrderResult } from '@/lib/db-contract'
import { notifyCustomerOrderPlaced } from '@/lib/email'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { getServiceClient, isServiceRoleConfigured } from '@/lib/supabase/service'
import { checkoutSchema, fieldErrors } from '@/lib/validation'

const MESSAGES: Record<string, string> = {
  INVALID_CART: 'Something is wrong with your bag. Please remove the pieces and add them again.',
  DELIVERY_DISABLED: 'Delivery isn’t available right now — please choose pickup.',
  PICKUP_DISABLED: 'Pickup isn’t available right now — please choose delivery.',
  UNKNOWN: 'We couldn’t place your order. Please try again.',
}

export async function POST(request: Request) {
  if (!rateLimit(`checkout:${clientIp(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429 })
  }
  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ fields: fieldErrors(parsed.error) }, { status: 400 })
  const input = parsed.data
  if (input.company) return NextResponse.json({ error: MESSAGES.UNKNOWN }, { status: 400 })
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: 'Checkout is not open yet. Please contact us to order.' }, { status: 503 })
  }

  const productIds = [...new Set(input.items)]
  const invalidIds = productIds.filter((id) => !isUuid(id))
  if (invalidIds.length > 0) {
    return NextResponse.json(
      {
        unavailable: invalidIds,
        error: 'Some sample or outdated pieces in your bag are no longer available and were removed.',
      },
      { status: 409 },
    )
  }

  const { data, error } = await getServiceClient().rpc(
    'place_order',
    RPC.placeOrder({ ...input, productIds }),
  )

  if (error) {
    const code = friendlyRpcError(error.message)
    if (code === 'ITEM_UNAVAILABLE') {
      const statuses = await getProductStatuses(productIds).catch(() => [])
      const available = new Set(statuses.filter((s) => s.status === 'available').map((s) => s.id))
      const unavailable = productIds.filter((id) => !available.has(id))
      const names = statuses.filter((s) => unavailable.includes(s.id)).map((s) => s.name)
      return NextResponse.json(
        {
          unavailable,
          error: `Sorry — ${names.length ? names.join(', ') : 'some pieces'} ${names.length === 1 ? 'was' : 'were'} just taken and removed from your bag.`,
        },
        { status: 409 },
      )
    }
    if (code === 'UNKNOWN') console.error('[checkout] place_order failed')
    return NextResponse.json({ error: MESSAGES[code] }, { status: 400 })
  }

  const result = readPlaceOrderResult(data)
  if (!result) {
    console.error('[checkout] unexpected place_order result')
    return NextResponse.json({ error: MESSAGES.UNKNOWN }, { status: 500 })
  }

  if (input.email) {
    await notifyCustomerOrderPlaced(input.email, { reference: result.reference, customer_name: input.fullName })
  }
  return NextResponse.json({ reference: result.reference })
}
