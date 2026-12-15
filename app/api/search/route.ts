import { NextResponse } from 'next/server'
import { client } from '@/sanity/lib/client'
import { SEARCH_QUERY } from '@/sanity/lib/queries'
import { urlFor } from '@/sanity/lib/image'
import type { ProductCardData } from '@/types'
import { searchTerm } from '@/lib/search'

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q')?.slice(0, 60) ?? ''
  const term = searchTerm(q)
  if (term.length === 0) return NextResponse.json([])
  const products: ProductCardData[] = await client.fetch(SEARCH_QUERY, { term })
  return NextResponse.json(
    products.slice(0, 8).map((p) => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      image: p.image ? urlFor(p.image).width(128).height(160).fit('crop').auto('format').url() : undefined,
    })),
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } },
  )
}
