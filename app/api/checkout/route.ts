import { NextResponse } from 'next/server'
import { assertWriteToken, writeClient } from '@/sanity/lib/writeClient'
import {
  CheckoutError,
  createOrderWithStock,
  ensureEmailsSent,
  expireStaleOrders,
  getFreshSettings,
  getOrder,
  parseCheckoutInput,
  releaseStock,
} from '@/lib/orders'
import { createRazorpayOrder, razorpayConfigured } from '@/lib/razorpay'

export async function POST(req: Request) {
  try {
    assertWriteToken()
    const input = parseCheckoutInput(await req.json().catch(() => null))
    if (input.paymentMethod === 'razorpay' && !razorpayConfigured()) {
      throw new CheckoutError('Online payment is not set up yet. Please choose Cash on Delivery.')
    }

    // Free up stock from abandoned online payments before checking availability.
    await expireStaleOrders().catch((e) => console.error('[checkout] expire failed', e))

    const settings = await getFreshSettings()
    const order = await createOrderWithStock(input, settings)

    if (input.paymentMethod === 'cod') {
      await ensureEmailsSent(order._id, settings).catch((e) => console.error('[checkout] email failed', e))
      return NextResponse.json({ orderId: order._id })
    }

    try {
      const rz = await createRazorpayOrder({
        amountRupees: order.total,
        receipt: order.orderNumber,
        notes: { orderId: order._id, orderNumber: order.orderNumber },
      })
      await writeClient.patch(order._id).set({ razorpayOrderId: rz.id }).commit()
      return NextResponse.json({
        orderId: order._id,
        orderNumber: order.orderNumber,
        razorpay: {
          keyId: process.env.RAZORPAY_KEY_ID,
          orderId: rz.id,
          amount: rz.amount,
          currency: rz.currency,
        },
      })
    } catch (err) {
      console.error('[checkout] razorpay order failed', err)
      const stored = await getOrder(order._id)
      if (stored) await releaseStock(stored, { status: 'cancelled', paymentStatus: 'failed' })
      throw new CheckoutError('Could not start the online payment. Please try again or choose Cash on Delivery.', 502)
    }
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: err.status })
    console.error('[checkout] unexpected error', err)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
