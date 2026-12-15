import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getOrder } from '@/lib/orders'
import { formatINR } from '@/lib/format'
import { ORDER_STEPS } from '@/lib/orderStatus'
import ClearCartOnMount from '@/components/ClearCartOnMount'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your order', robots: { index: false } }

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params
  const { new: isNew } = await searchParams
  if (!/^order\.[0-9a-f-]{36}$/.test(id)) notFound()
  const order = await getOrder(id)
  if (!order) notFound()

  const paid = order.paymentStatus === 'paid'
  const pending = order.status === 'awaiting_payment'
  const cancelled = order.status === 'cancelled'
  const stepIndex = ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number])
  const progress = order.status === 'needs_attention' ? 0 : stepIndex

  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      {isNew && !pending && <ClearCartOnMount />}
      <div className="text-center mb-10">
        <p className="text-3xl mb-4 text-stone-400">✦</p>
        <h1 className="text-4xl md:text-5xl font-serif mb-3">
          {cancelled ? 'Order cancelled' : pending ? 'Waiting for payment' : isNew ? 'Thank you for your order!' : `Order ${order.orderNumber}`}
        </h1>
        <p className="text-stone-500">
          {cancelled
            ? 'This order was cancelled. If you were charged, the amount will be refunded.'
            : pending
              ? 'We have not received the payment for this order yet.'
              : isNew
                ? `We've emailed a confirmation to ${order.customer.email}.`
                : `Placed on ${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`}
        </p>
      </div>

      {!cancelled && !pending && (
        <ol className="flex items-start justify-between mb-12 relative">
          <span className="absolute top-3 left-[16%] right-[16%] h-px bg-stone-200" aria-hidden />
          <span className="absolute top-3 left-[16%] h-px bg-stone-900 transition-all" style={{ width: `${Math.max(progress, 0) * 34}%` }} aria-hidden />
          {['Confirmed', 'Shipped', 'Delivered'].map((label, i) => (
            <li key={label} className="relative flex flex-col items-center w-1/3 text-xs tracking-[0.15em] uppercase">
              <span className={`w-6 h-6 rounded-full border flex items-center justify-center mb-2 bg-white ${i <= progress ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 text-stone-300'}`}>
                {i <= progress ? '✓' : ''}
              </span>
              <span className={i <= progress ? 'text-stone-900' : 'text-stone-400'}>{label}</span>
            </li>
          ))}
        </ol>
      )}

      {(order.courier || order.trackingNumber) && (
        <div className="border border-stone-200 p-5 mb-6 text-sm">
          <p className="text-xs tracking-[0.2em] text-stone-400 mb-2">SHIPMENT</p>
          {order.courier && <p>Courier: {order.courier}</p>}
          {order.trackingNumber && <p>Tracking number: {order.trackingNumber}</p>}
          {order.trackingUrl && (
            <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 underline underline-offset-4">
              Track with courier →
            </a>
          )}
        </div>
      )}

      <div className="bg-stone-50 p-6 text-sm">
        <div className="flex justify-between mb-4">
          <span className="text-stone-500">Order number</span>
          <span className="font-medium">{order.orderNumber}</span>
        </div>
        <ul className="space-y-2 border-t border-stone-200 pt-4 mb-4">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-4">
              <span>
                {i.slug ? <Link href={`/product/${i.slug}`} className="hover:underline">{i.name}</Link> : i.name}
                {i.size ? <span className="text-stone-500"> · Size {i.size}</span> : null} × {i.quantity}
              </span>
              <span>{formatINR(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-stone-200 pt-4">
          <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd>{formatINR(order.subtotal)}</dd></div>
          {order.discount ? <div className="flex justify-between text-emerald-800"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>−{formatINR(order.discount)}</dd></div> : null}
          <div className="flex justify-between"><dt className="text-stone-500">Shipping</dt><dd>{order.shippingFee ? formatINR(order.shippingFee) : 'Free'}</dd></div>
          {order.codFee > 0 && <div className="flex justify-between"><dt className="text-stone-500">COD fee</dt><dd>{formatINR(order.codFee)}</dd></div>}
          {order.giftWrapFee ? <div className="flex justify-between"><dt className="text-stone-500">Gift wrap</dt><dd>{formatINR(order.giftWrapFee)}</dd></div> : null}
          <div className="flex justify-between text-base pt-2"><dt>Total</dt><dd>{formatINR(order.total)}</dd></div>
        </dl>
        <p className="mt-4 text-stone-600">Payment: {paid ? 'Paid online' : order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Pending'}</p>
        {order.giftWrap && <p className="mt-2 text-stone-600">🎁 Gift wrapped{order.giftMessage ? ` · “${order.giftMessage}”` : ''}</p>}
        <p className="mt-2 text-stone-600">
          Shipping to {order.customer.name}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
        </p>
      </div>

      <div className="text-center mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/shop" className="bg-stone-900 text-white px-8 py-3.5 text-xs tracking-[0.2em]">CONTINUE SHOPPING</Link>
        <Link href="/contact" className="border border-stone-900 px-8 py-3.5 text-xs tracking-[0.2em]">NEED HELP?</Link>
      </div>
    </div>
  )
}
