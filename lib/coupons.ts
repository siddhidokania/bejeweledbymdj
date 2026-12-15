import 'server-only'
import { writeClient } from '@/sanity/lib/writeClient'
import { couponDiscount, describeCoupon, type CouponRule } from '@/lib/pricing'

export type StoredCoupon = CouponRule & {
  _id: string
  _rev: string
  active?: boolean
  startsAt?: string
  expiresAt?: string
  usageLimit?: number
  onePerCustomer?: boolean
  timesUsed?: number
}

export class CouponError extends Error {}

export async function findCoupon(code: string): Promise<StoredCoupon | null> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)
  if (!clean) return null
  return writeClient.fetch(`*[_type == "coupon" && code == $code && !(_id in path("drafts.**"))][0]`, { code: clean })
}

/** Throws CouponError with a customer-friendly message if the coupon can't be used. */
export async function checkCoupon(code: string, subtotal: number, email?: string) {
  const c = await findCoupon(code)
  if (!c || c.active === false) throw new CouponError('This coupon code is not valid.')
  const now = Date.now()
  if (c.startsAt && Date.parse(c.startsAt) > now) throw new CouponError('This coupon is not active yet.')
  if (c.expiresAt && Date.parse(c.expiresAt) < now) throw new CouponError('This coupon has expired.')
  if (c.usageLimit && (c.timesUsed ?? 0) >= c.usageLimit) throw new CouponError('This coupon has been fully used.')
  if (c.minOrder && subtotal < c.minOrder) throw new CouponError(`Add ₹${c.minOrder - subtotal} more to use this coupon (minimum ₹${c.minOrder}).`)
  if (c.onePerCustomer && email) {
    const used: number = await writeClient.fetch(
      `count(*[_type == "order" && couponCode == $code && customer.email == $email && status != "cancelled"])`,
      { code: c.code, email: email.toLowerCase() },
    )
    if (used > 0) throw new CouponError('You have already used this coupon.')
  }
  return { coupon: c, discount: couponDiscount(c, subtotal), description: describeCoupon(c) }
}
