import { NextResponse } from 'next/server'
import { writeClient } from '@/sanity/lib/writeClient'
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'

/** Order lookup by order number + the email or phone used at checkout. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, string>
  const orderNumber = String(b.orderNumber ?? '').trim().toUpperCase().slice(0, 30)
  const contact = String(b.contact ?? '').trim().toLowerCase().slice(0, 200)
  const phone = contact.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '')
  if (!orderNumber || !contact) return NextResponse.json({ error: 'Please enter your order number and email or phone.' }, { status: 400 })

  if (!(await rateLimit('track', clientIp(req), 30, 60 * 60_000))) return tooMany()

  const id: string | null = await writeClient.fetch(
    `*[_type == "order" && orderNumber == $orderNumber && (customer.email == $contact || customer.phone == $phone)][0]._id`,
    { orderNumber, contact, phone },
  )
  if (!id) return NextResponse.json({ error: 'We could not find an order with those details.' }, { status: 404 })
  return NextResponse.json({ orderId: id })
}
