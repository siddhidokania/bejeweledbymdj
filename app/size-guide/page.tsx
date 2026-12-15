import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Size Guide', description: 'Find your ring, bangle, chain and anklet size.' }

const RINGS = [
  ['6', '14.9', '46.8'], ['7', '15.3', '48.0'], ['8', '15.6', '49.0'], ['9', '16.0', '50.3'], ['10', '16.3', '51.2'],
  ['11', '16.6', '52.1'], ['12', '17.0', '53.4'], ['13', '17.3', '54.3'], ['14', '17.6', '55.3'], ['15', '18.0', '56.5'],
  ['16', '18.3', '57.5'], ['17', '18.6', '58.4'], ['18', '19.0', '59.7'], ['19', '19.3', '60.6'], ['20', '19.6', '61.6'],
  ['21', '20.0', '62.8'], ['22', '20.3', '63.8'], ['23', '20.6', '64.7'], ['24', '21.0', '66.0'],
]
const BANGLES = [
  ['2.2', '54', '2⅛"'], ['2.4', '57', '2¼"'], ['2.6', '60', '2⅜"'], ['2.8', '64', '2½"'], ['2.10', '67', '2⅝"'],
]

export default function SizeGuidePage() {
  const th = 'text-left font-normal text-xs tracking-[0.15em] text-stone-400 py-3 pr-6'
  const td = 'py-2.5 pr-6 border-t border-stone-100'
  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="text-4xl md:text-5xl font-serif text-center mb-4">Size Guide</h1>
      <p className="text-center text-stone-500 mb-14">Not sure? Message us on WhatsApp and we&apos;ll help you pick.</p>

      <section className="mb-16">
        <h2 className="font-serif text-3xl mb-4">Rings</h2>
        <ol className="list-decimal pl-5 text-sm text-stone-600 space-y-1 mb-6">
          <li>Take a ring that fits the finger you want to wear it on.</li>
          <li>Measure the inside diameter in millimetres, edge to edge.</li>
          <li>Find the closest diameter below. Between two sizes? Choose the larger one.</li>
        </ol>
        <p className="text-sm text-stone-600 mb-6">
          No ring? Wrap a thin strip of paper around your finger, mark where it overlaps, and measure the length — that&apos;s the circumference.
        </p>
        <table className="w-full text-sm">
          <thead><tr><th className={th}>INDIAN SIZE</th><th className={th}>DIAMETER (MM)</th><th className={th}>CIRCUMFERENCE (MM)</th></tr></thead>
          <tbody>{RINGS.map(([s, d, c]) => <tr key={s}><td className={td}>{s}</td><td className={td}>{d}</td><td className={td}>{c}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="mb-16">
        <h2 className="font-serif text-3xl mb-4">Bangles &amp; Kadas</h2>
        <p className="text-sm text-stone-600 mb-6">Bring your thumb and little finger together and measure across the widest part of your hand.</p>
        <table className="w-full text-sm">
          <thead><tr><th className={th}>SIZE</th><th className={th}>INNER DIAMETER (MM)</th><th className={th}>INCHES</th></tr></thead>
          <tbody>{BANGLES.map(([s, d, i]) => <tr key={s}><td className={td}>{s}</td><td className={td}>{d}</td><td className={td}>{i}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="grid sm:grid-cols-2 gap-10">
        <div>
          <h2 className="font-serif text-3xl mb-4">Chains</h2>
          <ul className="text-sm text-stone-600 space-y-2">
            <li><b className="font-medium text-stone-900">16&quot;</b> — sits at the base of the neck</li>
            <li><b className="font-medium text-stone-900">18&quot;</b> — falls on the collarbone, the most popular</li>
            <li><b className="font-medium text-stone-900">20&quot;</b> — a little below the collarbone</li>
            <li><b className="font-medium text-stone-900">22–24&quot;</b> — at or above the neckline; common for men</li>
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-3xl mb-4">Anklets &amp; Bracelets</h2>
          <p className="text-sm text-stone-600">
            Measure around your ankle or wrist with a soft tape and add 1–2 cm for a comfortable fit. Most of our anklets and bracelets
            have an adjustable extender.
          </p>
        </div>
      </section>
    </div>
  )
}
