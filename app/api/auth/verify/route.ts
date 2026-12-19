import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'
import { createSession, emailHash, hashCode } from '@/lib/auth'
import { clientIp, rateLimit, tooMany } from '@/lib/rateLimit'

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { email?: string; code?: string }
  const email = String(b.email ?? '').trim().toLowerCase()
  const code = String(b.code ?? '').replace(/\D/g, '')
  if (!email || code.length !== 6) return NextResponse.json({ error: 'Please enter the 6-digit code.' }, { status: 400 })

  if (!(await rateLimit('login-verify', clientIp(req), 30, 60 * 60_000))) return tooMany()

  const id = `loginCode.${emailHash(email)}`
  const rec: { _rev: string; codeHash: string; expiresAt: string; attempts?: number } | null = await writeClient.fetch(`*[_id == $id][0]`, { id })
  if (!rec || Date.parse(rec.expiresAt) < Date.now()) {
    return NextResponse.json({ error: 'This code has expired. Please request a new one.' }, { status: 400 })
  }
  if ((rec.attempts ?? 0) >= 5) return NextResponse.json({ error: 'Too many wrong tries. Please request a new code.' }, { status: 429 })

  // Count the try before checking it, tied to the revision we read. Guesses sent at the same
  // moment conflict here instead of all slipping past the 5-try limit.
  try {
    await writeClient.patch(id).ifRevisionId(rec._rev).set({ attempts: (rec.attempts ?? 0) + 1 }).commit()
  } catch {
    return NextResponse.json({ error: 'Please try again in a moment.' }, { status: 429 })
  }

  const expected = hashCode(code, email)
  const match = expected.length === rec.codeHash.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(rec.codeHash))
  if (!match) {
    return NextResponse.json({ error: 'That code is not right. Please check and try again.' }, { status: 400 })
  }

  // Codes work once.
  await writeClient.patch(id).set({ expiresAt: new Date(0).toISOString() }).commit()
  await writeClient.createIfNotExists({
    _id: `customer.${emailHash(email)}`,
    _type: 'customer',
    email,
    createdAt: new Date().toISOString(),
  })
  await createSession(email)
  return NextResponse.json({ ok: true })
}
