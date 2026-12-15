'use client'

import { useState } from 'react'

export default function PincodeCheck({ minDays = 3, maxDays = 7 }: { minDays?: number; maxDays?: number }) {
  const [pin, setPin] = useState('')
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function check(e: React.FormEvent) {
    e.preventDefault()
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setResult({ ok: false, text: 'Please enter a valid 6-digit PIN code.' })
      return
    }
    setBusy(true)
    const res = await fetch(`/api/pincode/${pin}`).then((r) => r.json()).catch(() => null)
    setBusy(false)
    const fmt = (d: number) => {
      const date = new Date()
      date.setDate(date.getDate() + d)
      return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
    }
    if (res?.valid === false) {
      setResult({ ok: false, text: 'We couldn’t find this PIN code. Please check it.' })
    } else {
      const place = res?.city ? ` to ${res.city}, ${res.state}` : ''
      setResult({ ok: true, text: `Delivers${place} by ${fmt(minDays)} – ${fmt(maxDays)}` })
    }
  }

  return (
    <div>
      <p className="text-xs tracking-[0.2em] text-stone-500 mb-3">CHECK DELIVERY</p>
      <form onSubmit={check} className="flex border border-stone-300">
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          placeholder="Enter PIN code"
          className="flex-1 px-4 py-3 text-sm focus:outline-none"
          aria-label="PIN code"
        />
        <button disabled={busy} className="px-5 text-xs tracking-[0.2em] text-stone-900 hover:underline underline-offset-4">
          {busy ? '…' : 'CHECK'}
        </button>
      </form>
      {result && <p className={`text-sm mt-2 ${result.ok ? 'text-emerald-800' : 'text-rose-700'}`}>{result.text}</p>}
      <ul className="mt-4 space-y-1.5 text-sm text-stone-600">
        <li>✦ Cash on Delivery available</li>
        <li>✦ Easy returns on damaged or wrong items</li>
        <li>✦ Certified 925 sterling silver</li>
      </ul>
    </div>
  )
}
