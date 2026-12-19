import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'
import { emailHash, hashCode } from '@/lib/auth'
import { sendLoginCode } from '@/lib/email'
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'

const WINDOW_MS = 60 * 60 * 1000
const MAX_PER_WINDOW = 5

export async function POST(req: Request) {
  const { email: raw } = (await req.json().catch(() => ({}))) as { email?: string }
  const email = String(raw ?? '').trim().toLowerCase().slice(0, 200)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 })

  if (!(await rateLimit('login-code', clientIp(req), 10, 60 * 60_000))) return tooMany()

  const id = `loginCode.${emailHash(email)}`
  const existing: { windowStart?: string; sentCount?: number } | null = await writeClient.fetch(`*[_id == $id][0]{windowStart, sentCount}`, { id })
  const now = Date.now()
  const inWindow = existing?.windowStart && now - Date.parse(existing.windowStart) < WINDOW_MS
  const sentCount = inWindow ? (existing?.sentCount ?? 0) : 0
  if (sentCount >= MAX_PER_WINDOW) {
    return NextResponse.json({ error: 'Too many codes requested. Please try again in an hour.' }, { status: 429 })
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
  await writeClient.createOrReplace({
    _id: id,
    _type: 'loginCode',
    codeHash: hashCode(code, email),
    expiresAt: new Date(now + 10 * 60 * 1000).toISOString(),
    attempts: 0,
    sentCount: sentCount + 1,
    windowStart: inWindow ? existing!.windowStart : new Date(now).toISOString(),
  })
  const ok = await sendLoginCode(email, code)
  if (!ok) return NextResponse.json({ error: 'We could not send the email right now. Please try again shortly.' }, { status: 502 })
  return NextResponse.json({ ok: true })
}
