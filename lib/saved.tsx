'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { SavedProduct } from '@/types'

const WISHLIST_KEY = 'bejeweled-wishlist-v1'
const RECENT_KEY = 'bejeweled-recent-v1'
const MAX_RECENT = 12

type SavedContextValue = {
  wishlist: SavedProduct[]
  recent: SavedProduct[]
  ready: boolean
  isWished: (productId: string) => boolean
  toggleWish: (p: SavedProduct) => void
  addRecent: (p: SavedProduct) => void
}

const SavedContext = createContext<SavedContextValue | null>(null)

function load(key: string): SavedProduct[] {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
  } catch {
    return []
  }
}

/** Wishlist and recently viewed, saved in the customer's browser. */
export function SavedProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<SavedProduct[]>([])
  const [recent, setRecent] = useState<SavedProduct[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved lists once on mount
    setWishlist(load(WISHLIST_KEY))
    setRecent(load(RECENT_KEY))
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist))
  }, [wishlist, ready])
  useEffect(() => {
    if (ready) localStorage.setItem(RECENT_KEY, JSON.stringify(recent))
  }, [recent, ready])

  const isWished = useCallback((id: string) => wishlist.some((w) => w.productId === id), [wishlist])
  const toggleWish = useCallback((p: SavedProduct) => {
    setWishlist((prev) => (prev.some((w) => w.productId === p.productId) ? prev.filter((w) => w.productId !== p.productId) : [p, ...prev]))
  }, [])
  const addRecent = useCallback((p: SavedProduct) => {
    setRecent((prev) => [p, ...prev.filter((r) => r.productId !== p.productId)].slice(0, MAX_RECENT))
  }, [])

  const value = useMemo(
    () => ({ wishlist, recent, ready, isWished, toggleWish, addRecent }),
    [wishlist, recent, ready, isWished, toggleWish, addRecent],
  )
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>
}

export function useSaved() {
  const ctx = useContext(SavedContext)
  if (!ctx) throw new Error('useSaved must be used inside <SavedProvider>')
  return ctx
}
