import type { Metadata } from 'next'
import Link from 'next/link'
import { client } from '@/sanity/lib/client'
import { SHOP_PRODUCTS_QUERY } from '@/sanity/lib/queries'
import type { ProductCardData } from '@/types'
import ProductCard from '@/components/ProductCard'
import { CATEGORY_LABELS } from '@/lib/format'

export const revalidate = 30

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const sp = await searchParams
  const cat = sp.category && CATEGORY_LABELS[sp.category]
  const who = sp.gender === 'women' ? "Women's " : sp.gender === 'men' ? "Men's " : ''
  return {
    title: cat ? `${who}Silver ${cat}` : `${who}Silver Jewellery`,
    description: 'Browse handcrafted 925 sterling silver rings, necklaces, earrings, anklets, bracelets and more.',
  }
}

const SORTS = {
  new: 'Newest',
  popular: 'Top rated',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
} as const

const PRICES = {
  '': { label: 'Any price', min: 0, max: 10_000_000 },
  'under-1000': { label: 'Under ₹1,000', min: 0, max: 999.99 },
  '1000-2000': { label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  '2000-5000': { label: '₹2,000 – ₹5,000', min: 2000, max: 5000 },
  'over-5000': { label: 'Over ₹5,000', min: 5000, max: 10_000_000 },
} as const

type Search = { gender?: string; category?: string; sort?: string; price?: string; instock?: string }

function href(current: Search, change: Partial<Search>) {
  const next = { ...current, ...change }
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(next)) if (v) params.set(k, v)
  const qs = params.toString()
  return qs ? `/shop?${qs}` : '/shop'
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const gender = sp.gender === 'men' || sp.gender === 'women' ? sp.gender : ''
  const category = sp.category && CATEGORY_LABELS[sp.category] ? sp.category : ''
  const sort = (sp.sort && sp.sort in SORTS ? sp.sort : 'new') as keyof typeof SORTS
  const price = (sp.price && sp.price in PRICES ? sp.price : '') as keyof typeof PRICES
  const instock = sp.instock === '1' ? '1' : ''
  const current: Search = { gender, category, sort: sort === 'new' ? '' : sort, price, instock }

  let products: ProductCardData[] = await client.fetch(SHOP_PRODUCTS_QUERY, {
    gender,
    category,
    minPrice: PRICES[price].min,
    maxPrice: PRICES[price].max,
  })
  if (instock) products = products.filter((p) => p.stock > 0)

  products.sort((a, b) => {
    const stockDiff = Number(b.stock > 0) - Number(a.stock > 0)
    if (stockDiff) return stockDiff
    if (sort === 'price-asc') return a.price - b.price
    if (sort === 'price-desc') return b.price - a.price
    if (sort === 'popular') return (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0)
    return (b._createdAt ?? '').localeCompare(a._createdAt ?? '')
  })

  const title = category
    ? CATEGORY_LABELS[category]
    : gender === 'women'
      ? "Women's Collection"
      : gender === 'men'
        ? "Men's Collection"
        : 'All Jewellery'
  const pill = (active: boolean) =>
    `whitespace-nowrap px-4 py-2 text-xs tracking-wider border transition ${active ? 'bg-stone-900 text-white border-stone-900' : 'border-stone-200 text-stone-600 hover:border-stone-900'}`
  const activeFilters = [gender, category, price, instock].filter(Boolean).length

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center mb-10">
        <p className="text-xs tracking-[0.3em] text-stone-400 uppercase mb-3">925 Sterling Silver</p>
        <h1 className="text-4xl md:text-6xl font-serif mb-3">{title}</h1>
        <p className="text-sm text-stone-500">{products.length} {products.length === 1 ? 'piece' : 'pieces'}</p>
      </div>

      <div className="space-y-3 mb-8">
        <div className="flex gap-2 overflow-x-auto pb-1 md:justify-center [scrollbar-width:none]">
          <Link href={href(current, { gender: '' })} className={pill(!gender)}>ALL</Link>
          <Link href={href(current, { gender: 'women' })} className={pill(gender === 'women')}>WOMEN</Link>
          <Link href={href(current, { gender: 'men' })} className={pill(gender === 'men')}>MEN</Link>
          <span className="w-px bg-stone-200 mx-1 shrink-0" />
          <Link href={href(current, { category: '' })} className={pill(!category)}>All types</Link>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <Link key={value} href={href(current, { category: value })} className={pill(category === value)}>
              {label}
            </Link>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 md:justify-center [scrollbar-width:none]">
          {Object.entries(PRICES).map(([value, p]) => (
            <Link key={value || 'any'} href={href(current, { price: value })} className={pill(price === value)}>
              {p.label}
            </Link>
          ))}
          <Link href={href(current, { instock: instock ? '' : '1' })} className={pill(Boolean(instock))}>
            {instock ? '✓ ' : ''}In stock only
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3 text-xs text-stone-500 mb-8 border-y border-stone-100 py-3">
        <span>
          {activeFilters > 0 ? (
            <Link href="/shop" className="underline underline-offset-4 hover:text-stone-900">Clear {activeFilters} filter{activeFilters > 1 ? 's' : ''}</Link>
          ) : (
            'Showing everything'
          )}
        </span>
        <div className="flex gap-4">
          <span className="text-stone-400">Sort:</span>
          {Object.entries(SORTS).map(([value, label]) => (
            <Link
              key={value}
              href={href(current, { sort: value === 'new' ? '' : value })}
              className={sort === value ? 'text-stone-900 underline underline-offset-4' : 'hover:text-stone-900'}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-20 text-stone-500">
          <p className="font-serif text-2xl text-stone-900 mb-2">Nothing here yet</p>
          <p className="mb-6">New designs are on their way. Try another filter.</p>
          <Link href="/shop" className="underline underline-offset-4">See all jewellery</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-12">
          {products.map((p, i) => (
            <ProductCard key={p._id} product={p} priority={i < 4} />
          ))}
        </div>
      )}
    </div>
  )
}
