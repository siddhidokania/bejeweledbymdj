import 'server-only'
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import type { Transaction } from '@sanity/client'
import { writeClient } from '@/sanity/lib/writeClient'
import { computeCharges, codAllowed } from '@/lib/pricing'
import { checkCoupon, CouponError, type StoredCoupon } from '@/lib/coupons'
import { sendOrderEmails, sendOwnerAlert, type OrderForEmail } from '@/lib/email'
import { MAX_PER_ITEM } from '@/lib/format'
import type { SiteSettings } from '@/types'

/** How long an unpaid online order holds its stock before it is released. */
export const PAYMENT_WINDOW_MINUTES = 30

export class CheckoutError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

export type CheckoutInput = {
  items: { productId: string; sizeKey?: string; quantity: number }[]
  customer: { name: string; email: string; phone: string }
  shippingAddress: { line1: string; line2?: string; city: string; state: string; pincode: string }
  paymentMethod: 'razorpay' | 'cod'
  couponCode?: string
  giftWrap: boolean
  giftMessage?: string
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function parseCheckoutInput(body: unknown): CheckoutInput {
  type Raw = Record<string, unknown> | undefined
  const b = (body ?? {}) as { customer?: Raw; shippingAddress?: Raw; items?: unknown; paymentMethod?: unknown } & Record<string, unknown>
  const customer = {
    name: str(b.customer?.name, 100),
    email: str(b.customer?.email, 200).toLowerCase(),
    phone: str(b.customer?.phone, 20).replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, ''),
  }
  const shippingAddress = {
    line1: str(b.shippingAddress?.line1),
    line2: str(b.shippingAddress?.line2) || undefined,
    city: str(b.shippingAddress?.city, 80),
    state: str(b.shippingAddress?.state, 80),
    pincode: str(b.shippingAddress?.pincode, 10),
  }
  const paymentMethod = b.paymentMethod === 'cod' ? 'cod' : 'razorpay'

  if (customer.name.length < 2) throw new CheckoutError('Please enter your full name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) throw new CheckoutError('Please enter a valid email address.')
  if (!/^[6-9]\d{9}$/.test(customer.phone)) throw new CheckoutError('Please enter a valid 10-digit mobile number.')
  if (shippingAddress.line1.length < 5) throw new CheckoutError('Please enter your full address.')
  if (!shippingAddress.city) throw new CheckoutError('Please enter your city.')
  if (!shippingAddress.state) throw new CheckoutError('Please select your state.')
  if (!/^[1-9]\d{5}$/.test(shippingAddress.pincode)) throw new CheckoutError('Please enter a valid 6-digit PIN code.')

  if (!Array.isArray(b.items) || b.items.length === 0) throw new CheckoutError('Your cart is empty.')
  const merged = new Map<string, { productId: string; sizeKey?: string; quantity: number }>()
  for (const raw of (b.items as Raw[]).slice(0, 50)) {
    const productId = str(raw?.productId, 100)
    const sizeKey = str(raw?.sizeKey, 60) || undefined
    const qty = Math.floor(Number(raw?.quantity))
    if (!productId || productId.startsWith('drafts.') || !Number.isFinite(qty) || qty < 1) continue
    const key = `${productId}:${sizeKey ?? ''}`
    const prev = merged.get(key)
    merged.set(key, { productId, sizeKey, quantity: Math.min((prev?.quantity ?? 0) + qty, MAX_PER_ITEM) })
  }
  if (merged.size === 0) throw new CheckoutError('Your cart is empty.')

  return {
    items: [...merged.values()],
    customer,
    shippingAddress,
    paymentMethod,
    couponCode: str(b.couponCode, 20) || undefined,
    giftWrap: b.giftWrap === true,
    giftMessage: b.giftWrap === true ? str(b.giftMessage, 250) || undefined : undefined,
  }
}

type StockProduct = {
  _id: string
  _rev: string
  name: string
  slug: string
  price: number
  stock: number
  sizes?: { _key: string; size: string; stock: number }[] | null
}

type StockLine = { productId: string; sizeKey?: string; quantity: number }

function newOrderNumber() {
  const d = new Date()
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, '')
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `BJ-${ymd}-${rand}`
}

function isConflict(err: unknown) {
  return typeof err === 'object' && err !== null && (err as { statusCode?: number }).statusCode === 409
}

