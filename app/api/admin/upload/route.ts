import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/admin-auth'
import { BUCKETS } from '@/lib/db-contract'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { getServiceClient, isServiceRoleConfigured } from '@/lib/supabase/service'

const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function sniffImage(bytes: Uint8Array): keyof typeof IMAGE_TYPES | null {
  const hex = Array.from(bytes.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
  if (hex.startsWith('ffd8ff')) return 'image/jpeg'
  if (hex.startsWith('89504e47')) return 'image/png'
  if (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') return 'image/webp'
  return null
}

export async function POST(request: Request) {
  if (!rateLimit(`admin-upload:${clientIp(request)}`, 30, 60_000)) {
    return NextResponse.json({ error: 'Too many uploads. Please wait a minute.' }, { status: 429 })
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Session expired — sign in again at /admin/login.' }, { status: 401 })
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES + 100_000) {
    return NextResponse.json({ error: 'Image must be 4MB or smaller.' }, { status: 413 })
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: 'Supabase service role is not configured.' }, { status: 503 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'No image selected.' }, { status: 400 })
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: `${file.name}: must be 4MB or smaller` }, { status: 413 })
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniffImage(bytes)
  const declared = file.type === 'image/jpg' ? 'image/jpeg' : file.type
  if (!type || (declared && declared !== type)) {
    return NextResponse.json({ error: `${file.name}: use JPG, PNG or WEBP` }, { status: 400 })
  }

  const supabase = getServiceClient()
  const path = `${crypto.randomUUID()}.${IMAGE_TYPES[type]}`
  const body = Buffer.from(bytes)

  let { error } = await supabase.storage.from(BUCKETS.productImages).upload(path, body, {
    contentType: type,
    upsert: false,
  })

  if (error && /not found/i.test(error.message)) {
    const { error: bucketError } = await supabase.storage.createBucket(BUCKETS.productImages, {
      public: true,
      fileSizeLimit: MAX_IMAGE_BYTES,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    })
    if (!bucketError) {
      const retry = await supabase.storage.from(BUCKETS.productImages).upload(path, body, {
        contentType: type,
        upsert: false,
      })
      error = retry.error
    }
  }

  if (error) {
    console.error('[admin/upload]', error)
    return NextResponse.json({ error: `${file.name}: upload failed (${error.message})` }, { status: 500 })
  }

  const { data } = supabase.storage.from(BUCKETS.productImages).getPublicUrl(path)
  return NextResponse.json({ url: data.publicUrl })
}
