import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>
  if (b.website) return NextResponse.json({ ok: true }) // honeypot: bots fill hidden fields
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  const productId = s(b.productId, 100)
  const rating = Math.round(Number(b.rating))
  const name = s(b.name, 60)
  const email = s(b.email, 200).toLowerCase()
  const body = s(b.body, 1500)
  if (!productId || productId.startsWith('drafts.') || !(rating >= 1 && rating <= 5) || name.length < 2 || body.length < 10) {
    return NextResponse.json({ error: 'Please fill in your name, a rating and at least a sentence.' }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 })

  if (!(await rateLimit('review', clientIp(req), 10, 24 * 60 * 60_000))) return tooMany()

  const exists: number = await writeClient.fetch(`count(*[_type == "product" && _id == $id])`, { id: productId })
  if (!exists) return NextResponse.json({ error: 'Unknown product.' }, { status: 400 })

  const recent: number = await writeClient.fetch(
    `count(*[_type == "review" && email == $email && createdAt > $since])`,
    { email, since: new Date(Date.now() - 86_400_000).toISOString() },
  )
  if (recent >= 5) return NextResponse.json({ error: 'Thanks! You have sent several reviews today already.' }, { status: 429 })

  const verified: number = await writeClient.fetch(
    `count(*[_type == "order" && customer.email == $email && status in ["confirmed", "shipped", "delivered"] && $id in items[].product._ref])`,
    { email, id: productId },
  )

  await writeClient.create({
    // A dot in the id keeps the review (and the email in it) private.
    _id: `review.${crypto.randomUUID()}`,
    _type: 'review',
    approved: false,
    product: { _type: 'reference', _ref: productId },
    rating,
    reviewerName: name,
    email,
    title: s(b.title, 80) || undefined,
    comment: body,
    verified: verified > 0,
    createdAt: new Date().toISOString(),
  })
  return NextResponse.json({ ok: true })
}
