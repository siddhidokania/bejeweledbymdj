'use client'

import { usePathname } from 'next/navigation'

/** Shows the shop's header and footer everywhere except the admin panel at /studio. */
export default function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode
  footer: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  if (pathname?.startsWith('/studio')) return <>{children}</>
  return (
    <>
      {header}
      <main className="min-h-[70vh]">{children}</main>
      {footer}
    </>
  )
}
