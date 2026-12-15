import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Our Story', description: 'The story behind BeJeweled handcrafted silver jewellery.' }

export default function AboutPage() {
  return (
    <div>
      <section className="bg-ivory py-28 md:py-36 px-4 text-center">
        <p className="text-[11px] tracking-[0.4em] text-stone-400 uppercase mb-6">Our Story</p>
        <h1 className="text-5xl md:text-8xl font-serif font-light leading-[0.95]">
          Silver, made <em>personal</em>
        </h1>
      </section>
      <section className="max-w-2xl mx-auto px-4 py-20 space-y-7 text-lg text-stone-600 leading-relaxed">
        <p className="font-serif text-3xl text-stone-900 leading-snug">
          BeJeweled began with a simple love for silver — its quiet shine, its weight in the hand, and the way a single piece can
          become part of someone&apos;s everyday story.
        </p>
        <p>
          Every design is crafted in 925 sterling silver and finished by hand. We keep our collections small so each piece gets the
          attention it deserves, from the first sketch to the moment it reaches you, wrapped and ready.
        </p>
        <p>Thank you for supporting a small brand. We hope you wear our pieces for years to come.</p>
      </section>
      <section className="max-w-5xl mx-auto px-4 grid md:grid-cols-3 gap-10 text-center pb-10">
        {[
          ['Pure 925 Silver', 'Every piece is solid sterling silver — never plated base metal.'],
          ['Made by Hand', 'Shaped, set and polished by skilled artisans.'],
          ['Small Batches', 'Limited pieces, so what you wear feels like yours.'],
        ].map(([t, d]) => (
          <div key={t}>
            <p className="font-serif text-3xl text-champagne mb-3">✦</p>
            <h2 className="text-[11px] tracking-[0.3em] uppercase mb-2">{t}</h2>
            <p className="text-sm text-stone-500">{d}</p>
          </div>
        ))}
      </section>
      <div className="text-center py-16">
        <Link href="/shop" className="bg-stone-900 text-white px-10 py-4 text-[11px] tracking-[0.3em]">EXPLORE THE COLLECTION</Link>
      </div>
    </div>
  )
}
