import type { SiteSettings } from '@/types'

/**
 * Order charges, computed the same way on the checkout page and on the server.
 * Free shipping is judged on the amount after discount.
 */
export function computeCharges(
  subtotal: number,
  settings: SiteSettings,
  paymentMethod: 'razorpay' | 'cod',
  extras: { discount?: number; giftWrap?: boolean } = {},
) {
  const discount = Math.min(Math.max(extras.discount ?? 0, 0), subtotal)
  const afterDiscount = subtotal - discount
  const free = settings.freeShippingAbove != null && afterDiscount >= settings.freeShippingAbove
  const shippingFee = free ? 0 : (settings.shippingFee ?? 0)
  const codFee = paymentMethod === 'cod' ? (settings.codFee ?? 0) : 0
  const giftWrapFee = extras.giftWrap ? (settings.giftWrapFee ?? 0) : 0
  const total = Math.round((afterDiscount + shippingFee + codFee + giftWrapFee) * 100) / 100
  return { discount, shippingFee, codFee, giftWrapFee, total }
}

export function codAllowed(subtotal: number, settings: SiteSettings) {
  if (settings.codEnabled === false) return false
  if (settings.codMaxOrder != null && settings.codMaxOrder > 0 && subtotal > settings.codMaxOrder) return false
  return true
}

export type CouponRule = {
  code: string
  type: 'percent' | 'flat'
  value: number
  maxDiscount?: number
  minOrder?: number
}

export function couponDiscount(c: CouponRule, subtotal: number) {
  let d = c.type === 'percent' ? (subtotal * c.value) / 100 : c.value
  if (c.maxDiscount) d = Math.min(d, c.maxDiscount)
  return Math.round(Math.min(d, subtotal))
}

export function describeCoupon(c: CouponRule) {
  const off = c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`
  const cap = c.type === 'percent' && c.maxDiscount ? ` (up to ₹${c.maxDiscount})` : ''
  return `${off}${cap}`
}
