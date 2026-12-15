import { NextResponse } from 'next/server'
import { getOrder, releaseStock } from '@/lib/orders'

/** Called when the customer closes the Razorpay window without paying: frees the held stock. */
export async function POST(req: Request) {
  const { orderId } = (await req.json().catch(() => ({}))) as { orderId?: string }
  if (!orderId) return NextResponse.json({ ok: false }, { status: 400 })
  const order = await getOrder(orderId)
  if (order && order.status === 'awaiting_payment' && order.paymentStatus === 'pending') {
    await releaseStock(order, { status: 'cancelled', paymentStatus: 'failed' })
  }
  return NextResponse.json({ ok: true })
}
