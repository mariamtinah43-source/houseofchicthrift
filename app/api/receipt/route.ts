import { NextResponse } from 'next/server'
import { BUCKETS, RPC } from '@/lib/db-contract'
import { notifyOwnerReceipt } from '@/lib/email'
import { findOrderByReferenceAndPhone } from '@/lib/orders'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { getServiceClient, isServiceRoleConfigured } from '@/lib/supabase/service'
import { MAX_RECEIPT_BYTES, RECEIPT_TYPES, fieldErrors, receiptSchema } from '@/lib/validation'

const NOT_FOUND = 'We couldn’t find an order with that reference and phone number.'

function sniffType(bytes: Uint8Array): keyof typeof RECEIPT_TYPES | null {
  const hex = Array.from(bytes.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
  if (hex.startsWith('ffd8ff')) return 'image/jpeg'
  if (hex.startsWith('89504e47')) return 'image/png'
  if (hex.startsWith('25504446')) return 'application/pdf'
  if (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') return 'image/webp'
  return null
}

export async function POST(request: Request) {
  if (!rateLimit(`receipt:${clientIp(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429 })
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_RECEIPT_BYTES + 100_000) {
    return NextResponse.json({ fields: { file: 'The file must be 4MB or smaller' } }, { status: 413 })
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: 'Receipt upload is not available yet. Please contact us.' }, { status: 503 })
  }

  const form = await request.formData().catch(() => null)
  if (!form) return NextResponse.json({ error: 'Invalid submission' }, { status: 400 })

  const parsed = receiptSchema.safeParse({
    reference: form.get('reference'),
    phone: form.get('phone'),
    senderName: form.get('senderName'),
    transferAt: form.get('transferAt'),
    amount: form.get('amount'),
    company: form.get('company') ?? undefined,
  })
  if (!parsed.success) return NextResponse.json({ fields: fieldErrors(parsed.error) }, { status: 400 })
  if (parsed.data.company) return NextResponse.json({ error: NOT_FOUND }, { status: 404 })

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ fields: { file: 'Attach your receipt' } }, { status: 400 })
  if (file.size > MAX_RECEIPT_BYTES) return NextResponse.json({ fields: { file: 'The file must be 4MB or smaller' } }, { status: 413 })
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniffType(bytes)
  const declared = file.type === 'image/jpg' ? 'image/jpeg' : file.type
  if (!type || (declared && declared !== type)) {
    return NextResponse.json({ fields: { file: 'Use a JPG, PNG, WEBP or PDF file' } }, { status: 400 })
  }

  try {
    const order = await findOrderByReferenceAndPhone(parsed.data.reference, parsed.data.phone)
    if (!order) return NextResponse.json({ error: NOT_FOUND }, { status: 404 })
    if (order.status !== 'pending_payment' && order.status !== 'awaiting_verification') {
      return NextResponse.json({ error: 'This order is no longer accepting receipts.' }, { status: 409 })
    }

    const supabase = getServiceClient()
    const path = `${order.id}/${crypto.randomUUID()}.${RECEIPT_TYPES[type]}`
    const body = Buffer.from(bytes)
    let { error: uploadError } = await supabase.storage.from(BUCKETS.receipts).upload(path, body, { contentType: type, upsert: false })
    if (uploadError && /not found/i.test(uploadError.message)) {
      const { error: bucketError } = await supabase.storage.createBucket(BUCKETS.receipts, {
        public: false,
        fileSizeLimit: MAX_RECEIPT_BYTES,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      })
      if (!bucketError) {
        const retry = await supabase.storage.from(BUCKETS.receipts).upload(path, body, { contentType: type, upsert: false })
        uploadError = retry.error
      }
    }
    if (uploadError) {
      console.error('[receipt] upload failed', uploadError)
      return NextResponse.json({ error: `Upload failed (${uploadError.message}). Please try again.` }, { status: 500 })
    }

    const { error: rpcError } = await supabase.rpc(
      'submit_receipt',
      RPC.submitReceipt({
        orderId: order.id,
        filePath: path,
        senderName: parsed.data.senderName,
        transferAt: new Date(parsed.data.transferAt).toISOString(),
        amount: parsed.data.amount,
      }),
    )
    if (rpcError) {
      await supabase.storage.from(BUCKETS.receipts).remove([path])
      console.error('[receipt] submit_receipt failed')
      return NextResponse.json({ error: 'We couldn’t save your receipt. Please try again.' }, { status: 400 })
    }

    await notifyOwnerReceipt(order)
    return NextResponse.json({ ok: true })
  } catch {
    console.error('[receipt] failed')
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
