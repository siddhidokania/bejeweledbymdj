import { NextResponse } from 'next/server'
import { expireStaleOrders, getFreshSettings } from '@/lib/orders'
import { writeClient } from '@/sanity/lib/writeClient'
import { processOrderStatusEmails, processStockAlerts } from '@/lib/notifications'

/**
 * Daily safety net (see vercel.json): frees stock held by unpaid online orders and
 * sends any shipped/delivered/back-in-stock emails the webhook may have missed.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const released = await expireStaleOrders()
  const settings = await getFreshSettings()
  const statusEmails = await processOrderStatusEmails(settings)
  const stockEmails = await processStockAlerts(settings)
  // Tidy up old spam-limit counters and used login codes.
  const old = new Date(Date.now() - 2 * 86_400_000).toISOString()
  const cleaned = await writeClient
    .delete({ query: `*[(_type == "rateLimit" && windowStart < $old) || (_type == "loginCode" && expiresAt < $old)][0...500]`, params: { old } })
    .then(() => true)
    .catch((e) => (console.error('[cron] cleanup failed', e), false))
  return NextResponse.json({ released, statusEmails, stockEmails, cleaned })
}
