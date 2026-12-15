import { client } from '@/sanity/lib/client'
import { SETTINGS_QUERY } from '@/sanity/lib/queries'
import type { SiteSettings } from '@/types'

export async function getSettings(): Promise<SiteSettings> {
  try {
    return ((await client.fetch(SETTINGS_QUERY, {}, { next: { revalidate: 60 } })) as SiteSettings | null) ?? {}
  } catch {
    return {}
  }
}