const stockPath = (sizeKey?: string) => (sizeKey ? `sizes[_key=="${sizeKey}"].stock` : 'stock')

/** Open drafts in the admin panel, with the size keys they contain. */
async function loadDrafts(ids: string[]) {
  const drafts: { _id: string; keys?: string[] }[] = await writeClient.fetch(`*[_id in $ids]{_id, "keys": sizes[]._key}`, {
    ids: ids.map((id) => `drafts.${id}`),
  })
  return new Map(drafts.map((d) => [d._id.replace(/^drafts\./, ''), new Set(d.keys ?? [])]))
}

/**
 * Adds stock patches to a transaction. sign -1 takes stock, +1 gives it back.
 * Open drafts are kept in step so publishing one later doesn't undo a sale.
 */
function addStockPatches(
  tx: Transaction,
  lines: StockLine[],
  sign: 1 | -1,
  drafts: Map<string, Set<string>>,
  revisions?: Map<string, string>,
) {
  const patched = new Set<string>()
  for (const l of lines) {
    const path = stockPath(l.sizeKey)
    const amount = { [path]: l.quantity }
    let p = writeClient.patch(l.productId)
    // Tie only the first patch per product to its revision (the next ones share the transaction).
    const rev = revisions?.get(l.productId)
    if (rev && !patched.has(l.productId)) p = p.ifRevisionId(rev)
    patched.add(l.productId)
    tx.patch(sign < 0 ? p.dec(amount) : p.setIfMissing(l.sizeKey ? {} : { stock: 0 }).inc(amount))
    const draftKeys = drafts.get(l.productId)
    if (draftKeys && (!l.sizeKey || draftKeys.has(l.sizeKey))) {
      const dp = writeClient.patch(`drafts.${l.productId}`)
      tx.patch(sign < 0 ? dp.dec(amount) : dp.inc(amount))
    }
  }
}

/**
 * Creates the order and takes the pieces out of stock in a single transaction.
 * Each product's stock patch is tied to the revision we just read, so if two customers
 * check out at the same moment, one retries against fresh stock and the last piece
 * can never be sold twice.
 */
