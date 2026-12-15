export default function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-stone-200">
      <summary className="flex justify-between items-center py-4 cursor-pointer list-none text-xs tracking-[0.2em] uppercase text-stone-700 [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-lg text-stone-400 transition group-open:rotate-45">+</span>
      </summary>
      <div className="pb-5 text-sm text-stone-600 leading-relaxed">{children}</div>
    </details>
  )
}
