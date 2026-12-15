import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'
import { createSession, emailHash, hashCode } from '@/lib/auth'

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { email?: string; code?: string }
  const email = String(b.email ?? '').trim().toLowerCase()
  const code = String(b.code ?? '').replace(/\D/g, '')
  if (!email || code.length !== 6) return NextResponse.json({ error: 'Please enter the 6-digit code.' }, { status: 400 })

  const id = `loginCode.${emailHash(email)}`
  const rec: { _rev: string; codeHash: string; expiresAt: string; attempts?: number } | null = await writeClient.fetch(`*[_id == $id][0]`, { id })
  if (!rec || Date.parse(rec.expiresAt) < Date.now()) {
    return NextResponse.json({ error: 'This code has expired. Please request a new one.' }, { status: 400 })
  }
  if ((rec.attempts ?? 0) >= 5) return NextResponse.json({ error: 'Too many wrong tries. Please request a new code.' }, { status: 429 })

  const expected = hashCode(code, email)
  const match = expected.length === rec.codeHash.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(rec.codeHash))
  if (!match) {
    await writeClient.patch(id).setIfMissing({ attempts: 0 }).inc({ attempts: 1 }).commit()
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
