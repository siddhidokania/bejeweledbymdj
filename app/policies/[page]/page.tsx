import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

// TODO(owner): review these policies with the brand owner before launch.
const POLICIES: Record<string, { title: string; body: string[] }> = {
  'shipping-returns': {
    title: 'Shipping & Returns',
    body: [
      'We ship across India. Orders are usually packed within 1–2 working days and delivered within 3–7 working days, depending on your location.',
      'You will receive an email when your order is confirmed. If you have any questions about your delivery, contact us with your order number.',
      'If your piece arrives damaged or is not what you ordered, contact us within 48 hours of delivery with photos and your order number, and we will arrange a replacement or refund.',
      'For hygiene reasons, earrings cannot be returned unless they arrive damaged. Custom or personalised pieces cannot be returned.',
      'Refunds for prepaid orders are made to the original payment method within 5–7 working days after we receive the returned piece.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'We collect only what we need to fulfil your order: your name, email, phone number and shipping address.',
      'Online payments are processed by Razorpay. We never see or store your card or UPI details.',
      'We use your email to send order confirmations and updates. We do not sell or share your details with anyone except the courier delivering your order.',
      'To ask for a copy of your data or to have it deleted, contact us.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    body: [
      'All jewellery is made from 925 sterling silver. Because each piece is handcrafted, small variations in finish and weight are natural.',
      'Prices are in Indian Rupees and include all taxes. We may change prices at any time, but you pay the price shown when you place your order.',
      'An order is confirmed once payment succeeds or, for Cash on Delivery, once you place it. We may cancel an order if a piece is unavailable, in which case any payment is refunded in full.',
      'Refusing a Cash on Delivery parcel without a valid reason may mean Cash on Delivery is not offered to you in future.',
    ],
  },
}

type Props = { params: Promise<{ page: string }> }

export function generateStaticParams() {
  return Object.keys(POLICIES).map((page) => ({ page }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params
  return { title: POLICIES[page]?.title ?? 'Not found' }
}

export default async function PolicyPage({ params }: Props) {
  const { page } = await params
  const policy = POLICIES[page]
  if (!policy) notFound()
  return (
    <div className="max-w-2xl mx-auto px-4 py-20">
      <h1 className="text-5xl font-serif mb-10 text-center">{policy.title}</h1>
      <div className="space-y-5 text-gray-600 leading-relaxed">
        {policy.body.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </div>
  )
}
