'use client'

import { useRouter } from 'next/navigation'

export default function LogoutButton() {
  const router = useRouter()
  return (
    <button
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        router.push('/')
        router.refresh()
      }}
      className="underline underline-offset-4 text-stone-500 hover:text-stone-900"
    >
      LOG OUT
    </button>
  )
}
