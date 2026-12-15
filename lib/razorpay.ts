import 'server-only'
import crypto from 'node:crypto'

const API = 'https://api.razorpay.com/v1'

export function razorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
}

function authHeader() {
  const raw = `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
  return 'Basic ' + Buffer.from(raw).toString('base64')
}

/** Creates a Razorpay order. Amount is in rupees; Razorpay wants paise. */
export async function createRazorpayOrder(opts: { amountRupees: number; receipt: string; notes?: Record<string, string> }) {
  const res = await fetch(`${API}/orders`, {
    method: 'POST',
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: Math.round(opts.amountRupees * 100),
      currency: 'INR',
      receipt: opts.receipt,
      notes: opts.notes,
    }),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`)
  return (await res.json()) as { id: string; amount: number; currency: string }
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb)
}

/** Checks the signature Razorpay Checkout returns to the browser after payment. */
export function verifyPaymentSignature(razorpayOrderId: string, paymentId: string, signature: string) {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpayOrderId}|${paymentId}`)
    .digest('hex')
  return safeEqual(expected, signature)
}

/** Checks the X-Razorpay-Signature header on webhooks. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  return safeEqual(expected, signature)
}
