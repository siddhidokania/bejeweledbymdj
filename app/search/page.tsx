import type { Metadata } from 'next'
import Link from 'next/link'
import { client } from '@/sanity/lib/client'
import { SEARCH_QUERY } from '@/sanity/lib/queries'
import { searchTerm } from '@/lib/search'
import type { ProductCardData } from '@/types'
import ProductCard from '@/components/ProductCard'

export const metadata: Metadata = { title: 'Search', robots: { index: false } }

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams
  const term = searchTerm(q.slice(0, 60))
  const products: ProductCardData[] = term.length ? await client.fetch(SEARCH_QUERY, { term }) : []

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
      <div className="text-center mb-12">
        <p className="text-xs tracking-[0.3em] text-stone-400 uppercase mb-3">Search results</p>
        <h1 className="text-4xl md:text-5xl font-serif mb-3">“{q}”</h1>
        <p className="text-sm text-stone-500">{products.length} {products.length === 1 ? 'piece' : 'pieces'} found</p>
      </div>
      {products.length === 0 ? (
        <div className="text-center text-stone-500 py-10">
          <p className="mb-6">We couldn&apos;t find anything for that. Try a simpler word like “ring” or “anklet”.</p>
          <Link href="/shop" className="bg-stone-900 text-white px-8 py-3 text-xs tracking-[0.2em]">BROWSE ALL JEWELLERY</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-12">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
