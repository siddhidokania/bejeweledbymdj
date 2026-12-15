'use client'

import { useState } from 'react'

export default function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)
  const url = () => window.location.href

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: url() })
      } catch {}
      return
    }
    await navigator.clipboard.writeText(url())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex items-center gap-4 text-xs tracking-[0.15em] text-stone-500">
      <span>SHARE</span>
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault()
          window.open(`https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`, '_blank', 'noopener')
        }}
        className="hover:text-stone-900"
      >
        WHATSAPP
      </a>
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault()
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`, '_blank', 'noopener')
        }}
        className="hover:text-stone-900"
      >
        FACEBOOK
      </a>
      <button onClick={share} className="hover:text-stone-900">{copied ? 'LINK COPIED ✓' : 'COPY LINK'}</button>
    </div>
  )
}
