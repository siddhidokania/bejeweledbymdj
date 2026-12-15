import 'server-only'
import type { SiteSettings } from '@/types'
import { formatINR } from '@/lib/format'

export type OrderForEmail = {
  _id?: string
  orderNumber: string
  paymentMethod: 'razorpay' | 'cod'
  customer: { name: string; email: string; phone: string }
  shippingAddress: { line1: string; line2?: string; city: string; state: string; pincode: string }
  items: { name: string; price: number; quantity: number; size?: string }[]
  subtotal: number
  discount?: number
  couponCode?: string
  shippingFee: number
  codFee: number
  giftWrap?: boolean
  giftWrapFee?: number
  giftMessage?: string
  total: number
  createdAt: string
}

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Shared branded email shell. */
function layout(body: string, settings: SiteSettings, footerNote = true) {
  const contact = [settings.contactEmail, settings.phone].filter(Boolean).map((s) => esc(s!)).join(' · ')
  return `<!doctype html><html><body style="margin:0;background:#f5f2ee;font-family:Georgia,'Times New Roman',serif;color:#1c1917">
  <div style="max-width:560px;margin:0 auto;padding:40px 16px">
    <div style="background:#fff;padding:40px 32px">
      <p style="font-size:26px;letter-spacing:8px;text-align:center;margin:0 0 4px">BEJEWELED</p>
      <p style="text-align:center;font-family:Arial,sans-serif;font-size:10px;letter-spacing:3px;color:#a8a29e;margin:0 0 32px">925 STERLING SILVER</p>
      ${body}
    </div>
    ${footerNote && contact ? `<p style="text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#78716c;margin-top:24px">Questions? Just reply to this email · ${contact}</p>` : ''}
  </div></body></html>`
}

const button = (href: string, label: string) =>
  `<p style="text-align:center;margin:28px 0"><a href="${href}" style="background:#1c1917;color:#fff;text-decoration:none;font-family:Arial,sans-serif;font-size:12px;letter-spacing:3px;padding:14px 28px;display:inline-block">${label}</a></p>`

