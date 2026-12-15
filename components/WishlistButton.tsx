'use client'

import { useSaved } from '@/lib/saved'
import type { SavedProduct } from '@/types'

export default function WishlistButton({ product, variant = 'icon' }: { product: SavedProduct; variant?: 'icon' | 'full' }) {
  const { isWished, toggleWish, ready } = useSaved()
  const on = ready && isWished(product.productId)
  const heart = (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
    </svg>
  )
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWish(product)
  }
  if (variant === 'full') {
    return (
      <button onClick={onClick} className={`w-full border py-3.5 text-xs tracking-[0.2em] flex items-center justify-center gap-2 transition ${on ? 'border-stone-900 text-stone-900' : 'border-stone-300 text-stone-700 hover:border-stone-900'}`}>
        <span className={on ? 'text-rose-700' : ''}>{heart}</span>
        {on ? 'WISHLISTED' : 'ADD TO WISHLIST'}
      </button>
    )
  }
  return (
    <button
      onClick={onClick}
      aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={on}
      className={`w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm transition hover:scale-110 ${on ? 'text-rose-700' : 'text-stone-700'}`}
    >
      {heart}
    </button>
  )
}
