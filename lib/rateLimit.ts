import 'server-only'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'

/** The visitor's IP address as Vercel reports it. */
export function clientIp(req: Request) {
  return (
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}

type Counter = { _rev: string; windowStart: string; count: number }

/**
 * Fixed-window limit stored in Sanity, so it holds across all of Vercel's servers.
 * Returns true when the request is allowed. The counter doc id has a dot, so it is private.
 * If the limiter itself fails, the request is allowed (a customer is never blocked by an outage).
 */
export async function rateLimit(bucket: string, key: string, max: number, windowMs: number): Promise<boolean> {
  const id = `rateLimit.${crypto.createHash('sha256').update(`${bucket}|${key}`).digest('hex').slice(0, 32)}`
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const now = Date.now()
      const rec: Counter | null = await writeClient.fetch(`*[_id == $id][0]{_rev, windowStart, count}`, { id })
      const inWindow = rec && now - Date.parse(rec.windowStart) < windowMs
      if (inWindow && rec.count >= max) return false
      if (!rec) {
        await writeClient.create({ _id: id, _type: 'rateLimit', bucket, windowStart: new Date(now).toISOString(), count: 1 })
      } else {
        await writeClient
          .patch(id)
          .ifRevisionId(rec._rev)
          .set(inWindow ? { count: rec.count + 1 } : { windowStart: new Date(now).toISOString(), count: 1 })
          .commit()
      }
      return true
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode
      if (code === 409) continue // someone else counted at the same moment; read again
      console.error('[rateLimit] failed, allowing request', err)
      return true
    }
  }
  return false
}

export const tooMany = (message = 'Too many attempts. Please wait a while and try again.') =>
  Response.json({ error: message }, { status: 429 })
