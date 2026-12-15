import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-32 text-center">
      <h1 className="text-5xl font-serif mb-4">Page not found</h1>
      <p className="text-gray-500 mb-8">This page or piece doesn&apos;t exist any more.</p>
      <Link href="/shop" className="bg-gray-900 text-white px-8 py-3 text-sm tracking-widest">BROWSE THE SHOP</Link>
    </div>
  )
}
