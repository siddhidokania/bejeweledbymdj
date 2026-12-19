import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, string>
  const email = String(b.email ?? '').trim().toLowerCase().slice(0, 200)
  const productId = String(b.productId ?? '').slice(0, 100)
  const sizeKey = b.sizeKey ? String(b.sizeKey).slice(0, 60) : undefined
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 })
  if (!productId || productId.startsWith('drafts.')) return NextResponse.json({ error: 'Unknown product.' }, { status: 400 })

  if (!(await rateLimit('stock-alert', clientIp(req), 20, 60 * 60_000))) return tooMany()

  const exists: number = await writeClient.fetch(`count(*[_type == "product" && _id == $id])`, { id: productId })
  if (!exists) return NextResponse.json({ error: 'Unknown product.' }, { status: 400 })

  // One request per email/product/size (the id makes it idempotent).
  const id = 'stockAlert.' + crypto.createHash('sha256').update(`${email}|${productId}|${sizeKey ?? ''}`).digest('hex').slice(0, 32)
  await writeClient.createOrReplace({
    _id: id,
    _type: 'stockAlert',
    product: { _type: 'reference', _ref: productId, _weak: true },
    sizeKey,
    size: b.size ? String(b.size).slice(0, 20) : undefined,
    email,
    notified: false,
    createdAt: new Date().toISOString(),
  })
  return NextResponse.json({ ok: true })
}
