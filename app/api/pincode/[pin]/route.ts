import { NextResponse } from 'next/server'

/** Looks up a PIN code with India Post's free API. Falls back gracefully if it's down. */
export async function GET(_req: Request, { params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params
  if (!/^[1-9]\d{5}$/.test(pin)) return NextResponse.json({ valid: false })
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      next: { revalidate: 60 * 60 * 24 * 30 },
      signal: AbortSignal.timeout(4000),
    })
    const data = await res.json()
    const entry = Array.isArray(data) ? data[0] : null
    if (entry?.Status === 'Success' && entry.PostOffice?.length) {
      const po = entry.PostOffice[0]
      return NextResponse.json({ valid: true, city: po.District, state: po.State })
    }
    if (entry?.Status === 'Error') return NextResponse.json({ valid: false })
  } catch {}
  return NextResponse.json({ valid: null })
}
