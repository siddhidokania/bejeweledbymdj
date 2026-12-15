import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { writeClient } from '@/sanity/lib/writeClient'
import { emailHash, getSessionEmail } from '@/lib/auth'
import { formatINR } from '@/lib/format'
import { ORDER_STATUS_LABELS } from '@/lib/orderStatus'
import AccountAddresses from '@/components/AccountAddresses'
import LogoutButton from '@/components/LogoutButton'

export const metadata: Metadata = { title: 'My account', robots: { index: false } }
export const dynamic = 'force-dynamic'

type OrderRow = { _id: string; orderNumber: string; status: string; total: number; createdAt: string; items: { name: string; quantity: number }[] }

export default async function AccountPage() {
  const email = await getSessionEmail()
  if (!email) redirect('/account/login?next=/account')

  const [orders, customer] = await Promise.all([
    writeClient.fetch(
      `*[_type == "order" && customer.email == $email && status != "awaiting_payment"] | order(createdAt desc)[0...50]{_id, orderNumber, status, total, createdAt, items[]{name, quantity}}`,
      { email },
    ) as Promise<OrderRow[]>,
    writeClient.fetch(`*[_id == $id][0]{name, addresses}`, { id: `customer.${emailHash(email)}` }),
  ])

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-14">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-12">
        <div>
          <p className="text-xs tracking-[0.3em] text-stone-400 uppercase mb-2">My account</p>
          <h1 className="text-4xl md:text-5xl font-serif">Hello{customer?.name ? `, ${customer.name.split(' ')[0]}` : ''}</h1>
          <p className="text-sm text-stone-500 mt-2">{email}</p>
        </div>
        <div className="flex gap-6 text-xs tracking-[0.15em]">
          <Link href="/wishlist" className="underline underline-offset-4">WISHLIST</Link>
          <LogoutButton />
        </div>
      </div>

      <section className="mb-16">
        <h2 className="font-serif text-3xl mb-6">Orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-stone-500">
            No orders yet. <Link href="/shop" className="underline">Start shopping</Link>
          </p>
        ) : (
          <ul className="divide-y divide-stone-200 border-y border-stone-200">
            {orders.map((o) => (
              <li key={o._id}>
                <Link href={`/order/${o._id}`} className="flex flex-wrap items-center justify-between gap-3 py-5 hover:bg-stone-50 px-2 -mx-2 transition">
                  <div>
                    <p className="text-sm font-medium">{o.orderNumber}</p>
                    <p className="text-xs text-stone-500 mt-1">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                      {o.items.map((i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <span className="text-xs tracking-[0.15em] uppercase text-stone-600">{ORDER_STATUS_LABELS[o.status] ?? o.status}</span>
                    <span>{formatINR(o.total)}</span>
                    <span className="text-stone-400">→</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-serif text-3xl mb-6">Saved addresses</h2>
        <AccountAddresses addresses={customer?.addresses ?? []} />
      </section>
    </div>
  )
}
