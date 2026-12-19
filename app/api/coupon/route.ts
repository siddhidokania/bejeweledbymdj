import { NextResponse } from 'next/server'
import { checkCoupon, CouponError } from '@/lib/coupons'
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { code?: string; subtotal?: number; email?: string }
  const subtotal = Number(b.subtotal)
  if (!b.code || !Number.isFinite(subtotal) || subtotal <= 0) return NextResponse.json({ error: 'Enter a coupon code.' }, { status: 400 })
  if (!(await rateLimit('coupon', clientIp(req), 40, 60 * 60_000))) return tooMany()
  try {
    const { coupon, discount, description } = await checkCoupon(b.code, subtotal, b.email)
    return NextResponse.json({ code: coupon.code, discount, description })
  } catch (err) {
    if (err instanceof CouponError) return NextResponse.json({ error: err.message }, { status: 400 })
    console.error('[coupon]', err)
    return NextResponse.json({ error: 'Could not check this coupon right now.' }, { status: 500 })
  }
}
