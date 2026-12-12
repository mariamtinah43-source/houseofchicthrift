import 'server-only'
import { SITE_URL } from './env'
import { formatNaira } from './format'

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

async function sendEmail(to: string | null | undefined, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY
  if (!key || !to) return
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? 'House of Chic Thrift <onboarding@resend.dev>',
        to,
        subject,
        html: `<div style="font-family:Georgia,serif;color:#33251F;line-height:1.6">${html}</div>`,
      }),
    })
    if (!res.ok) console.error('[email] Resend responded with', res.status)
  } catch {
    console.error('[email] send failed')
  }
}

export function notifyOwnerReceipt(order: { id: string; reference: string; customer_name: string; phone: string; total: number }) {
  return sendEmail(
    process.env.NOTIFY_EMAIL,
    `Receipt submitted — ${order.reference}`,
    `<p>A payment receipt was submitted.</p>
     <p><strong>Reference:</strong> ${escapeHtml(order.reference)}<br/>
     <strong>Name:</strong> ${escapeHtml(order.customer_name)}<br/>
     <strong>Phone:</strong> ${escapeHtml(order.phone)}<br/>
     <strong>Total:</strong> ${formatNaira(order.total)}</p>
     <p><a href="${SITE_URL}/admin/orders/${encodeURIComponent(order.id)}">Review the order</a></p>`,
  )
}

export function notifyCustomerOrderPlaced(email: string, order: { reference: string; customer_name: string }) {
  return sendEmail(
    email,
    `Your pieces are reserved — ${order.reference}`,
    `<p>Hello ${escapeHtml(order.customer_name)},</p>
     <p>Your pieces are reserved. Please complete your bank transfer using <strong>${escapeHtml(order.reference)}</strong> as the narration, then upload your receipt.</p>
     <p><a href="${SITE_URL}/pay/${encodeURIComponent(order.reference)}">Payment details</a></p>`,
  )
}

export function notifyCustomerDecision(
  email: string | null,
  order: { reference: string; customer_name: string },
  decision: 'confirmed' | 'rejected',
  reason?: string,
) {
  const body =
    decision === 'confirmed'
      ? `<p>We have confirmed your payment for order <strong>${escapeHtml(order.reference)}</strong>. We will be in touch about delivery.</p>`
      : `<p>We could not verify the payment for order <strong>${escapeHtml(order.reference)}</strong>.</p>${reason ? `<p>Reason: ${escapeHtml(reason)}</p>` : ''}<p>Reply to this email or message us on WhatsApp if you think this is a mistake.</p>`
  return sendEmail(
    email,
    decision === 'confirmed' ? `Payment confirmed — ${order.reference}` : `About your order ${order.reference}`,
    `<p>Hello ${escapeHtml(order.customer_name)},</p>${body}<p><a href="${SITE_URL}/order-status">Track your order</a></p>`,
  )
}
