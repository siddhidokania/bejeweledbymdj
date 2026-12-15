'use client'

import Image from 'next/image'
import Link from 'next/link'
import Script from 'next/script'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { formatINR } from '@/lib/format'
import { codAllowed, computeCharges } from '@/lib/pricing'
import type { AppliedCoupon, SiteSettings } from '@/types'
import type { SavedAddress } from '@/components/AccountAddresses'

const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
  }
}

type Account = { email: string; name?: string; phone?: string; addresses: SavedAddress[] } | null
type Address = { name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string }

const emptyAddress = (account: Account): Address => {
  const a = account?.addresses[0]
  return {
    name: a?.name ?? account?.name ?? '',
    phone: a?.phone ?? account?.phone ?? '',
    line1: a?.line1 ?? '',
    line2: a?.line2 ?? '',
    city: a?.city ?? '',
    state: a?.state ?? '',
    pincode: a?.pincode ?? '',
  }
}

export default function CheckoutForm({ settings, onlineEnabled, account }: { settings: SiteSettings; onlineEnabled: boolean; account: Account }) {
  const { items, subtotal, ready } = useCart()
  const router = useRouter()
  const cod = codAllowed(subtotal, settings)
  const [method, setMethod] = useState<'razorpay' | 'cod'>(onlineEnabled ? 'razorpay' : 'cod')
  const [email, setEmail] = useState(account?.email ?? '')
  const [addr, setAddr] = useState<Address>(() => emptyAddress(account))
  const [selectedKey, setSelectedKey] = useState<string | 'new'>(account?.addresses[0]?._key ?? 'new')
  const [saveAddress, setSaveAddress] = useState(true)
  const [giftWrap, setGiftWrap] = useState(false)
  const [giftMessage, setGiftMessage] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const effectiveMethod = method === 'cod' && !cod ? 'razorpay' : !onlineEnabled ? 'cod' : method
  const charges = computeCharges(subtotal, settings, effectiveMethod, { discount: coupon?.discount, giftWrap })

  if (!ready) return null
  if (items.length === 0) {
    return (
      <p className="text-center text-stone-500">
        Your bag is empty. <Link href="/shop" className="underline">Go to the shop</Link>
      </p>
    )
  }

  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setAddr((a) => ({ ...a, [k]: e.target.value }))

  async function onPincode(pin: string) {
    setAddr((a) => ({ ...a, pincode: pin }))
    if (!/^[1-9]\d{5}$/.test(pin)) return
    const res = await fetch(`/api/pincode/${pin}`).then((r) => r.json()).catch(() => null)
    if (res?.valid && res.city) {
      const state = STATES.find((s) => s.toLowerCase() === String(res.state).toLowerCase())
      setAddr((a) => ({ ...a, city: a.city || res.city, state: state ?? a.state }))
    }
  }

  async function applyCoupon() {
    setCouponMsg('')
    const res = await fetch('/api/coupon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponInput, subtotal, email: email || undefined }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setCoupon(data)
      setCouponInput('')
    } else setCouponMsg(data.error || 'Could not apply coupon.')
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const payload = {
      items: items.map((i) => ({ productId: i.productId, sizeKey: i.sizeKey, quantity: i.quantity })),
      customer: { name: addr.name, email, phone: addr.phone },
      shippingAddress: { line1: addr.line1, line2: addr.line2, city: addr.city, state: addr.state, pincode: addr.pincode },
      paymentMethod: effectiveMethod,
      couponCode: coupon?.code,
      giftWrap,
      giftMessage: giftWrap ? giftMessage : undefined,
    }

    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not place your order.')

      if (account && selectedKey === 'new' && saveAddress) {
        fetch('/api/account/addresses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...addr, saveName: true }) })
      }

      if (effectiveMethod === 'cod') {
        router.push(`/order/${data.orderId}?new=1`)
        return
      }

      if (!window.Razorpay) throw new Error('Payment window failed to load. Please refresh and try again.')
      let finished = false
      const rz = new window.Razorpay({
        key: data.razorpay.keyId,
        order_id: data.razorpay.orderId,
        amount: data.razorpay.amount,
        currency: data.razorpay.currency,
        name: 'BeJeweled',
        description: `Order ${data.orderNumber}`,
        prefill: { name: addr.name, email, contact: addr.phone },
        theme: { color: '#1c1917' },
        handler: async (resp: Record<string, string>) => {
          finished = true
          const v = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: data.orderId, ...resp }),
          })
          const vd = await v.json()
          if (!v.ok) {
            setError(vd.error || 'We could not confirm your payment. If money was deducted, please contact us.')
            setBusy(false)
            return
          }
          router.push(`/order/${data.orderId}?new=1`)
        },
        modal: {
          ondismiss: () => {
            if (finished) return
            fetch('/api/checkout/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: data.orderId }) })
            setError('Payment was cancelled. Your bag is saved, so you can try again.')
            setBusy(false)
          },
        },
      })
      rz.open()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  const input = 'w-full border border-stone-300 px-4 py-3.5 text-sm bg-white focus:outline-none focus:border-stone-900'
  const legend = 'text-xs tracking-[0.25em] uppercase text-stone-400 mb-4'
  const showForm = selectedKey === 'new' || !account?.addresses.length

  return (
    <form onSubmit={onSubmit} className="grid lg:grid-cols-[1fr_420px] gap-10 lg:gap-14">
      {onlineEnabled && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />}
      <div className="space-y-10">
        <fieldset>
          <legend className={legend}>Contact</legend>
          {account ? (
            <p className="text-sm text-stone-600">Logged in as <b className="font-medium text-stone-900">{account.email}</b></p>
          ) : (
            <>
              <input name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (for your order confirmation)" className={input} />
              <p className="text-xs text-stone-500 mt-2">
                Have an account? <Link href="/account/login?next=/checkout" className="underline">Log in</Link> for saved addresses.
              </p>
            </>
          )}
        </fieldset>

        <fieldset>
          <legend className={legend}>Delivery address</legend>
          {account && account.addresses.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              {account.addresses.map((a) => (
                <label key={a._key} className={`border p-4 text-sm cursor-pointer leading-relaxed ${selectedKey === a._key ? 'border-stone-900' : 'border-stone-200'}`}>
                  <input
                    type="radio"
                    name="saved"
                    className="sr-only"
                    checked={selectedKey === a._key}
                    onChange={() => {
                      setSelectedKey(a._key)
                      setAddr({ name: a.name, phone: a.phone ?? '', line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, pincode: a.pincode })
                    }}
                  />
                  <b className="font-medium">{a.name}</b>
                  <br />
                  <span className="text-stone-600">{a.line1}, {a.city} {a.pincode}</span>
                </label>
              ))}
              <label className={`border p-4 text-sm cursor-pointer flex items-center justify-center ${selectedKey === 'new' ? 'border-stone-900' : 'border-stone-200 border-dashed'}`}>
                <input
                  type="radio"
                  name="saved"
                  className="sr-only"
                  checked={selectedKey === 'new'}
                  onChange={() => {
                    setSelectedKey('new')
                    setAddr({ ...emptyAddress(null), name: account.name ?? '', phone: account.phone ?? '' })
                  }}
                />
                + New address
              </label>
            </div>
          )}
          {showForm ? (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input required autoComplete="name" value={addr.name} onChange={set('name')} placeholder="Full name" className={input} />
                <input type="tel" required autoComplete="tel" inputMode="numeric" value={addr.phone} onChange={set('phone')} placeholder="10-digit mobile number" className={input} />
              </div>
              <input required autoComplete="address-line1" value={addr.line1} onChange={set('line1')} placeholder="House no., building, street" className={input} />
              <input autoComplete="address-line2" value={addr.line2} onChange={set('line2')} placeholder="Area, landmark (optional)" className={input} />
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  autoComplete="postal-code"
                  inputMode="numeric"
                  maxLength={6}
                  value={addr.pincode}
                  onChange={(e) => onPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="PIN code"
                  className={input}
                />
                <input required autoComplete="address-level2" value={addr.city} onChange={set('city')} placeholder="City" className={input} />
                <select required autoComplete="address-level1" value={addr.state} onChange={set('state')} className={input}>
                  <option value="" disabled>State</option>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              {account && (
                <label className="flex items-center gap-2 text-sm text-stone-600">
                  <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Save this address for next time
                </label>
              )}
            </div>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className={legend}>Gifting</legend>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} className="mt-1" />
            <span className="text-sm">
              Gift wrap this order{settings.giftWrapFee ? ` (+${formatINR(settings.giftWrapFee)})` : ' (free)'}
              <span className="block text-xs text-stone-500">Packed in our signature gift box, with no prices inside.</span>
            </span>
          </label>
          {giftWrap && (
            <textarea
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value.slice(0, 250))}
              rows={3}
              placeholder="Add a handwritten note (optional)"
              className={`${input} mt-3`}
            />
          )}
        </fieldset>

        <fieldset>
          <legend className={legend}>Payment</legend>
          <div className="space-y-3">
            {onlineEnabled && (
              <label className={`flex items-start gap-3 border p-4 cursor-pointer ${effectiveMethod === 'razorpay' ? 'border-stone-900' : 'border-stone-200'}`}>
                <input type="radio" name="method" checked={effectiveMethod === 'razorpay'} onChange={() => setMethod('razorpay')} className="mt-1" />
                <span>
                  <span className="block text-sm">Pay online</span>
                  <span className="block text-xs text-stone-500">UPI, cards, net banking and wallets, secured by Razorpay</span>
                </span>
              </label>
            )}
            {settings.codEnabled !== false && (
              <label className={`flex items-start gap-3 border p-4 ${cod ? 'cursor-pointer' : 'opacity-50'} ${effectiveMethod === 'cod' ? 'border-stone-900' : 'border-stone-200'}`}>
                <input type="radio" name="method" disabled={!cod} checked={effectiveMethod === 'cod'} onChange={() => setMethod('cod')} className="mt-1" />
                <span>
                  <span className="block text-sm">Cash on Delivery{settings.codFee ? ` (+${formatINR(settings.codFee)})` : ''}</span>
                  <span className="block text-xs text-stone-500">
                    {cod ? 'Pay in cash or UPI when your parcel arrives' : `Available on orders up to ${formatINR(settings.codMaxOrder ?? 0)}`}
                  </span>
                </span>
              </label>
            )}
            {!onlineEnabled && settings.codEnabled === false && <p className="text-sm text-rose-700">Ordering is paused right now. Please contact us.</p>}
          </div>
        </fieldset>
      </div>

      <aside className="bg-stone-50 p-6 md:p-8 h-fit lg:sticky lg:top-28">
        <h2 className={legend}>Order summary</h2>
        <ul className="space-y-4 text-sm mb-6">
          {items.map((i) => (
            <li key={i.key} className="flex gap-3">
              <span className="relative w-14 h-16 bg-stone-200 shrink-0">
                {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                <span className="absolute -top-2 -right-2 bg-stone-900 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">{i.quantity}</span>
              </span>
              <span className="flex-1">
                {i.name}
                {i.size && <span className="block text-xs text-stone-500">Size {i.size}</span>}
              </span>
              <span>{formatINR(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-stone-200 pt-4 mb-4">
          {coupon ? (
            <div className="flex justify-between items-center text-sm bg-white border border-dashed border-emerald-700 px-3 py-2">
              <span>
                <b className="font-medium">{coupon.code}</b> applied · {coupon.description}
              </span>
              <button type="button" onClick={() => setCoupon(null)} className="text-xs text-stone-500 underline">Remove</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    applyCoupon()
                  }
                }}
                placeholder="Coupon code"
                className="flex-1 border border-stone-300 px-3 py-2.5 text-sm bg-white uppercase focus:outline-none focus:border-stone-900"
              />
              <button type="button" onClick={applyCoupon} disabled={!couponInput} className="px-4 text-xs tracking-[0.2em] border border-stone-900 disabled:opacity-40">
                APPLY
              </button>
            </div>
          )}
          {couponMsg && <p className="text-xs text-rose-700 mt-2">{couponMsg}</p>}
        </div>

        <dl className="text-sm space-y-2 border-t border-stone-200 pt-4">
          <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
          {charges.discount > 0 && <div className="flex justify-between text-emerald-800"><dt>Discount</dt><dd>−{formatINR(charges.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-stone-500">Shipping</dt><dd>{charges.shippingFee ? formatINR(charges.shippingFee) : 'Free'}</dd></div>
          {charges.codFee > 0 && <div className="flex justify-between"><dt className="text-stone-500">COD fee</dt><dd>{formatINR(charges.codFee)}</dd></div>}
          {charges.giftWrapFee > 0 && <div className="flex justify-between"><dt className="text-stone-500">Gift wrap</dt><dd>{formatINR(charges.giftWrapFee)}</dd></div>}
          <div className="flex justify-between text-lg pt-3 border-t border-stone-200"><dt>Total</dt><dd>{formatINR(charges.total)}</dd></div>
        </dl>
        {settings.freeShippingAbove && charges.shippingFee > 0 ? (
          <p className="text-xs text-stone-500 mt-2">Add {formatINR(settings.freeShippingAbove - (subtotal - charges.discount))} more for free shipping.</p>
        ) : null}
        {error && <p className="text-sm text-rose-700 mt-4" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="w-full mt-6 bg-stone-900 text-white py-4 text-xs tracking-[0.25em] hover:bg-stone-700 transition disabled:bg-stone-400">
          {busy ? 'PLEASE WAIT…' : effectiveMethod === 'cod' ? 'PLACE ORDER' : `PAY ${formatINR(charges.total)}`}
        </button>
        <p className="text-xs text-stone-400 mt-3 text-center">🔒 Secure checkout</p>
        <p className="text-xs text-stone-400 mt-3">
          By placing your order you agree to our <Link href="/policies/terms" className="underline">terms</Link> and{' '}
          <Link href="/policies/shipping-returns" className="underline">shipping &amp; returns policy</Link>.
        </p>
      </aside>
    </form>
  )
}
