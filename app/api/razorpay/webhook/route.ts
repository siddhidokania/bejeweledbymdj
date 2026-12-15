import { NextResponse } from 'next/server'
import { writeClient } from '@/sanity/lib/writeClient'
import { ensureEmailsSent, getFreshSettings, markOrderPaid } from '@/lib/orders'
import { verifyWebhookSignature } from '@/lib/razorpay'

/**
 * Razorpay webhook (payment.captured / order.paid). Backup for when the customer
 * pays but closes the browser before the site hears back.
 */
export async function POST(req: Request) {
  const raw = await req.text()
  const signature = req.headers.get('x-razorpay-signature') ?? ''
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 })
  }

  const event = JSON.parse(raw)
  if (event.event !== 'payment.captured' && event.event !== 'order.paid') {
    return NextResponse.json({ ok: true, ignored: event.event })
  }

  const payment = event.payload?.payment?.entity
  const rzOrderId: string | undefined = payment?.order_id ?? event.payload?.order?.entity?.id
  if (!payment?.id || !rzOrderId) return NextResponse.json({ ok: true })

  const orderId: string | null = await writeClient.fetch(
    `*[_type == "order" && razorpayOrderId == $rzOrderId][0]._id`,
    { rzOrderId },
  )
  if (!orderId) return NextResponse.json({ ok: true, note: 'order not found' })

  const settings = await getFreshSettings()
  await markOrderPaid(orderId, payment.id, settings)
  await ensureEmailsSent(orderId, settings).catch((e) => console.error('[webhook] email failed', e))
  return NextResponse.json({ ok: true })
}
