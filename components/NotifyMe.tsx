'use client'

import { useState } from 'react'

export default function NotifyMe({ productId, sizeKey, size }: { productId: string; sizeKey?: string; size?: string }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState('busy')
    const res = await fetch('/api/stock-alert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, sizeKey, size, email }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) setState('done')
    else {
      setState('error')
      setMsg(data.error || 'Something went wrong.')
    }
  }

  if (state === 'done') {
    return <p className="border border-stone-200 p-4 text-sm text-stone-700">✓ We&apos;ll email you as soon as it&apos;s back{size ? ` in size ${size}` : ''}.</p>
  }

  return (
    <form onSubmit={submit} className="border border-stone-200 p-4">
      <p className="text-sm text-stone-900 mb-1">Sold out{size ? ` in size ${size}` : ''}</p>
      <p className="text-xs text-stone-500 mb-3">Leave your email and we&apos;ll tell you when it&apos;s back in stock.</p>
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email"
          className="flex-1 border border-stone-300 px-3 py-2.5 text-sm focus:outline-none focus:border-stone-900"
        />
        <button disabled={state === 'busy'} className="bg-stone-900 text-white px-5 text-xs tracking-[0.2em] disabled:bg-stone-400">
          NOTIFY ME
        </button>
      </div>
      {state === 'error' && <p className="text-xs text-rose-700 mt-2">{msg}</p>}
    </form>
  )
}
