const ITEMS = ['925 Sterling Silver', 'Handcrafted in India', 'Cash on Delivery', 'Easy Returns', 'Gift Wrapping', 'Hallmark Quality']

export default function Marquee() {
  const row = [...ITEMS, ...ITEMS]
  return (
    <div className="border-y border-stone-200 bg-ivory overflow-hidden py-4" aria-label={ITEMS.join(', ')}>
      <div className="flex w-max animate-marquee" aria-hidden>
        {[...row, ...row].map((t, i) => (
          <span key={i} className="mx-8 text-[11px] tracking-[0.35em] uppercase text-stone-500 whitespace-nowrap">
            {t} <span className="ml-16 text-champagne">✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}
