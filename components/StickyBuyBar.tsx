'use client'

import { useEffect, useState } from 'react'
import { formatINR } from '@/lib/format'

/** Phone-only bar that stays at the bottom once the main Add to Bag button scrolls away. */
export default function StickyBuyBar({ name, price, soldOut }: { name: string; price: number; soldOut: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const target = document.getElementById('buy')
    if (!target) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(target)
    return () => io.disconnect()
  }, [])
  return (
    <div className={`md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 px-4 py-3 flex items-center gap-3 transition-transform duration-300 ${show ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="flex-1 min-w-0">
        <p className="text-sm truncate">{name}</p>
        <p className="text-sm text-stone-500">{formatINR(price)}</p>
      </div>
      <button
        onClick={() => document.getElementById('buy')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        className="bg-stone-900 text-white px-6 py-3 text-[11px] tracking-[0.25em]"
      >
        {soldOut ? 'NOTIFY ME' : 'ADD TO BAG'}
      </button>
    </div>
  )
}
