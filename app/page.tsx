import Image from 'next/image'
import Link from 'next/link'
import { client } from '@/sanity/lib/client'
import { BANNERS_QUERY, CATEGORY_TILES_QUERY, FEATURED_PRODUCTS_QUERY, HOME_REVIEWS_QUERY, NEW_PRODUCTS_QUERY } from '@/sanity/lib/queries'
import { urlFor } from '@/sanity/lib/image'
import type { ProductCardData } from '@/types'
import type { SanityImageSource } from '@sanity/image-url'
import ProductCard from '@/components/ProductCard'
import Hero from '@/components/Hero'
import Marquee from '@/components/Marquee'
import Reveal from '@/components/Reveal'
import RecentlyViewed from '@/components/RecentlyViewed'
import Stars from '@/components/Stars'
import { CATEGORY_LABELS } from '@/lib/format'
import { getSettings } from '@/lib/settings'

export const revalidate = 60

type Tiles = Record<string, { image?: SanityImageSource; count: number }>
type Banner = { _id: string; title?: string; subtitle?: string; image: unknown }
type HomeReview = { _id: string; name: string; rating: number; body: string; product?: string }

export default async function HomePage() {
  const [featured, latest, tiles, reviews, settings, banners] = await Promise.all([
    client.fetch(FEATURED_PRODUCTS_QUERY) as Promise<ProductCardData[]>,
    client.fetch(NEW_PRODUCTS_QUERY) as Promise<ProductCardData[]>,
    client.fetch(CATEGORY_TILES_QUERY) as Promise<Tiles>,
    client.fetch(HOME_REVIEWS_QUERY) as Promise<HomeReview[]>,
    getSettings(),
    client.fetch(BANNERS_QUERY).catch(() => []) as Promise<Banner[]>,
  ])

  const heroSource = settings.heroImages?.length ? settings.heroImages : banners.map((b) => b.image)
  const firstBanner = settings.heroImages?.length ? undefined : banners[0]
  const heroImages = (heroSource as Parameters<typeof urlFor>[0][]).map((img) => urlFor(img).width(2400).height(1400).fit('crop').auto('format').url())
  const categories = Object.entries(tiles ?? {}).filter(([, t]) => t.count > 0 && t.image)
  const herPick = latest.find((p) => p.gender === 'women' && p.image) ?? latest[0]
  const himPick = latest.find((p) => p.gender === 'men' && p.image)
  const storyImg = settings.storyImage ?? featured[0]?.image ?? latest[0]?.image

  return (
    <div>
      <Hero
        images={heroImages}
        heading={settings.heroHeading || firstBanner?.title || 'Wear Your Story'}
        subheading={settings.heroSubheading || firstBanner?.subtitle || 'Timeless sterling silver, handcrafted for the moments you’ll remember — and the everyday in between.'}
      />
      <Marquee />

      {/* New arrivals */}
      {latest.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-8 py-20 md:py-28">
          <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] tracking-[0.4em] text-stone-400 uppercase mb-3">Just In</p>
              <h2 className="text-4xl md:text-6xl font-serif font-light">New Arrivals</h2>
            </div>
            <Link href="/shop" className="text-[11px] tracking-[0.3em] border-b border-stone-900 pb-1 hover:text-stone-500 hover:border-stone-500 transition">
              VIEW ALL
            </Link>
          </Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-12">
            {latest.slice(0, 8).map((p, i) => (
              <Reveal key={p._id} delay={(i % 4) * 90}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Shop by category */}
      {categories.length > 0 && (
        <section className="bg-ivory py-20 md:py-28">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <Reveal className="text-center mb-14">
              <p className="text-[11px] tracking-[0.4em] text-stone-400 uppercase mb-3">Explore</p>
              <h2 className="text-4xl md:text-6xl font-serif font-light">Shop by Category</h2>
            </Reveal>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {categories.slice(0, 8).map(([cat, t], i) => (
                <Reveal key={cat} delay={(i % 4) * 90}>
                  <Link href={`/shop?category=${cat}`} className="group relative block aspect-[3/4] overflow-hidden bg-stone-200">
                    <Image
                      src={urlFor(t.image!).width(700).height(930).fit('crop').auto('format').url()}
                      alt={CATEGORY_LABELS[cat]}
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover transition duration-[1200ms] group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                      <p className="font-serif text-3xl md:text-4xl font-light">{CATEGORY_LABELS[cat]}</p>
                      <p className="text-[10px] tracking-[0.3em] mt-1 opacity-80">
                        {t.count} {t.count === 1 ? 'PIECE' : 'PIECES'} <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                      </p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* For her / for him */}
      {herPick?.image && (
        <section className={`grid ${himPick?.image ? 'md:grid-cols-2' : ''}`}>
          {[
            { p: herPick, label: 'For Her', sub: 'Delicate pieces for every day', href: '/shop?gender=women' },
            ...(himPick?.image ? [{ p: himPick, label: 'For Him', sub: 'Bold silver, built to last', href: '/shop?gender=men' }] : []),
          ].map(({ p, label, sub, href }) => (
            <Link key={label} href={href} className="group relative block h-[75vh] min-h-[460px] overflow-hidden bg-stone-900">
              <Image
                src={urlFor(p.image!).width(1400).height(1600).fit('crop').auto('format').url()}
                alt={label}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover opacity-90 transition duration-[1500ms] group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-6">
                <p className="font-serif font-light italic text-6xl md:text-7xl mb-3">{label}</p>
                <p className="text-sm text-white/85 mb-8">{sub}</p>
                <span className="text-[11px] tracking-[0.3em] border border-white px-8 py-3.5 group-hover:bg-white group-hover:text-stone-900 transition">
                  DISCOVER
                </span>
              </div>
            </Link>
          ))}
        </section>
      )}

      {/* Featured */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-8 py-20 md:py-28">
          <Reveal className="text-center mb-14">
            <p className="text-[11px] tracking-[0.4em] text-stone-400 uppercase mb-3">Handpicked</p>
            <h2 className="text-4xl md:text-6xl font-serif font-light">Signature Pieces</h2>
          </Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-12">
            {featured.slice(0, 4).map((p, i) => (
              <Reveal key={p._id} delay={i * 90}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Story */}
      <section className="bg-stone-900 text-stone-100">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 items-center">
          {storyImg && (
            <div className="relative aspect-square md:aspect-auto md:h-[680px]">
              <Image src={urlFor(storyImg).width(1200).height(1200).fit('crop').auto('format').url()} alt="BeJeweled craftsmanship" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
          )}
          <Reveal className="px-8 md:px-16 py-20">
            <p className="text-[11px] tracking-[0.4em] text-champagne uppercase mb-6">Our Story</p>
            <h2 className="font-serif font-light text-4xl md:text-6xl leading-tight mb-8">
              Made slowly.<br />
              <em>Worn forever.</em>
            </h2>
            <p className="text-stone-300 leading-relaxed mb-5 max-w-md">
              Every BeJeweled piece begins as a sketch and ends in your hands — shaped, set and polished in solid 925 sterling silver.
            </p>
            <p className="text-stone-300 leading-relaxed mb-10 max-w-md">We keep our collections small so each design gets the care it deserves.</p>
            <Link href="/about" className="text-[11px] tracking-[0.3em] border border-stone-100 px-8 py-4 inline-block hover:bg-stone-100 hover:text-stone-900 transition">
              READ OUR STORY
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Promises */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 py-20 md:py-24">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 text-center">
          {[
            ['925', 'Sterling Silver', 'Certified purity in every piece'],
            ['✦', 'Handcrafted', 'Made by skilled artisans'],
            ['₹', 'Cash on Delivery', 'Pay when it arrives'],
            ['❀', 'Gift Ready', 'Signature gift wrapping'],
          ].map(([icon, title, text], i) => (
            <Reveal key={title} delay={i * 90}>
              <p className="font-serif text-4xl text-champagne mb-3">{icon}</p>
              <h3 className="text-[11px] tracking-[0.3em] uppercase mb-2">{title}</h3>
              <p className="text-sm text-stone-500">{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="bg-ivory py-20 md:py-28">
          <div className="max-w-6xl mx-auto px-4 md:px-8">
            <Reveal className="text-center mb-14">
              <p className="text-[11px] tracking-[0.4em] text-stone-400 uppercase mb-3">Kind Words</p>
              <h2 className="text-4xl md:text-6xl font-serif font-light">Loved by You</h2>
            </Reveal>
            <div className="grid md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((r, i) => (
                <Reveal key={r._id} delay={i * 100} className="bg-white p-8 h-full">
                  <Stars rating={r.rating} />
                  <p className="font-serif text-xl leading-relaxed my-5 line-clamp-5">“{r.body}”</p>
                  <p className="text-[11px] tracking-[0.25em] uppercase text-stone-500">
                    {r.name}
                    {r.product ? <span className="normal-case tracking-normal text-stone-400"> · {r.product}</span> : null}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <RecentlyViewed title="Pick up where you left off" />
      </div>

      {/* Instagram */}
      {settings.instagram && (
        <section className="text-center py-20 md:py-28 px-4">
          <Reveal>
            <p className="text-[11px] tracking-[0.4em] text-stone-400 uppercase mb-4">Join the Circle</p>
            <h2 className="text-4xl md:text-6xl font-serif font-light mb-6">@{settings.instagram}</h2>
            <p className="text-stone-500 mb-8">New drops, styling ideas and behind-the-scenes — follow along.</p>
            <a
              href={`https://instagram.com/${settings.instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] tracking-[0.3em] bg-stone-900 text-white px-10 py-4 inline-block hover:bg-stone-700 transition"
            >
              FOLLOW ON INSTAGRAM
            </a>
          </Reveal>
        </section>
      )}
    </div>
  )
}