export async function createOrderWithStock(input: CheckoutInput, settings: SiteSettings) {
  const ids = [...new Set(input.items.map((i) => i.productId))]

  for (let attempt = 0; attempt < 4; attempt++) {
    const products: StockProduct[] = await writeClient.fetch(
      `*[_type == "product" && _id in $ids]{_id, _rev, name, "slug": slug.current, price, "stock": coalesce(stock, 0),
        "sizes": sizes[]{_key, size, "stock": coalesce(stock, 0)}}`,
      { ids },
    )
    const drafts = await loadDrafts(ids)

    const lines = input.items.map((item) => {
      const p = products.find((x) => x._id === item.productId)
      if (!p) throw new CheckoutError('A product in your cart is no longer available. Please remove it and try again.', 409)
      const hasSizes = Boolean(p.sizes?.length)
      let available = p.stock
      let sizeLabel: string | undefined
      if (hasSizes) {
        const s = p.sizes!.find((x) => x._key === item.sizeKey)
        if (!s) throw new CheckoutError(`Please choose a size for "${p.name}" again.`, 409)
        available = s.stock
        sizeLabel = s.size
      } else if (item.sizeKey) {
        throw new CheckoutError(`"${p.name}" has changed. Please remove it from your cart and add it again.`, 409)
      }
      const label = sizeLabel ? `"${p.name}" (size ${sizeLabel})` : `"${p.name}"`
      if (available < item.quantity) {
        throw new CheckoutError(
          available <= 0
            ? `Sorry, ${label} just sold out. Please remove it from your cart.`
            : `Sorry, only ${available} of ${label} left. Please lower the quantity.`,
          409,
        )
      }
      return { product: p, sizeKey: hasSizes ? item.sizeKey : undefined, size: sizeLabel, quantity: item.quantity }
    })

    const subtotal = lines.reduce((n, l) => n + l.product.price * l.quantity, 0)
    if (input.paymentMethod === 'cod' && !codAllowed(subtotal, settings)) {
      throw new CheckoutError('Cash on Delivery is not available for this order. Please pay online.')
    }

    let coupon: StoredCoupon | undefined
    let discount = 0
    if (input.couponCode) {
      try {
        const res = await checkCoupon(input.couponCode, subtotal, input.customer.email)
        coupon = res.coupon
        discount = res.discount
      } catch (err) {
        if (err instanceof CouponError) throw new CheckoutError(err.message)
        throw err
      }
    }

    const charges = computeCharges(subtotal, settings, input.paymentMethod, { discount, giftWrap: input.giftWrap })

    // A dot in the id keeps the document private: Sanity never serves it without a token.
    const orderId = `order.${crypto.randomUUID()}`
    const order = {
      _id: orderId,
      _type: 'order' as const,
      orderNumber: newOrderNumber(),
      status: input.paymentMethod === 'cod' ? 'confirmed' : 'awaiting_payment',
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === 'cod' ? 'cod' : 'pending',
      customer: input.customer,
      shippingAddress: input.shippingAddress,
      items: lines.map((l) => ({
        _key: crypto.randomBytes(6).toString('hex'),
        _type: 'orderItem',
        product: { _type: 'reference', _ref: l.product._id, _weak: true },
        name: l.product.name,
        size: l.size,
        sizeKey: l.sizeKey,
        slug: l.product.slug,
        price: l.product.price,
        quantity: l.quantity,
      })),
      subtotal,
      discount: charges.discount,
      couponCode: coupon?.code,
      couponId: coupon?._id,
      shippingFee: charges.shippingFee,
      codFee: charges.codFee,
      giftWrap: input.giftWrap,
      giftWrapFee: charges.giftWrapFee,
      giftMessage: input.giftMessage,
      total: charges.total,
      stockReserved: true,
      emailSent: false,
      createdAt: new Date().toISOString(),
    }

    const tx = writeClient.transaction().create(order)
    addStockPatches(
      tx,
      lines.map((l) => ({ productId: l.product._id, sizeKey: l.sizeKey, quantity: l.quantity })),
      -1,
      drafts,
      new Map(products.map((p) => [p._id, p._rev])),
    )
    if (coupon) {
      let cp = writeClient.patch(coupon._id).setIfMissing({ timesUsed: 0 }).inc({ timesUsed: 1 })
      if (coupon.usageLimit) cp = cp.ifRevisionId(coupon._rev)
      tx.patch(cp)
    }

    try {
      await tx.commit({ visibility: 'sync' })
      refreshStorefront(lines.map((l) => l.product.slug))
      return order
    } catch (err) {
      if (isConflict(err) && attempt < 3) continue
      throw err
    }
  }
  throw new CheckoutError('The store is very busy right now. Please try again.', 503)
}

export function refreshStorefront(slugs: string[]) {
  try {
    revalidatePath('/')
    revalidatePath('/shop')
    for (const s of slugs) revalidatePath(`/product/${s}`)
  } catch {}
}

export type StoredOrder = Omit<OrderForEmail, 'items'> & {
  _id: string
  _rev: string
  status: string
  paymentStatus: string
  stockReserved?: boolean
  emailSent?: boolean
  shippedEmailSent?: boolean
  deliveredEmailSent?: boolean
  couponId?: string
  razorpayOrderId?: string
  razorpayPaymentId?: string
  courier?: string
  trackingNumber?: string
  trackingUrl?: string
  items: { name: string; price: number; quantity: number; size?: string; sizeKey?: string; product?: { _ref: string }; slug?: string }[]
}

export async function getOrder(id: string): Promise<StoredOrder | null> {
  return writeClient.fetch(`*[_type == "order" && _id == $id][0]`, { id })
}

const orderLines = (order: StoredOrder): StockLine[] =>
  order.items
    .filter((i) => i.product?._ref)
    .map((i) => ({ productId: i.product!._ref, sizeKey: i.sizeKey, quantity: i.quantity }))

/** Puts an order's pieces back into stock (once) and frees its coupon use. */
export async function releaseStock(order: StoredOrder, newFields: Record<string, unknown>) {
  const lines = orderLines(order)
  const drafts = await loadDrafts([...new Set(lines.map((l) => l.productId))])
  const tx = writeClient.transaction()
  // Tied to the order revision, so this can never run twice for the same order.
  tx.patch(writeClient.patch(order._id).ifRevisionId(order._rev).set({ ...newFields, stockReserved: false }))
  if (order.stockReserved) {
    addStockPatches(tx, lines, 1, drafts)
    if (order.couponId) tx.patch(writeClient.patch(order.couponId).dec({ timesUsed: 1 }))
  }
  try {
    await tx.commit()
    refreshStorefront(order.items.map((i) => i.slug ?? '').filter(Boolean))
  } catch (err) {
    if (!isConflict(err)) throw err
  }
}

