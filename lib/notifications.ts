import 'server-only'
import { writeClient } from '@/sanity/lib/writeClient'
import { sendBackInStockEmail, sendStatusEmail } from '@/lib/email'
import type { StoredOrder } from '@/lib/orders'
import type { SiteSettings } from '@/types'

/** Sends "shipped" / "delivered" emails for orders whose status changed. */
export async function processOrderStatusEmails(settings: SiteSettings, orderId?: string) {
  const orders: StoredOrder[] = await writeClient.fetch(
    `*[_type == "order" && !(_id in path("drafts.**")) && ($id == "" || _id == $id) && (
      (status in ["shipped", "delivered"] && shippedEmailSent != true) ||
      (status == "delivered" && deliveredEmailSent != true)
    )][0...25]`,
    { id: orderId ?? '' },
  )
  let sent = 0
  for (const o of orders) {
    if (o.status === 'shipped' || (o.status === 'delivered' && !o.shippedEmailSent && !o.deliveredEmailSent)) {
      const status = o.status === 'shipped' ? 'shipped' : 'delivered'
      await writeClient.patch(o._id).set({ shippedEmailSent: true, ...(status === 'delivered' ? { deliveredEmailSent: true } : {}) }).commit()
      await sendStatusEmail(o, status, settings)
      sent++
    } else if (o.status === 'delivered' && !o.deliveredEmailSent) {
      await writeClient.patch(o._id).set({ deliveredEmailSent: true }).commit()
      await sendStatusEmail(o, 'delivered', settings)
      sent++
    } else {
      await writeClient.patch(o._id).set({ shippedEmailSent: true }).commit()
    }
  }
  return sent
}

/** Emails customers who asked to be told when a sold-out piece is back. */
export async function processStockAlerts(settings: SiteSettings, productId?: string) {
  const alerts: { _id: string; email: string; sizeKey?: string; product?: { name: string; slug: string; stock?: number; sizes?: { _key: string; size: string; stock?: number }[] } }[] =
    await writeClient.fetch(
      `*[_type == "stockAlert" && notified != true && ($pid == "" || product._ref == $pid)][0...100]{
        _id, email, sizeKey, "product": product->{name, "slug": slug.current, stock, sizes}
      }`,
      { pid: productId ?? '' },
    )
  let sent = 0
  for (const a of alerts) {
    if (!a.product) continue
    const size = a.sizeKey ? a.product.sizes?.find((s) => s._key === a.sizeKey) : undefined
    const inStock = a.sizeKey ? (size?.stock ?? 0) > 0 : a.product.sizes?.length ? a.product.sizes.some((s) => (s.stock ?? 0) > 0) : (a.product.stock ?? 0) > 0
    if (!inStock) continue
    await writeClient.patch(a._id).set({ notified: true }).commit()
    await sendBackInStockEmail(a.email, { name: a.product.name, slug: a.product.slug, size: size?.size }, settings)
    sent++
  }
  return sent
}
