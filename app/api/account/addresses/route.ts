import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { writeClient } from '@/sanity/lib/writeClient'
import { emailHash, getSessionEmail } from '@/lib/auth'

const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Save (POST) or delete (DELETE ?key=) an address for the logged-in customer. */
export async function POST(req: Request) {
  const email = await getSessionEmail()
  if (!email) return NextResponse.json({ error: 'Please log in.' }, { status: 401 })
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const address = {
    _key: crypto.randomBytes(6).toString('hex'),
    name: s(b.name, 100),
    phone: s(b.phone, 20),
    line1: s(b.line1),
    line2: s(b.line2) || undefined,
    city: s(b.city, 80),
    state: s(b.state, 80),
    pincode: s(b.pincode, 10),
  }
  if (!address.name || !address.line1 || !address.city || !address.state || !/^[1-9]\d{5}$/.test(address.pincode)) {
    return NextResponse.json({ error: 'Please fill in the full address.' }, { status: 400 })
  }
  const id = `customer.${emailHash(email)}`
  // Skip exact duplicates.
  const existing: { line1: string; pincode: string }[] = (await writeClient.fetch(`*[_id == $id][0].addresses`, { id })) ?? []
  if (existing.some((a) => a.line1 === address.line1 && a.pincode === address.pincode)) return NextResponse.json({ ok: true })
  await writeClient
    .patch(id)
    .setIfMissing({ addresses: [] })
    .append('addresses', [address])
    .set(b.saveName ? { name: address.name, phone: address.phone } : {})
    .commit()
  return NextResponse.json({ ok: true, address })
}

export async function DELETE(req: Request) {
  const email = await getSessionEmail()
  if (!email) return NextResponse.json({ error: 'Please log in.' }, { status: 401 })
  const key = new URL(req.url).searchParams.get('key')
  if (!key) return NextResponse.json({ error: 'Missing address' }, { status: 400 })
  await writeClient.patch(`customer.${emailHash(email)}`).unset([`addresses[_key=="${key.replace(/[^a-f0-9]/g, '')}"]`]).commit()
  return NextResponse.json({ ok: true })
}
