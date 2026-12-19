import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { getFreshSettings, refreshStorefront } from '@/lib/orders'
import { processOrderStatusEmails, processStockAlerts } from '@/lib/notifications'

/**
 * Sanity webhook: fires when the owner publishes a product or order.
 * - Order marked Shipped/Delivered → email the customer.
 * - Product restocked → email back-in-stock requests, refresh the shop pages.
 * Set it up in sanity.io/manage → API → Webhooks (see README).
 */
export async function POST(req: Request) {
  const secret = process.env.SANITY_WEBHOOK_SECRET
  const given = req.headers.get('x-webhook-secret') ?? ''
  if (!secret || given.length !== secret.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const doc = (await req.json().catch(() => ({}))) as { _id?: string; _type?: string; slug?: { current?: string } | string }
  if (!doc._id || doc._id.startsWith('drafts.')) return NextResponse.json({ ok: true })

  const settings = await getFreshSettings()
  if (doc._type === 'order') {
    const sent = await processOrderStatusEmails(settings, doc._id)
    return NextResponse.json({ ok: true, sent })
  }
  if (doc._type === 'product') {
    const slug = typeof doc.slug === 'string' ? doc.slug : doc.slug?.current
    refreshStorefront(slug ? [slug] : [])
    const sent = await processStockAlerts(settings, doc._id)
    return NextResponse.json({ ok: true, sent })
  }
  if (['review', 'siteSettings', 'coupon', 'banner', 'announcement'].includes(doc._type ?? '')) {
    refreshStorefront([])
  }
  return NextResponse.json({ ok: true })
}
