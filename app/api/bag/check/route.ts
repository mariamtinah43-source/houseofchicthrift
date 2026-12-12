import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getProductStatuses, releaseExpired } from '@/lib/catalog'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { MAX_BAG_ITEMS } from '@/lib/validation'

const schema = z.object({ ids: z.array(z.string().trim().min(1).max(64)).max(MAX_BAG_ITEMS) })

export async function POST(request: Request) {
  if (!rateLimit(`bag:${clientIp(request)}`, 30, 60_000)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid bag' }, { status: 400 })
  const ids = [...new Set(parsed.data.ids)]
  if (ids.length === 0) return NextResponse.json({ unavailable: [] })

  try {
    await releaseExpired()
    const statuses = await getProductStatuses(ids)
    const byId = new Map(statuses.map((s) => [s.id, s]))
    const unavailable = ids
      .filter((id) => byId.get(id)?.status !== 'available')
      .map((id) => ({ id, name: byId.get(id)?.name ?? 'A piece' }))
    return NextResponse.json({ unavailable })
  } catch {
    return NextResponse.json({ error: 'Could not check availability' }, { status: 500 })
  }
}
