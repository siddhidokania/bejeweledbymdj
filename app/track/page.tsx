import type { Metadata } from 'next'
import TrackForm from '@/components/TrackForm'

export const metadata: Metadata = { title: 'Track your order' }

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams
  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <p className="text-xs tracking-[0.3em] text-stone-400 uppercase mb-3 text-center">Order status</p>
      <h1 className="text-4xl md:text-5xl font-serif mb-4 text-center">Track your order</h1>
      <p className="text-sm text-stone-500 text-center mb-10">Enter your order number (from your confirmation email) and the email or phone you used.</p>
      <TrackForm defaultOrder={order} />
    </div>
  )
}
