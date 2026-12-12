const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
})

export function formatNaira(value: number | null | undefined) {
  return naira.format(Number(value ?? 0))
}

export function formatDate(value: string | null | undefined) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(new Date(value))
}

/** Normalises Nigerian mobile numbers (0803..., 803..., 234803..., +234803...) to +234XXXXXXXXXX. */
export function normalizeNigerianPhone(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  if (!/^\d+$/.test(digits)) return null
  if (digits.startsWith('234')) digits = digits.slice(3)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  if (!/^[789][01]\d{8}$/.test(digits)) return null
  return `+234${digits}`
}

export function maskPhone(phone: string) {
  if (phone.length < 8) return '***'
  return `${phone.slice(0, 7)}****${phone.slice(-2)}`
}

export function whatsappLink(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, '')
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${digits}${query}`
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}
