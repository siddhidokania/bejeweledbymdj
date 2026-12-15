'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { formatINR } from '@/lib/format'

type Hit = { _id: string; name: string; slug: string; price: number; image?: string }

const POPULAR = ['Rings', 'Earrings', 'Anklets', 'Necklaces', 'Bracelets', 'Evil eye']

export default function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()

  useEffect(() => {
    input.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) return
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        setHits(await res.json())
      } catch {}
      setLoading(false)
    }, 200)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [q])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!q.trim()) return
    onClose()
    router.push(`/search?q=${encodeURIComponent(q.trim())}`)
  }

  const term = q.trim()

  return (
    <div className="fixed inset-0 z-[90] bg-white/98 backdrop-blur-sm overflow-y-auto" role="dialog" aria-modal="true" aria-label="Search">
      <div className="max-w-3xl mx-auto px-5 pt-6 pb-16">
        <div className="flex justify-end">
          <button onClick={onClose} aria-label="Close search" className="p-2 text-stone-500 hover:text-stone-900">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form onSubmit={submit} className="border-b border-stone-900 flex items-center gap-3 mt-6">
          <svg className="w-6 h-6 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" /></svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search rings, anklets, evil eye…"
            className="flex-1 py-4 text-2xl md:text-3xl font-serif bg-transparent focus:outline-none placeholder:text-stone-300"
            aria-label="Search"
          />
        </form>

        {term.length < 2 ? (
          <div className="mt-10">
            <p className="text-xs tracking-[0.2em] text-stone-400 mb-4">POPULAR SEARCHES</p>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((p) => (
                <button key={p} onClick={() => setQ(p)} className="border border-stone-200 px-4 py-2 text-sm hover:border-stone-900">{p}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-8">
            {loading && hits.length === 0 && <p className="text-sm text-stone-400">Searching…</p>}
            {!loading && hits.length === 0 && <p className="text-sm text-stone-500">No pieces match “{term}”. Try another word.</p>}
            <ul className="divide-y divide-stone-100">
              {hits.slice(0, 6).map((h) => (
                <li key={h._id}>
                  <Link href={`/product/${h.slug}`} onClick={onClose} className="flex items-center gap-4 py-3 group">
                    <span className="relative w-16 h-20 bg-stone-100 shrink-0 overflow-hidden">
                      {h.image && <Image src={h.image} alt="" fill sizes="64px" className="object-cover" />}
                    </span>
                    <span className="flex-1 group-hover:underline underline-offset-4">{h.name}</span>
                    <span className="text-sm text-stone-500">{formatINR(h.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {hits.length > 0 && (
              <button onClick={submit} className="mt-6 text-sm underline underline-offset-4">See all results for “{term}”</button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
