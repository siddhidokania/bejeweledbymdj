import 'server-only'
import crypto from 'node:crypto'
import { cookies } from 'next/headers'

const COOKIE = 'bj_session'
const MAX_AGE = 60 * 60 * 24 * 30 // 30 days

function secret() {
  const s = process.env.SESSION_SECRET || process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_WRITE_TOKEN
  if (!s) throw new Error('Missing SESSION_SECRET environment variable')
  return s
}

const sign = (data: string) => crypto.createHmac('sha256', secret()).update(data).digest('base64url')

export const emailHash = (email: string) => crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32)

export async function createSession(email: string) {
  const payload = Buffer.from(JSON.stringify({ email: email.toLowerCase(), exp: Date.now() + MAX_AGE * 1000 })).toString('base64url')
  const jar = await cookies()
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete(COOKIE)
}

/** The logged-in customer's email, or null. */
export async function getSessionEmail(): Promise<string | null> {
  const jar = await cookies()
  const raw = jar.get(COOKIE)?.value
  if (!raw) return null
  const [payload, sig] = raw.split('.')
  if (!payload || !sig) return null
  const expected = sign(payload)
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null
  try {
    const { email, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    return typeof email === 'string' && exp > Date.now() ? email : null
  } catch {
    return null
  }
}

export const hashCode = (code: string, email: string) => crypto.createHmac('sha256', secret()).update(`${email}:${code}`).digest('hex')
