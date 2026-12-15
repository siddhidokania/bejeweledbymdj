import { NextResponse } from 'next/server'
import { expireStaleOrders, getFreshSettings } from '@/lib/orders'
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
  return NextResponse.json({ released, statusEmails, stockEmails })
}
