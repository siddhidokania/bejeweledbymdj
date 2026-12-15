'use client'

import { useState } from 'react'
import Stars from '@/components/Stars'
import type { Review } from '@/types'

export default function Reviews({ productId, reviews }: { productId: string; reviews: Review[] }) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')
  const [showAll, setShowAll] = useState(false)

  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0
  const counts = [5, 4, 3, 2, 1].map((s) => reviews.filter((r) => r.rating === s).length)
  const visible = showAll ? reviews : reviews.slice(0, 4)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!rating) {
      setError('Please choose a star rating.')
      return
    }
    setState('busy')
    setError('')
    const f = new FormData(e.currentTarget)
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId,
        rating,
        name: f.get('name'),
        email: f.get('email'),
        title: f.get('title'),
        body: f.get('body'),
        website: f.get('website'),
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) setState('done')
    else {
      setState('error')
      setError(data.error || 'Could not send your review.')
    }
  }

  const input = 'w-full border border-stone-300 px-4 py-3 text-sm focus:outline-none focus:border-stone-900'

  return (
    <section id="reviews" className="scroll-mt-24">
      <div className="grid md:grid-cols-[280px_1fr] gap-10">
        <div>
          <h2 className="font-serif text-3xl mb-4">Reviews</h2>
          {reviews.length > 0 ? (
            <>
              <div className="flex items-center gap-3 mb-1">
                <span className="text-4xl font-serif">{avg.toFixed(1)}</span>
                <Stars rating={avg} size="md" />
              </div>
              <p className="text-sm text-stone-500 mb-5">Based on {reviews.length} review{reviews.length === 1 ? '' : 's'}</p>
              <div className="space-y-1.5 mb-6">
                {counts.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-stone-500">
                    <span className="w-3">{5 - i}</span>
                    <span className="flex-1 h-1 bg-stone-200">
                      <span className="block h-full bg-stone-900" style={{ width: `${(c / reviews.length) * 100}%` }} />
                    </span>
                    <span className="w-4 text-right">{c}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-stone-500 mb-6">No reviews yet. Be the first to share your thoughts.</p>
          )}
          <button onClick={() => setOpen(!open)} className="w-full border border-stone-900 py-3 text-xs tracking-[0.2em] hover:bg-stone-900 hover:text-white transition">
            WRITE A REVIEW
          </button>
        </div>

        <div>
          {open &&
            (state === 'done' ? (
              <p className="bg-stone-50 p-6 text-sm text-stone-700 mb-8">Thank you! Your review will appear once it&apos;s approved.</p>
            ) : (
              <form onSubmit={submit} className="bg-stone-50 p-6 space-y-3 mb-8">
                <div className="flex gap-1 text-2xl" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setRating(s)}
                      className={s <= rating ? 'text-amber-600' : 'text-stone-300 hover:text-amber-400'}
                      aria-label={`${s} star${s > 1 ? 's' : ''}`}
                      role="radio"
                      aria-checked={rating === s}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input name="name" required maxLength={60} placeholder="Your name" className={input} />
                  <input name="email" type="email" required placeholder="Email (not shown)" className={input} />
                </div>
                <input name="title" maxLength={80} placeholder="Title (optional)" className={input} />
                <textarea name="body" required minLength={10} maxLength={1500} rows={4} placeholder="What did you love about it?" className={input} />
                <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
                {error && <p className="text-sm text-rose-700">{error}</p>}
                <button disabled={state === 'busy'} className="bg-stone-900 text-white px-8 py-3 text-xs tracking-[0.2em] disabled:bg-stone-400">
                  {state === 'busy' ? 'SENDING…' : 'SUBMIT REVIEW'}
                </button>
              </form>
            ))}

          <ul className="divide-y divide-stone-200">
            {visible.map((r) => (
              <li key={r._id} className="py-6 first:pt-0">
                <div className="flex items-center gap-3 mb-2">
                  <Stars rating={r.rating} />
                  {r.title && <span className="text-sm font-medium">{r.title}</span>}
                </div>
                <p className="text-sm text-stone-600 leading-relaxed mb-2 whitespace-pre-line">{r.body}</p>
                <p className="text-xs text-stone-400">
                  {r.name}
                  {r.verified && <span className="text-emerald-800"> · ✓ Verified buyer</span>} ·{' '}
                  {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </li>
            ))}
          </ul>
          {reviews.length > 4 && !showAll && (
            <button onClick={() => setShowAll(true)} className="text-sm underline underline-offset-4 mt-2">Show all {reviews.length} reviews</button>
          )}
        </div>
      </div>
    </section>
  )
}
