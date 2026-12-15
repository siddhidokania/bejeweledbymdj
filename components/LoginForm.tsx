'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function LoginForm({ next }: { next: string }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function post(url: string, body: object) {
    setBusy(true)
    setError('')
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) setError(data.error || 'Something went wrong.')
    return res.ok
  }

  const input = 'w-full border border-stone-300 px-4 py-3.5 text-sm focus:outline-none focus:border-stone-900'
  const btn = 'w-full bg-stone-900 text-white py-4 text-xs tracking-[0.25em] hover:bg-stone-700 transition disabled:bg-stone-400'

  if (step === 'email') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (await post('/api/auth/request-code', { email })) setStep('code')
        }}
        className="space-y-3"
      >
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className={input} />
        {error && <p className="text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className={btn}>{busy ? 'SENDING…' : 'EMAIL ME A CODE'}</button>
      </form>
    )
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        if (await post('/api/auth/verify', { email, code })) {
          router.push(next)
          router.refresh()
        }
      }}
      className="space-y-3"
    >
      <p className="text-sm text-stone-600 text-center">We sent a code to <b className="font-medium">{email}</b>.</p>
      <input
        required
        autoFocus
        autoComplete="one-time-code"
        inputMode="numeric"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        placeholder="6-digit code"
        className={`${input} text-center text-2xl tracking-[0.5em]`}
      />
      {error && <p className="text-sm text-rose-700">{error}</p>}
      <button disabled={busy || code.length !== 6} className={btn}>{busy ? 'CHECKING…' : 'LOG IN'}</button>
      <div className="flex justify-between text-xs text-stone-500">
        <button type="button" onClick={() => setStep('email')} className="underline underline-offset-4">Change email</button>
        <button type="button" onClick={() => post('/api/auth/request-code', { email })} className="underline underline-offset-4">Resend code</button>
      </div>
    </form>
  )
}
