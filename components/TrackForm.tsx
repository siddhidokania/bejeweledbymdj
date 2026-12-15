'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function TrackForm({ defaultOrder }: { defaultOrder?: string }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const f = new FormData(e.currentTarget)
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber: f.get('orderNumber'), contact: f.get('contact') }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) router.push(`/order/${data.orderId}`)
    else {
      setError(data.error || 'Something went wrong.')
      setBusy(false)
    }
  }

  const input = 'w-full border border-stone-300 px-4 py-3.5 text-sm focus:outline-none focus:border-stone-900'
  return (
    <form onSubmit={submit} className="space-y-3">
      <input name="orderNumber" defaultValue={defaultOrder} required placeholder="Order number, e.g. BJ-261215-A1B2C3" className={`${input} uppercase placeholder:normal-case`} />
      <input name="contact" required placeholder="Email or mobile number" className={input} />
      {error && <p className="text-sm text-rose-700">{error}</p>}
      <button disabled={busy} className="w-full bg-stone-900 text-white py-4 text-xs tracking-[0.25em] hover:bg-stone-700 transition disabled:bg-stone-400">
        {busy ? 'LOOKING…' : 'TRACK ORDER'}
      </button>
    </form>
  )
}
