import type { MetadataRoute } from 'next'
import { client } from '@/sanity/lib/client'
import { ALL_SLUGS_QUERY } from '@/sanity/lib/queries'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const products: { slug: string; _updatedAt: string }[] = await client.fetch(ALL_SLUGS_QUERY)
  const pages = ['', '/shop', '/about', '/contact', '/policies/shipping-returns', '/policies/privacy', '/policies/terms']
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p._updatedAt })),
  ]
}