function orderTable(order: OrderForEmail) {
  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0ebe5">${esc(i.name)}${i.size ? ` <span style="color:#78716c">· Size ${esc(i.size)}</span>` : ''} × ${i.quantity}</td>
        <td style="padding:10px 0;border-bottom:1px solid #f0ebe5;text-align:right">${formatINR(i.price * i.quantity)}</td>
      </tr>`,
    )
    .join('')
  const line = (label: string, value: number | undefined, negative = false) =>
    value ? `<tr><td style="padding:4px 0;color:#78716c">${label}</td><td style="padding:4px 0;text-align:right;color:#78716c">${negative ? '−' : ''}${formatINR(value)}</td></tr>` : ''
  return `<table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">
      ${rows}
      ${line('Subtotal', order.subtotal)}
      ${line(`Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ''}`, order.discount, true)}
      <tr><td style="padding:4px 0;color:#78716c">Shipping</td><td style="padding:4px 0;text-align:right;color:#78716c">${order.shippingFee ? formatINR(order.shippingFee) : 'Free'}</td></tr>
      ${line('Cash on Delivery fee', order.codFee)}
      ${line('Gift wrap', order.giftWrapFee)}
      <tr><td style="padding:12px 0;font-weight:bold;font-size:16px">Total</td><td style="padding:12px 0;text-align:right;font-weight:bold;font-size:16px">${formatINR(order.total)}</td></tr>
    </table>`
}

function addressBlock(order: OrderForEmail) {
  const a = order.shippingAddress
  return `${esc(order.customer.name)}<br>${esc(a.line1)}<br>${a.line2 ? esc(a.line2) + '<br>' : ''}${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}<br>Phone: ${esc(order.customer.phone)}`
}

function orderHtml(order: OrderForEmail, settings: SiteSettings, forOwner: boolean) {
  const payment =
    order.paymentMethod === 'cod'
      ? `Cash on Delivery. Please keep <b>${formatINR(order.total)}</b> ready when your parcel arrives.`
      : 'Paid online. Thank you!'
  const intro = forOwner
    ? `<p style="font-family:Arial,sans-serif;font-size:14px">New order from <b>${esc(order.customer.name)}</b> (${esc(order.customer.email)}, ${esc(order.customer.phone)}).</p>`
    : `<h1 style="font-weight:normal;font-size:28px;text-align:center;margin:0 0 16px">Thank you, ${esc(order.customer.name.split(' ')[0])}</h1>
       <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;text-align:center;color:#57534e">Your order is confirmed. We're getting it ready with care and will email you as soon as it ships.</p>`
  const date = new Date(order.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
  const gift = order.giftWrap
    ? `<p style="font-family:Arial,sans-serif;font-size:14px"><b>🎁 Gift wrapped</b>${order.giftMessage ? `<br>Message: “${esc(order.giftMessage)}”` : ''}</p>`
    : ''
  return layout(
    `${intro}
    <p style="font-family:Arial,sans-serif;font-size:13px;margin:28px 0 8px;color:#78716c">ORDER <b style="color:#1c1917">${esc(order.orderNumber)}</b> · ${date}</p>
    ${orderTable(order)}
    <p style="font-family:Arial,sans-serif;font-size:14px"><b>Payment:</b> ${payment}</p>
    ${gift}
    <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6"><b>Shipping to:</b><br>${addressBlock(order)}</p>
    ${forOwner ? '' : button(`${SITE()}/track?order=${encodeURIComponent(order.orderNumber)}`, 'TRACK YOUR ORDER')}`,
    settings,
    !forOwner,
  )
}

async function send(payload: Record<string, unknown>) {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.warn('[email] RESEND_API_KEY not set; skipping email')
    return false
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  if (!res.ok) {
    console.error('[email] Resend error', res.status, await res.text())
    return false
  }
  return true
}

const FROM = () => process.env.EMAIL_FROM || 'BeJeweled <onboarding@resend.dev>'
const replyTo = (s: SiteSettings) => {
  const r = s.contactEmail || s.ownerEmail
  return r ? { reply_to: r } : {}
}

/** Sends the customer confirmation and the owner copy. Returns true if the customer email was accepted. */
export async function sendOrderEmails(order: OrderForEmail, settings: SiteSettings) {
  const customerOk = await send({
    from: FROM(),
    to: [order.customer.email],
    subject: `Your BeJeweled order ${order.orderNumber} is confirmed`,
    html: orderHtml(order, settings, false),
    ...replyTo(settings),
  })
  const ownerEmail = settings.ownerEmail || process.env.OWNER_EMAIL
  if (ownerEmail) {
    await send({
      from: FROM(),
      to: [ownerEmail],
      subject: `New order ${order.orderNumber} · ${formatINR(order.total)} · ${order.paymentMethod === 'cod' ? 'COD' : 'Paid online'}`,
      html: orderHtml(order, settings, true),
      reply_to: order.customer.email,
    })
  }
  return customerOk
}

export async function sendStatusEmail(
  order: OrderForEmail & { courier?: string; trackingNumber?: string; trackingUrl?: string },
  status: 'shipped' | 'delivered',
  settings: SiteSettings,
) {
  const first = esc(order.customer.name.split(' ')[0])
  const tracking =
    order.courier || order.trackingNumber
      ? `<p style="font-family:Arial,sans-serif;font-size:14px;text-align:center">${order.courier ? `Courier: <b>${esc(order.courier)}</b><br>` : ''}${order.trackingNumber ? `Tracking number: <b>${esc(order.trackingNumber)}</b>` : ''}</p>`
      : ''
  const body =
    status === 'shipped'
      ? `<h1 style="font-weight:normal;font-size:28px;text-align:center;margin:0 0 16px">It's on its way, ${first}</h1>
         <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;text-align:center;color:#57534e">Your order ${esc(order.orderNumber)} has shipped.</p>
         ${tracking}
         ${button(order.trackingUrl || `${SITE()}/track?order=${encodeURIComponent(order.orderNumber)}`, 'TRACK PARCEL')}
         ${order.paymentMethod === 'cod' ? `<p style="font-family:Arial,sans-serif;font-size:14px;text-align:center">Please keep <b>${formatINR(order.total)}</b> ready for the delivery partner.</p>` : ''}`
      : `<h1 style="font-weight:normal;font-size:28px;text-align:center;margin:0 0 16px">Delivered ✦</h1>
         <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;text-align:center;color:#57534e">Your order ${esc(order.orderNumber)} has been delivered. We hope you love it, ${first}!</p>
         <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;text-align:center;color:#57534e">Would you share a quick review? It helps a small brand like ours more than you know.</p>
         ${button(`${SITE()}/product/${encodeURIComponent((order.items[0] as { slug?: string })?.slug ?? '')}#reviews`, 'WRITE A REVIEW')}`
  return send({
    from: FROM(),
    to: [order.customer.email],
    subject: status === 'shipped' ? `Your BeJeweled order ${order.orderNumber} has shipped` : `Your BeJeweled order ${order.orderNumber} was delivered`,
    html: layout(body, settings),
    ...replyTo(settings),
  })
}

export async function sendBackInStockEmail(to: string, product: { name: string; slug: string; size?: string }, settings: SiteSettings) {
  return send({
    from: FROM(),
    to: [to],
    subject: `${product.name} is back in stock`,
    html: layout(
      `<h1 style="font-weight:normal;font-size:28px;text-align:center;margin:0 0 16px">It's back</h1>
       <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;text-align:center;color:#57534e">
         <b>${esc(product.name)}</b>${product.size ? ` in size ${esc(product.size)}` : ''} is available again. Pieces are limited, so grab yours before it's gone.
       </p>
       ${button(`${SITE()}/product/${encodeURIComponent(product.slug)}`, 'SHOP NOW')}`,
      settings,
    ),
    ...replyTo(settings),
  })
}

export async function sendLoginCode(to: string, code: string) {
  return send({
    from: FROM(),
    to: [to],
    subject: `${code} is your BeJeweled login code`,
    html: layout(
      `<p style="font-family:Arial,sans-serif;font-size:14px;text-align:center;color:#57534e">Your login code is</p>
       <p style="font-size:36px;letter-spacing:10px;text-align:center;margin:8px 0 24px">${code}</p>
       <p style="font-family:Arial,sans-serif;font-size:12px;text-align:center;color:#a8a29e">It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>`,
      {},
      false,
    ),
  })
}

export async function sendOwnerAlert(subject: string, text: string, settings: SiteSettings) {
  const ownerEmail = settings.ownerEmail || process.env.OWNER_EMAIL
  if (!ownerEmail) return
  await send({ from: FROM(), to: [ownerEmail], subject, text })
}
