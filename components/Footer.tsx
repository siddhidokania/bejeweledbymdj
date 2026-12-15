import Link from 'next/link'
import type { SiteSettings } from '@/types'

export default function Footer({ settings }: { settings: SiteSettings }) {
  const head = 'text-[11px] tracking-[0.3em] uppercase text-stone-500 mb-5'
  return (
    <footer className="bg-stone-950 text-stone-300 mt-24">
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-20 pb-10">
        <div className="text-center mb-16">
          <p className="font-serif text-5xl md:text-7xl font-light tracking-[0.25em] text-stone-100 pl-[0.25em]">BEJEWELED</p>
          <p className="text-[11px] tracking-[0.45em] text-stone-500 mt-4">HANDCRAFTED · 925 STERLING SILVER</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 text-sm border-t border-stone-800 pt-12">
          <div>
            <p className={head}>Shop</p>
            <ul className="space-y-3">
              <li><Link href="/shop" className="hover:text-white">All jewellery</Link></li>
              <li><Link href="/shop?gender=women" className="hover:text-white">Women</Link></li>
              <li><Link href="/shop?gender=men" className="hover:text-white">Men</Link></li>
              <li><Link href="/shop?category=rings" className="hover:text-white">Rings</Link></li>
              <li><Link href="/shop?category=earrings" className="hover:text-white">Earrings</Link></li>
            </ul>
          </div>
          <div>
            <p className={head}>Help</p>
            <ul className="space-y-3">
              <li><Link href="/track" className="hover:text-white">Track your order</Link></li>
              <li><Link href="/policies/shipping-returns" className="hover:text-white">Shipping &amp; returns</Link></li>
              <li><Link href="/size-guide" className="hover:text-white">Size guide</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact us</Link></li>
            </ul>
          </div>
          <div>
            <p className={head}>BeJeweled</p>
            <ul className="space-y-3">
              <li><Link href="/about" className="hover:text-white">Our story</Link></li>
              <li><Link href="/account" className="hover:text-white">My account</Link></li>
              <li><Link href="/wishlist" className="hover:text-white">Wishlist</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-white">Privacy policy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-white">Terms of service</Link></li>
            </ul>
          </div>
          <div>
            <p className={head}>Get in touch</p>
            <ul className="space-y-3 break-words">
              {settings.contactEmail && <li><a href={`mailto:${settings.contactEmail}`} className="hover:text-white">{settings.contactEmail}</a></li>}
              {settings.phone && <li><a href={`tel:${settings.phone}`} className="hover:text-white">{settings.phone}</a></li>}
              {settings.instagram && (
                <li>
                  <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                    Instagram · @{settings.instagram}
                  </a>
                </li>
              )}
              {!settings.contactEmail && !settings.phone && !settings.instagram && <li><Link href="/contact" className="hover:text-white">Contact page</Link></li>}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-4 text-xs text-stone-500 border-t border-stone-800 mt-14 pt-8">
          <p>© {new Date().getFullYear()} BeJeweled. All rights reserved.</p>
          <p>Secure payments · UPI · Cards · Net banking · Cash on Delivery</p>
        </div>
      </div>
    </footer>
  )
}
