'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useSaved } from '@/lib/saved'
import { formatINR } from '@/lib/format'

export default function WishlistPage() {
  const { wishlist, toggleWish, ready } = useSaved()
  if (!ready) return <div className="min-h-[50vh]" />

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-serif mb-3">Your Wishlist</h1>
        <p className="text-sm text-stone-500">{wishlist.length} saved {wishlist.length === 1 ? 'piece' : 'pieces'}</p>
      </div>
      {wishlist.length === 0 ? (
        <div className="text-center py-10 text-stone-500">
          <p className="mb-6">Tap the ♡ on any piece to save it here.</p>
          <Link href="/shop" className="bg-stone-900 text-white px-8 py-3 text-xs tracking-[0.2em]">DISCOVER JEWELLERY</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-12">
          {wishlist.map((p) => (
            <div key={p.productId}>
              <Link href={`/product/${p.slug}`} className="group block">
                <div className="relative aspect-[4/5] bg-stone-100 overflow-hidden mb-4">
                  {p.image && <Image src={p.image} alt={p.name} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover group-hover:scale-105 transition duration-700" />}
                </div>
                <p className="text-[15px]">{p.name}</p>
                <p className="text-sm text-stone-600">{formatINR(p.price)}</p>
              </Link>
              <div className="flex gap-4 mt-3 text-xs tracking-[0.15em]">
                <Link href={`/product/${p.slug}`} className="underline underline-offset-4">VIEW &amp; ADD TO BAG</Link>
                <button onClick={() => toggleWish(p)} className="text-stone-400 hover:text-stone-900">REMOVE</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
