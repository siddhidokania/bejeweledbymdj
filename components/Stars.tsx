export default function Stars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100))
  const cls = size === 'md' ? 'text-base' : 'text-xs'
  return (
    <span className={`relative inline-block leading-none tracking-[0.1em] ${cls}`} aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      <span className="text-stone-300">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-amber-600" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  )
}
