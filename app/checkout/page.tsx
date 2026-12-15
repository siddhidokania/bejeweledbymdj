import type { Metadata } from 'next'
import { getSettings } from '@/lib/settings'
import { getSessionEmail, emailHash } from '@/lib/auth'
import { writeClient } from '@/sanity/lib/writeClient'
import CheckoutForm from '@/components/CheckoutForm'
import type { SavedAddress } from '@/components/AccountAddresses'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function CheckoutPage() {
  const settings = await getSettings()
  const email = await getSessionEmail()
  const customer: { name?: string; phone?: string; addresses?: SavedAddress[] } | null = email
    ? await writeClient.fetch(`*[_id == $id][0]{name, phone, addresses}`, { id: `customer.${emailHash(email)}` })
    : null

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-12">
      <h1 className="text-4xl md:text-5xl font-serif mb-10 text-center">Checkout</h1>
      <CheckoutForm
        settings={{
          shippingFee: settings.shippingFee ?? 0,
          freeShippingAbove: settings.freeShippingAbove,
          codEnabled: settings.codEnabled !== false,
          codFee: settings.codFee ?? 0,
          codMaxOrder: settings.codMaxOrder,
          giftWrapFee: settings.giftWrapFee ?? 0,
        }}
        onlineEnabled={Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)}
        account={email ? { email, name: customer?.name, phone: customer?.phone, addresses: customer?.addresses ?? [] } : null}
      />
    </div>
  )
}
