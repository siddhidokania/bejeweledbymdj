import { NextResponse } from 'next/server'
import { CheckoutError, ensureEmailsSent, getFreshSettings, getOrder, markOrderPaid } from '@/lib/orders'
import { verifyPaymentSignature } from '@/lib/razorpay'

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, string>
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body
    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new CheckoutError('Missing payment details.')
    }
    const order = await getOrder(orderId)
    if (!order || order.razorpayOrderId !== razorpay_order_id) throw new CheckoutError('Order not found.', 404)
    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      throw new CheckoutError('Payment could not be verified. If money was deducted, please contact us.', 400)
    }
    const settings = await getFreshSettings()
    await markOrderPaid(orderId, razorpay_payment_id, settings)
    await ensureEmailsSent(orderId, settings).catch((e) => console.error('[verify] email failed', e))
    return NextResponse.json({ ok: true, orderId })
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: err.status })
    console.error('[verify] unexpected error', err)
    return NextResponse.json({ error: 'Something went wrong while confirming your payment.' }, { status: 500 })
  }
}
