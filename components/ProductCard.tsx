import Link from 'next/link'
import Image from 'next/image'
import type { ProductCardData } from '@/types'
import { urlFor } from '@/sanity/lib/image'
import { formatINR } from '@/lib/format'
import WishlistButton from '@/components/WishlistButton'
import Stars from '@/components/Stars'

export default function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const soldOut = product.stock <= 0
  const img = (src: ProductCardData['image']) => (src ? urlFor(src).width(700).height(875).fit('crop').auto('format').url() : null)
  const main = img(product.image)
  const hover = img(product.hoverImage)
  const off = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] bg-stone-100 overflow-hidden mb-4">
        {main ? (
          <>
            <Image
              src={main}
              alt={product.name}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 25vw, 50vw"
              className={`object-cover transition duration-700 group-hover:scale-[1.04] ${hover ? 'group-hover:opacity-0' : ''} ${soldOut ? 'opacity-60' : ''}`}
            />
            {hover && (
              <Image src={hover} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover opacity-0 transition duration-700 group-hover:opacity-100 group-hover:scale-[1.04]" />
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-300 text-sm">No image</div>
        )}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {soldOut ? (
            <span className="bg-white text-stone-900 text-[10px] tracking-[0.2em] px-2.5 py-1">SOLD OUT</span>
          ) : product.stock <= 2 ? (
            <span className="bg-white text-stone-700 text-[10px] tracking-[0.2em] px-2.5 py-1">ONLY {product.stock} LEFT</span>
          ) : null}
          {product.badge && !soldOut && (
            <span className="bg-champagne text-stone-900 text-[10px] tracking-[0.2em] px-2.5 py-1">
              {{ new: 'NEW', bestseller: 'BESTSELLER', limited: 'LIMITED', staffpick: 'STAFF PICK' }[product.badge]}
            </span>
          )}
          {off > 0 && !soldOut && <span className="bg-stone-900 text-white text-[10px] tracking-[0.2em] px-2.5 py-1">{off}% OFF</span>}
        </div>
        <div className="absolute top-3 right-3">
          <WishlistButton
            product={{ productId: product._id, slug: product.slug, name: product.name, price: product.price, image: main ?? undefined }}
          />
        </div>
      </div>
      <h3 className="text-[15px] text-stone-900 mb-1 leading-snug">{product.name}</h3>
      <p className="text-sm text-stone-600 flex items-center gap-2">
        <span className="text-stone-900">{formatINR(product.price)}</span>
        {product.originalPrice ? <span className="text-stone-400 line-through">{formatINR(product.originalPrice)}</span> : null}
      </p>
      {product.rating ? (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
          <Stars rating={product.rating} /> ({product.reviewCount})
        </p>
      ) : null}
    </Link>
  )
}
