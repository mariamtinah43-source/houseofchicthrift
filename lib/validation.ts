import { z } from 'zod'
import { normalizeNigerianPhone } from './format'

export const MAX_BAG_ITEMS = 10
export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024
export const RECEIPT_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
} as const

export const phoneSchema = z
  .string({ error: 'Enter your phone number' })
  .trim()
  .min(7, 'Enter your phone number')
  .max(20, 'Phone number is too long')
  .transform((value, ctx) => {
    const normalized = normalizeNigerianPhone(value)
    if (!normalized) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid Nigerian mobile number, e.g. 0803 123 4567' })
      return z.NEVER
    }
    return normalized
  })

export const referenceSchema = z
  .string({ error: 'Enter your order reference' })
  .trim()
  .toUpperCase()
  .min(4, 'Enter your order reference')
  .max(40, 'That reference looks too long')
  .regex(/^[A-Z0-9-]+$/, 'References only contain letters, numbers and dashes')

const honeypot = z.string().max(0).optional()

const optionalText = (max: number) => z.string().trim().max(max).optional().default('')

export const checkoutSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(100, 'Name is too long'),
    phone: phoneSchema,
    email: z.union([z.literal(''), z.email('Enter a valid email address').max(200)]).optional().default(''),
    deliveryMethod: z.enum(['delivery', 'pickup'], { error: 'Choose delivery or pickup' }),
    address: optionalText(300),
    city: optionalText(80),
    state: optionalText(80),
    items: z
      .array(z.string().trim().min(1).max(64))
      .min(1, 'Your bag is empty')
      .max(MAX_BAG_ITEMS, `A bag can hold at most ${MAX_BAG_ITEMS} pieces`),
    company: honeypot,
  })
  .superRefine((data, ctx) => {
    if (data.deliveryMethod !== 'delivery') return
    if (data.address.length < 5) ctx.addIssue({ code: 'custom', path: ['address'], message: 'Enter your delivery address' })
    if (data.city.length < 2) ctx.addIssue({ code: 'custom', path: ['city'], message: 'Enter your city' })
    if (data.state.length < 2) ctx.addIssue({ code: 'custom', path: ['state'], message: 'Enter your state' })
  })

export type CheckoutInput = z.input<typeof checkoutSchema>

export const lookupSchema = z.object({
  reference: referenceSchema,
  phone: phoneSchema,
  company: honeypot,
})

export const receiptSchema = z.object({
  reference: referenceSchema,
  phone: phoneSchema,
  senderName: z.string().trim().min(2, 'Enter the name on the sending account').max(100),
  transferAt: z
    .string()
    .trim()
    .min(1, 'Enter when you made the transfer')
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date and time'),
  amount: z.coerce.number({ error: 'Enter the amount sent' }).positive('Enter the amount sent').max(100_000_000),
  company: honeypot,
})

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!out[key]) out[key] = issue.message
  }
  return out
}
