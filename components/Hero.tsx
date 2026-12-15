'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function Hero({ images, heading, subheading }: { images: string[]; heading: string; subheading: string }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (images.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % images.length), 6000)
    return () => clearInterval(t)
  }, [images.length])

  const hasImage = images.length > 0
  const words = heading.split(' ')

  return (
    <section className={`relative h-[88svh] min-h-[560px] overflow-hidden ${hasImage ? 'bg-stone-900' : 'bg-ivory'}`}>
      {hasImage ? (
        images.map((src, n) => (
          <div key={src} className={`absolute inset-0 transition-opacity duration-[1500ms] ${n === i ? 'opacity-100' : 'opacity-0'}`}>
            <Image src={src} alt="" fill priority={n === 0} sizes="100vw" className={`object-cover ${n === i ? 'animate-ken-burns' : ''}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10" />
          </div>
        ))
      ) : (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#ffffff_0%,_#f4f0ea_55%,_#e9e2d7_100%)]" />
          <div className="absolute -top-40 -right-40 w-[38rem] h-[38rem] rounded-full border border-stone-300/50" />
          <div className="absolute -bottom-52 -left-32 w-[44rem] h-[44rem] rounded-full border border-stone-300/40" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70vmin] h-[70vmin] rounded-full border border-stone-300/30" />
        </>
      )}

      <div className={`relative z-10 h-full flex flex-col items-center justify-center text-center px-6 ${hasImage ? 'text-white' : 'text-stone-900'}`}>
        <p className={`text-[11px] tracking-[0.45em] uppercase mb-6 animate-fade-up ${hasImage ? 'text-white/80' : 'text-stone-500'}`}>
          Handcrafted · 925 Sterling Silver
        </p>
        <h1 className="font-serif font-light text-[3.4rem] leading-[0.95] md:text-8xl lg:text-[8.5rem] mb-8 max-w-5xl">
          {words.map((w, n) => (
            <span key={n} className="inline-block animate-fade-up mr-[0.22em]" style={{ animationDelay: `${150 + n * 120}ms` }}>
              {n === words.length - 1 ? <em className="italic">{w}</em> : w}
            </span>
          ))}
        </h1>
        <p className={`max-w-md mb-10 leading-relaxed animate-fade-up [animation-delay:600ms] ${hasImage ? 'text-white/85' : 'text-stone-600'}`}>{subheading}</p>
        <div className="flex flex-wrap justify-center gap-3 animate-fade-up [animation-delay:750ms]">
          <Link
            href="/shop?gender=women"
            className={`px-10 py-4 text-[11px] tracking-[0.3em] transition ${hasImage ? 'bg-white text-stone-900 hover:bg-stone-100' : 'bg-stone-900 text-white hover:bg-stone-700'}`}
          >
            SHOP WOMEN
          </Link>
          <Link
            href="/shop?gender=men"
            className={`px-10 py-4 text-[11px] tracking-[0.3em] border transition ${hasImage ? 'border-white text-white hover:bg-white hover:text-stone-900' : 'border-stone-900 text-stone-900 hover:bg-stone-900 hover:text-white'}`}
          >
            SHOP MEN
          </Link>
        </div>
      </div>

      {images.length > 1 && (
        <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-center gap-2">
          {images.map((src, n) => (
            <button key={src} onClick={() => setI(n)} aria-label={`Banner ${n + 1}`} className={`h-px transition-all ${n === i ? 'w-10 bg-white' : 'w-5 bg-white/50'}`} />
          ))}
        </div>
      )}
      <div className={`absolute bottom-8 right-8 z-10 hidden md:block text-[10px] tracking-[0.3em] ${hasImage ? 'text-white/60' : 'text-stone-400'}`}>SCROLL ↓</div>
    </section>
  )
}
