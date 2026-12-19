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
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'
import { createRazorpayOrder, razorpayConfigured } from '@/lib/razorpay'

export async function POST(req: Request) {
  try {
    assertWriteToken()
    if (!(await rateLimit('checkout', clientIp(req), 10, 60 * 60_000))) {
      return tooMany('Too many orders from this connection. Please wait a while, or contact us on WhatsApp.')
    }
    const input = parseCheckoutInput(await req.json().catch(() => null))
    if (input.paymentMethod === 'cod') {
      // Stops fake Cash on Delivery orders tying up stock: at most 3 unshipped COD orders
      // per phone number or email in a day.
      const open: number = await writeClient.fetch(
        `count(*[_type == "order" && paymentMethod == "cod" && status == "confirmed" && createdAt > $since &&
          (customer.phone == $phone || customer.email == $email)])`,
        { since: new Date(Date.now() - 86_400_000).toISOString(), phone: input.customer.phone, email: input.customer.email },
      )
      if (open >= 3) {
        throw new CheckoutError('You already have several Cash on Delivery orders waiting to ship. Please pay online, or contact us to add to an order.', 429)
      }
    }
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
