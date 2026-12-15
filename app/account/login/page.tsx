import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getSessionEmail } from '@/lib/auth'
import LoginForm from '@/components/LoginForm'

export const metadata: Metadata = { title: 'Log in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const safeNext = next?.startsWith('/') && !next.startsWith('//') ? next : '/account'
  if (await getSessionEmail()) redirect(safeNext)
  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <p className="text-xs tracking-[0.3em] text-stone-400 uppercase mb-3 text-center">Welcome</p>
      <h1 className="text-4xl md:text-5xl font-serif mb-4 text-center">Log in or sign up</h1>
      <p className="text-sm text-stone-500 text-center mb-10">No password needed. We&apos;ll email you a 6-digit code.</p>
      <LoginForm next={safeNext} />
    </div>
  )
}
