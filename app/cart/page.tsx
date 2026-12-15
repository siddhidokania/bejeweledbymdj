'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCart } from '@/lib/cart'
import { formatINR } from '@/lib/format'
import RecentlyViewed from '@/components/RecentlyViewed'

export default function CartPage() {
  const { items, subtotal, count, setQuantity, remove, ready } = useCart()

  if (!ready) return <div className="min-h-[60vh]" />

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="max-w-xl mx-auto py-28 text-center">
          <p className="font-serif text-6xl text-stone-300 mb-6">✦</p>
          <h1 className="text-4xl md:text-5xl font-serif font-light mb-4">Your bag is empty</h1>
          <p className="text-stone-500 mb-10">Find a piece that feels like you.</p>
          <Link href="/shop" className="bg-stone-900 text-white px-10 py-4 text-[11px] tracking-[0.3em]">DISCOVER JEWELLERY</Link>
        </div>
        <RecentlyViewed />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-14">
      <h1 className="text-4xl md:text-5xl font-serif font-light mb-2 text-center">Your Bag</h1>
      <p className="text-sm text-stone-500 text-center mb-12">{count} {count === 1 ? 'piece' : 'pieces'}</p>
      <div className="grid lg:grid-cols-[1fr_360px] gap-12">
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {items.map((item) => (
            <li key={item.key} className="flex gap-5 py-6">
              <Link href={`/product/${item.slug}`} className="relative w-24 h-32 md:w-28 md:h-36 shrink-0 bg-stone-100">
                {item.image && <Image src={item.image} alt={item.name} fill sizes="112px" className="object-cover" />}
              </Link>
              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/product/${item.slug}`} className="block text-[15px] hover:underline underline-offset-4">{item.name}</Link>
                    {item.size && <p className="text-xs text-stone-500 mt-1">Size {item.size}</p>}
                    <p className="text-sm text-stone-500 mt-1">{formatINR(item.price)}</p>
                  </div>
                  <p className="text-[15px]">{formatINR(item.price * item.quantity)}</p>
                </div>
                <div className="flex items-center gap-5 mt-auto pt-4">
                  <div className="flex items-center border border-stone-300 text-sm">
                    <button className="px-3 py-1.5" onClick={() => setQuantity(item.key, item.quantity - 1)} aria-label="Decrease quantity">−</button>
                    <span className="w-6 text-center">{item.quantity}</span>
                    <button
                      className="px-3 py-1.5 disabled:text-stone-300"
                      disabled={item.quantity >= item.maxQuantity}
                      onClick={() => setQuantity(item.key, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >+</button>
                  </div>
                  <button className="text-xs tracking-[0.15em] text-stone-400 hover:text-stone-900" onClick={() => remove(item.key)}>REMOVE</button>
                </div>
                {item.quantity >= item.maxQuantity && <p className="text-xs text-amber-700 mt-2">That&apos;s all we have in stock.</p>}
              </div>
            </li>
          ))}
        </ul>

        <aside className="bg-stone-50 p-8 h-fit lg:sticky lg:top-28">
          <h2 className="text-[11px] tracking-[0.3em] uppercase text-stone-500 mb-6">Summary</h2>
          <div className="flex justify-between text-sm mb-2"><span className="text-stone-500">Subtotal</span><span>{formatINR(subtotal)}</span></div>
          <p className="text-xs text-stone-500 mb-6">Shipping, coupons and gift wrap at checkout.</p>
          <Link href="/checkout" className="block text-center bg-stone-900 text-white py-4 text-[11px] tracking-[0.3em] hover:bg-stone-700 transition">
            CHECKOUT · {formatINR(subtotal)}
          </Link>
          <Link href="/shop" className="block text-center text-xs text-stone-500 underline underline-offset-4 mt-4">Continue shopping</Link>
          <ul className="mt-8 pt-6 border-t border-stone-200 space-y-2 text-xs text-stone-500">
            <li>🔒 Secure checkout with Razorpay</li>
            <li>✦ Cash on Delivery available</li>
            <li>❀ Gift wrapping at checkout</li>
          </ul>
        </aside>
      </div>
    </div>
  )
}
