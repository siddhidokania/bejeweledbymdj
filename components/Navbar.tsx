'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCart } from '@/lib/cart'
import { useSaved } from '@/lib/saved'
import SearchOverlay from '@/components/SearchOverlay'

const LINKS = [
  { href: '/shop', label: 'Shop All' },
  { href: '/shop?gender=women', label: 'Women' },
  { href: '/shop?gender=men', label: 'Men' },
  { href: '/shop?category=rings', label: 'Rings' },
  { href: '/shop?category=earrings', label: 'Earrings' },
  { href: '/about', label: 'Our Story' },
]

const Icon = ({ d }: { d: string }) => (
  <svg className="h-[22px] w-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.3}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
)

export default function Navbar({ announcement }: { announcement?: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { count, ready } = useCart()
  const { wishlist, ready: savedReady } = useSaved()
  const pathname = usePathname()

  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the menu on navigation
  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-stone-100">
        {announcement && (
          <div className="bg-stone-900 text-stone-100 text-center text-[11px] tracking-[0.2em] py-2 px-4 uppercase">{announcement}</div>
        )}
        <nav className="max-w-7xl mx-auto px-4 md:px-8 h-16 md:h-20 grid grid-cols-[1fr_auto_1fr] items-center" aria-label="Main">
          <div className="flex items-center gap-1">
            <button className="lg:hidden text-stone-700 p-2 -ml-2" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
              <Icon d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 7h16M4 12h16M4 17h16'} />
            </button>
            <div className="hidden lg:flex items-center gap-7">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="text-[13px] tracking-wide text-stone-600 hover:text-stone-900 transition">
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          <Link href="/" className="text-xl sm:text-2xl md:text-[30px] font-serif tracking-[0.16em] sm:tracking-[0.25em] text-stone-900 text-center pl-[0.16em] sm:pl-[0.25em]">
            BEJEWELED
          </Link>

          <div className="flex items-center justify-end gap-1 md:gap-2 text-stone-700">
            <button onClick={() => setSearchOpen(true)} className="p-2 hover:text-stone-900" aria-label="Search">
              <Icon d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
            </button>
            <Link href="/account" className="p-2 hover:text-stone-900 hidden sm:block" aria-label="My account">
              <Icon d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.1a7.5 7.5 0 0115 0" />
            </Link>
            <Link href="/wishlist" className="p-2 hover:text-stone-900 relative" aria-label={`Wishlist, ${wishlist.length} items`}>
              <Icon d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              {savedReady && wishlist.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-700" />}
            </Link>
            <Link href="/cart" className="p-2 hover:text-stone-900 relative" aria-label={`Bag, ${count} items`}>
              <Icon d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
              {ready && count > 0 && (
                <span className="absolute top-0 right-0 bg-stone-900 text-white text-[10px] min-w-[17px] h-[17px] rounded-full flex items-center justify-center px-1">{count}</span>
              )}
            </Link>
          </div>
        </nav>

        {menuOpen && (
          <div className="lg:hidden border-t border-stone-100 px-6 py-6 flex flex-col gap-5 bg-white h-[calc(100dvh-4rem)] overflow-y-auto">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="font-serif text-2xl text-stone-900">{l.label}</Link>
            ))}
            <hr className="border-stone-100" />
            <Link href="/account" className="text-sm tracking-wide text-stone-600">My account</Link>
            <Link href="/track" className="text-sm tracking-wide text-stone-600">Track order</Link>
            <Link href="/contact" className="text-sm tracking-wide text-stone-600">Contact us</Link>
          </div>
        )}
      </header>
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </>
  )
}
