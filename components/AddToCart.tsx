'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { MAX_PER_ITEM } from '@/lib/format'
import type { SizeOption } from '@/types'
import NotifyMe from '@/components/NotifyMe'

type Props = {
  product: { productId: string; slug: string; name: string; price: number; image?: string; stock: number }
  sizes?: SizeOption[] | null
}

export default function AddToCart({ product, sizes }: Props) {
  const { add, items } = useCart()
  const hasSizes = Boolean(sizes?.length)
  const [sizeKey, setSizeKey] = useState<string | undefined>(
    hasSizes && sizes!.filter((s) => s.stock > 0).length === 1 ? sizes!.find((s) => s.stock > 0)!._key : undefined,
  )
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [needSize, setNeedSize] = useState(false)

  const size = sizes?.find((s) => s._key === sizeKey)
  const available = hasSizes ? (size?.stock ?? 0) : product.stock
  const key = hasSizes ? `${product.productId}:${sizeKey}` : product.productId
  const inCart = items.find((i) => i.key === key)?.quantity ?? 0
  const canAdd = Math.min(available, MAX_PER_ITEM) - inCart
  const allSoldOut = hasSizes ? sizes!.every((s) => s.stock <= 0) : product.stock <= 0

  function onAdd() {
    if (hasSizes && !size) {
      setNeedSize(true)
      return
    }
    add(
      {
        key,
        productId: product.productId,
        sizeKey: size?._key,
        size: size?.size,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.image,
        maxQuantity: available,
      },
      qty,
    )
    setAdded(true)
    setQty(1)
  }

  return (
    <div className="space-y-5">
      {hasSizes && (
        <div>
          <div className="flex justify-between items-baseline mb-3">
            <p className={`text-xs tracking-[0.2em] ${needSize ? 'text-rose-700' : 'text-stone-500'}`}>
              {needSize ? 'PLEASE SELECT A SIZE' : `SIZE${size ? `: ${size.size}` : ''}`}
            </p>
            <Link href="/size-guide" className="text-xs text-stone-500 underline underline-offset-4 hover:text-stone-900">Size guide</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes!.map((s) => (
              <button
                key={s._key}
                onClick={() => {
                  setSizeKey(s._key)
                  setNeedSize(false)
                  setQty(1)
                  setAdded(false)
                }}
                className={`min-w-12 h-12 px-3 border text-sm transition relative ${
                  s._key === sizeKey ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 hover:border-stone-900'
                } ${s.stock <= 0 ? 'text-stone-400 line-through decoration-stone-400' : ''}`}
                aria-label={`Size ${s.size}${s.stock <= 0 ? ', sold out' : ''}`}
              >
                {s.size}
              </button>
            ))}
          </div>
          {size && size.stock > 0 && size.stock <= 3 && <p className="text-sm text-amber-700 mt-3">Only {size.stock} left in this size</p>}
        </div>
      )}

      {!hasSizes && product.stock > 0 && product.stock <= 3 && <p className="text-sm text-amber-700">Only {product.stock} left in stock</p>}

      {allSoldOut || (hasSizes && size && size.stock <= 0) ? (
        <NotifyMe productId={product.productId} sizeKey={size?._key} size={size?.size} />
      ) : (
        <div className="flex gap-3">
          <div className="flex items-center border border-stone-300">
            <button className="px-4 h-full text-lg" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
            <span className="w-6 text-center" aria-live="polite">{qty}</span>
            <button className="px-4 h-full text-lg" onClick={() => setQty((q) => Math.min(Math.max(canAdd, 1), q + 1))} aria-label="Increase quantity">+</button>
          </div>
          <button
            disabled={hasSizes && size ? canAdd <= 0 : !hasSizes && canAdd <= 0}
            onClick={onAdd}
            className="flex-1 bg-stone-900 text-white py-4 text-xs tracking-[0.25em] hover:bg-stone-700 transition disabled:bg-stone-300"
          >
            {(hasSizes ? size && canAdd <= 0 : canAdd <= 0) ? 'ALL AVAILABLE PIECES IN BAG' : 'ADD TO BAG'}
          </button>
        </div>
      )}

      {added && (
        <p className="text-sm text-stone-600">
          Added to your bag. <Link href="/cart" className="underline underline-offset-4">View bag →</Link>
        </p>
      )}
    </div>
  )
}
