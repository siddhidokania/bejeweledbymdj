'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'

export type GalleryImage = { key: string; src: string; thumb: string; zoom: string }

/**
 * Product image carousel: swipe on phones, arrows and thumbnails on desktop,
 * hover-to-zoom, and a full-screen viewer when tapped.
 */
export default function ProductGallery({ images, alt }: { images: GalleryImage[]; alt: string }) {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)

  const go = useCallback(
    (i: number) => {
      const n = images.length
      const next = (i + n) % n
      const el = track.current
      if (el) el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
      setActive(next)
    },
    [images.length],
  )

  // Keep the active dot in sync when the customer swipes.
  function onScroll() {
    const el = track.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== active) setActive(i)
  }

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowRight') setActive((a) => (a + 1) % images.length)
      if (e.key === 'ArrowLeft') setActive((a) => (a - 1 + images.length) % images.length)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [lightbox, images.length])

  if (images.length === 0) {
    return <div className="aspect-[4/5] bg-stone-100 flex items-center justify-center text-stone-300">No image</div>
  }

  const arrow =
    'absolute top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition hover:bg-white'

  return (
    <div className="md:flex md:gap-4">
      {images.length > 1 && (
        <div className="hidden md:flex md:flex-col gap-3 w-20 shrink-0">
          {images.map((img, i) => (
            <button
              key={img.key}
              onClick={() => go(i)}
              className={`relative aspect-[4/5] bg-stone-100 overflow-hidden transition ${i === active ? 'ring-1 ring-stone-900' : 'opacity-60 hover:opacity-100'}`}
              aria-label={`Show image ${i + 1}`}
            >
              <Image src={img.thumb} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="relative group flex-1 min-w-0">
        <div
          ref={track}
          onScroll={onScroll}
          className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <div
              key={img.key}
              className="relative aspect-[4/5] w-full shrink-0 snap-center bg-stone-100 overflow-hidden cursor-zoom-in"
              onClick={() => setLightbox(true)}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
              }}
              onMouseLeave={() => setZoom(null)}
            >
              <Image
                src={img.src}
                alt={`${alt} — image ${i + 1}`}
                fill
                priority={i === 0}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-200"
                style={zoom && i === active ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <button className={`${arrow} left-3`} onClick={() => go(active - 1)} aria-label="Previous image">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path d="M15 19l-7-7 7-7" /></svg>
            </button>
            <button className={`${arrow} right-3`} onClick={() => go(active + 1)} aria-label="Next image">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path d="M9 5l7 7-7 7" /></svg>
            </button>
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
              {images.map((img, i) => (
                <button
                  key={img.key}
                  onClick={() => go(i)}
                  aria-label={`Go to image ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${i === active ? 'w-6 bg-stone-900' : 'w-1.5 bg-stone-900/30'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col" role="dialog" aria-modal="true" aria-label="Image viewer">
          <div className="flex justify-between items-center p-4 text-sm text-stone-500">
            <span>{active + 1} / {images.length}</span>
            <button onClick={() => setLightbox(false)} aria-label="Close" className="p-2">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={images[active].zoom} alt={alt} fill sizes="100vw" className="object-contain" />
            {images.length > 1 && (
              <>
                <button className="absolute left-4 top-1/2 -translate-y-1/2 p-3" onClick={() => setActive((active - 1 + images.length) % images.length)} aria-label="Previous image">
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}><path d="M15 19l-7-7 7-7" /></svg>
                </button>
                <button className="absolute right-4 top-1/2 -translate-y-1/2 p-3" onClick={() => setActive((active + 1) % images.length)} aria-label="Next image">
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