/** Releases stock held by online orders that were never paid. Safe to call often. */
export async function expireStaleOrders() {
  const cutoff = new Date(Date.now() - PAYMENT_WINDOW_MINUTES * 60_000).toISOString()
  const stale: StoredOrder[] = await writeClient.fetch(
    `*[_type == "order" && status == "awaiting_payment" && createdAt < $cutoff][0...20]`,
    { cutoff },
  )
  for (const o of stale) {
    await releaseStock(o, { status: 'cancelled', paymentStatus: 'failed' })
  }
  return stale.length
}

/** Sends the confirmation emails if they haven't gone out yet. */
export async function ensureEmailsSent(orderId: string, settings: SiteSettings) {
  const order = await getOrder(orderId)
  if (!order || order.emailSent) return
  // Claim the send first so two requests can't email twice.
  try {
    await writeClient.patch(order._id).ifRevisionId(order._rev).set({ emailSent: true }).commit()
  } catch (err) {
    if (isConflict(err)) return
    throw err
  }
  const ok = await sendOrderEmails(order, settings)
  if (!ok) await writeClient.patch(order._id).set({ emailSent: false }).commit()
}

/**
 * Marks an online order as paid. Idempotent: the browser callback and the Razorpay
 * webhook can both call it. If the payment arrived after the order had expired, it
 * tries to take the stock again and flags the order for the owner if it can't.
 */
export async function markOrderPaid(orderId: string, paymentId: string, settings: SiteSettings) {
  const order = await getOrder(orderId)
  if (!order) throw new CheckoutError('Order not found', 404)
  if (order.paymentStatus === 'paid') return order

  if (order.stockReserved) {
    await writeClient
      .patch(order._id)
      .set({ status: 'confirmed', paymentStatus: 'paid', razorpayPaymentId: paymentId })
      .commit({ visibility: 'sync' })
    return order
  }

  // Paid after the hold expired: try to take the stock again.
  try {
    const lines = orderLines(order)
    const ids = [...new Set(lines.map((l) => l.productId))]
    const products: StockProduct[] = await writeClient.fetch(
      `*[_type == "product" && _id in $ids]{_id, _rev, "stock": coalesce(stock, 0), "sizes": sizes[]{_key, "stock": coalesce(stock, 0)}}`,
      { ids },
    )
    for (const l of lines) {
      const p = products.find((x) => x._id === l.productId)
      const available = l.sizeKey ? p?.sizes?.find((s) => s._key === l.sizeKey)?.stock : p?.stock
      if (!p || (available ?? 0) < l.quantity) throw new Error('out of stock')
    }
    const tx = writeClient.transaction()
    addStockPatches(tx, lines, -1, await loadDrafts(ids), new Map(products.map((p) => [p._id, p._rev])))
    tx.patch(
      writeClient.patch(order._id).set({ status: 'confirmed', paymentStatus: 'paid', razorpayPaymentId: paymentId, stockReserved: true }),
    )
    await tx.commit({ visibility: 'sync' })
  } catch {
    await writeClient
      .patch(order._id)
      .set({
        status: 'needs_attention',
        paymentStatus: 'paid',
        razorpayPaymentId: paymentId,
        notes: 'Payment arrived after the 30-minute hold expired and an item is now out of stock. Contact the customer, then refund or fulfil.',
      })
      .commit({ visibility: 'sync' })
    await sendOwnerAlert(
      `Action needed: order ${order.orderNumber} paid but out of stock`,
      `Order ${order.orderNumber} (${order.customer.name}, ${order.customer.phone}) was paid late and an item is out of stock. Open the admin panel, contact the customer, and refund from Razorpay if needed.`,
      settings,
    )
  }
  return order
}

/** Settings read straight from the database (not cached), for pricing at checkout. */
export async function getFreshSettings(): Promise<SiteSettings> {
  return ((await writeClient.fetch(`*[_id == "siteSettings"][0]`)) as SiteSettings | null) ?? {}
}
