import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { client } from '@/sanity/lib/client'
import { PRODUCT_QUERY, PRODUCT_REVIEWS_QUERY, RELATED_PRODUCTS_QUERY } from '@/sanity/lib/queries'
import { urlFor } from '@/sanity/lib/image'
import type { Product, ProductCardData, Review } from '@/types'
import { CATEGORY_LABELS, formatINR } from '@/lib/format'
import { getSettings } from '@/lib/settings'
import ProductGallery from '@/components/ProductGallery'
import AddToCart from '@/components/AddToCart'
import ProductCard from '@/components/ProductCard'
import WishlistButton from '@/components/WishlistButton'
import PincodeCheck from '@/components/PincodeCheck'
import ShareButtons from '@/components/ShareButtons'
import Reviews from '@/components/Reviews'
import Stars from '@/components/Stars'
import RecentlyViewed, { TrackView } from '@/components/RecentlyViewed'
import Accordion from '@/components/Accordion'
import StickyBuyBar from '@/components/StickyBuyBar'

export const revalidate = 30

type Props = { params: Promise<{ slug: string }> }

async function getProduct(slug: string): Promise<Product | null> {
  return client.fetch(PRODUCT_QUERY, { slug })
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) return { title: 'Not found' }
  const image = product.images?.[0]
  return {
    title: product.name,
    description: product.description?.slice(0, 160) || `${product.name} in 925 sterling silver — ${formatINR(product.price)}`,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: image ? { images: [urlFor(image).width(1200).height(1200).url()] } : undefined,
  }
}

const DEFAULT_CARE =
  'Store in the pouch provided, away from air and moisture. Remove before bathing, swimming or applying perfume and lotions. Wipe gently with a soft silver-polishing cloth to restore its shine.'

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) notFound()

  const [related, reviews, settings] = await Promise.all([
    client.fetch(RELATED_PRODUCTS_QUERY, { id: product._id, category: product.subcategory, gender: product.gender }) as Promise<ProductCardData[]>,
    client.fetch(PRODUCT_REVIEWS_QUERY, { id: product._id }) as Promise<Review[]>,
    getSettings(),
  ])

  const images = (product.images ?? []).map((img) => ({
    key: img._key,
    src: urlFor(img).width(1100).height(1375).fit('crop').auto('format').url(),
    thumb: urlFor(img).width(160).height(200).fit('crop').auto('format').url(),
    zoom: urlFor(img).width(2000).auto('format').url(),
  }))
  const category = CATEGORY_LABELS[product.subcategory] ?? product.subcategory
  const off = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0
  const saved = { productId: product._id, slug: product.slug, name: product.name, price: product.price, image: images[0]?.thumb }
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: images.map((i) => i.src),
    description: product.description,
    sku: product._id,
    brand: { '@type': 'Brand', name: 'BeJeweled' },
    material: '925 Sterling Silver',
    offers: {
      '@type': 'Offer',
      url: `${site}/product/${product.slug}`,
      priceCurrency: 'INR',
      price: product.price,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(reviews.length
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1), reviewCount: reviews.length } }
      : {}),
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <TrackView product={saved} />

      <nav className="text-xs text-stone-400 mb-6 tracking-wide" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-stone-900">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/shop?category=${product.subcategory}`} className="hover:text-stone-900">{category}</Link>
        <span className="mx-2">/</span>
        <span className="text-stone-600">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16">
        <ProductGallery images={images} alt={product.name} />

        <div className="md:sticky md:top-28 h-fit">
          <p className="text-xs tracking-[0.25em] text-stone-400 mb-3 uppercase">{category} · 925 Silver</p>
          <h1 className="text-4xl lg:text-[3.4rem] font-serif font-light mb-3 leading-[1.05]">{product.name}</h1>
          {product.rating ? (
            <a href="#reviews" className="inline-flex items-center gap-2 text-sm text-stone-500 mb-4 hover:text-stone-900">
              <Stars rating={product.rating} /> {product.rating.toFixed(1)} · {product.reviewCount} review{product.reviewCount === 1 ? '' : 's'}
            </a>
          ) : null}
          <p className="text-2xl mb-1 flex items-baseline gap-3">
            {formatINR(product.price)}
            {product.originalPrice ? (
              <>
                <span className="text-base text-stone-400 line-through">{formatINR(product.originalPrice)}</span>
                <span className="text-sm text-emerald-800">{off}% off</span>
              </>
            ) : null}
          </p>
          <p className="text-xs text-stone-400 mb-8">Inclusive of all taxes</p>

          <div id="buy" className="scroll-mt-28">
          <AddToCart
            product={{ productId: product._id, slug: product.slug, name: product.name, price: product.price, image: images[0]?.thumb, stock: product.stock }}
            sizes={product.sizes}
          />
          </div>
          <div className="mt-3">
            <WishlistButton product={saved} variant="full" />
          </div>

          <div className="mt-8 border-t border-stone-200 pt-6">
            <PincodeCheck minDays={settings.deliveryMinDays} maxDays={settings.deliveryMaxDays} />
          </div>

          <div className="mt-8 border-t border-stone-200">
            {product.description && (
              <Accordion title="Description" defaultOpen>
                <p className="whitespace-pre-line">{product.description}</p>
              </Accordion>
            )}
            <Accordion title="Details">
              <dl className="grid grid-cols-2 gap-y-2">
                <dt className="text-stone-400">Material</dt>
                <dd>925 Sterling Silver</dd>
                {product.weight ? (
                  <>
                    <dt className="text-stone-400">Weight</dt>
                    <dd>{product.weight} g</dd>
                  </>
                ) : null}
                <dt className="text-stone-400">Category</dt>
                <dd>{category}</dd>
                <dt className="text-stone-400">Product code</dt>
                <dd className="truncate">{product.slug.toUpperCase()}</dd>
              </dl>
            </Accordion>
            <Accordion title="Care">
              <p>{product.care || DEFAULT_CARE}</p>
            </Accordion>
            <Accordion title="Shipping & returns">
              <p>
                Ships in 1–2 working days and arrives in {settings.deliveryMinDays ?? 3}–{settings.deliveryMaxDays ?? 7} working days.
                {settings.freeShippingAbove ? ` Free shipping on orders above ${formatINR(settings.freeShippingAbove)}.` : ''} Damaged or wrong item? Tell us within 48 hours for a
                replacement or refund. <Link href="/policies/shipping-returns" className="underline">Read the full policy</Link>.
              </p>
            </Accordion>
          </div>

          <div className="mt-6">
            <ShareButtons title={product.name} />
          </div>
        </div>
      </div>

      <div className="mt-24 border-t border-stone-200 pt-16">
        <Reviews productId={product._id} reviews={reviews} />
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="text-3xl md:text-4xl font-serif text-center mb-10">You may also like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-10">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed excludeId={product._id} />
      <StickyBuyBar name={product.name} price={product.price} soldOut={product.stock <= 0} />
    </div>
  )
}
