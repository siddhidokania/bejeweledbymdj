import type { Metadata } from 'next'
import { Cormorant_Garamond, Geist } from 'next/font/google'
import './globals.css'
import { CartProvider } from '@/lib/cart'
import { SavedProvider } from '@/lib/saved'
import SiteChrome from '@/components/SiteChrome'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import WhatsAppButton from '@/components/WhatsAppButton'
import { getSettings } from '@/lib/settings'
import { client } from '@/sanity/lib/client'
import { ANNOUNCEMENT_QUERY, PROMO_COUPON_QUERY } from '@/sanity/lib/queries'
import { describeCoupon, type CouponRule } from '@/lib/pricing'

const sans = Geist({ subsets: ['latin'], variable: '--font-sans-body' })
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['300', '400', '500', '600'], style: ['normal', 'italic'], variable: '--font-serif-display' })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'BeJeweled — Handcrafted Silver Jewellery', template: '%s · BeJeweled' },
  description: 'Handcrafted 925 sterling silver jewellery for every occasion. Rings, necklaces, earrings, anklets and more.',
  openGraph: { siteName: 'BeJeweled', type: 'website', locale: 'en_IN' },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, promo, bar] = await Promise.all([
    getSettings(),
    client.fetch(PROMO_COUPON_QUERY, {}, { next: { revalidate: 60 } }).catch(() => null) as Promise<CouponRule | null>,
    client.fetch(ANNOUNCEMENT_QUERY, {}, { next: { revalidate: 60 } }).catch(() => null) as Promise<{ message?: string } | null>,
  ])
  const announcement =
    settings.announcement || bar?.message || (promo ? `Use code ${promo.code} for ${describeCoupon(promo)}${promo.minOrder ? ` on orders above ₹${promo.minOrder}` : ''}` : undefined)

  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body className="font-sans bg-white text-stone-900 antialiased">
        <CartProvider>
          <SavedProvider>
            <SiteChrome
              header={<Navbar announcement={announcement} />}
              footer={
                <>
                  <Footer settings={settings} />
                  <WhatsAppButton phone={settings.phone} />
                </>
              }
            >
              {children}
            </SiteChrome>
          </SavedProvider>
        </CartProvider>
      </body>
    </html>
  )
}
