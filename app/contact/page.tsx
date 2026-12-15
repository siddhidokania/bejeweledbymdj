import type { Metadata } from 'next'
import { getSettings } from '@/lib/settings'

export const metadata: Metadata = { title: 'Contact', description: 'Get in touch with BeJeweled.' }
export const revalidate = 60

export default async function ContactPage() {
  const s = await getSettings()
  const whatsapp = s.phone?.replace(/\D/g, '')
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="text-xs tracking-[0.3em] text-gray-400 uppercase mb-4">We&apos;d love to hear from you</p>
      <h1 className="text-5xl font-serif mb-8">Contact Us</h1>
      <p className="text-gray-600 mb-10 leading-relaxed">
        Questions about a piece, an order or a custom request? Reach out and we&apos;ll get back to you within a day.
      </p>
      <div className="space-y-4 text-gray-800">
        {s.contactEmail && <p>Email: <a className="underline underline-offset-4" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></p>}
        {s.phone && <p>Phone: <a className="underline underline-offset-4" href={`tel:${s.phone}`}>{s.phone}</a></p>}
        {whatsapp && (
          <p>
            <a className="underline underline-offset-4" href={`https://wa.me/${whatsapp.length === 10 ? '91' + whatsapp : whatsapp}`} target="_blank" rel="noopener noreferrer">
              Message us on WhatsApp
            </a>
          </p>
        )}
        {s.instagram && (
          <p>Instagram: <a className="underline underline-offset-4" href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noopener noreferrer">@{s.instagram}</a></p>
        )}
        {s.address && <p className="whitespace-pre-line text-gray-500 text-sm pt-4">{s.address}</p>}
        {!s.contactEmail && !s.phone && !s.instagram && (
          <p className="text-gray-400 text-sm">Contact details coming soon.</p>
        )}
      </div>
    </div>
  )
}
