'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect } from 'react'
import { useSaved } from '@/lib/saved'
import { formatINR } from '@/lib/format'
import type { SavedProduct } from '@/types'

/** Records a product view (renders nothing). */
export function TrackView({ product }: { product: SavedProduct }) {
  const { addRecent, ready } = useSaved()
  useEffect(() => {
    if (ready) addRecent(product)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, product.productId])
  return null
}

export default function RecentlyViewed({ excludeId, title = 'Recently viewed' }: { excludeId?: string; title?: string }) {
  const { recent, ready } = useSaved()
  const list = recent.filter((r) => r.productId !== excludeId).slice(0, 6)
  if (!ready || list.length === 0) return null
  return (
    <section className="mt-24">
      <h2 className="font-serif text-3xl text-center mb-10">{title}</h2>
      <div className="flex gap-5 overflow-x-auto pb-4 snap-x [scrollbar-width:thin]">
        {list.map((p) => (
          <Link key={p.productId} href={`/product/${p.slug}`} className="w-40 md:w-48 shrink-0 snap-start group">
            <div className="relative aspect-[4/5] bg-stone-100 mb-3 overflow-hidden">
              {p.image && <Image src={p.image} alt={p.name} fill sizes="200px" className="object-cover group-hover:scale-105 transition duration-500" />}
            </div>
            <p className="text-sm truncate">{p.name}</p>
            <p className="text-sm text-stone-500">{formatINR(p.price)}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}
