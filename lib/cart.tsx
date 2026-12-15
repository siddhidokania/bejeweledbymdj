'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { CartItem } from '@/types'
import { MAX_PER_ITEM } from '@/lib/format'

const STORAGE_KEY = 'bejeweled-cart-v2'

type CartContextValue = {
  items: CartItem[]
  count: number
  subtotal: number
  ready: boolean
  add: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void
  setQuantity: (key: string, quantity: number) => void
  remove: (key: string) => void
  /** Updates the stock limits after the server reports a change. */
  setLimits: (limits: Record<string, number>) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved cart once on mount
      if (saved) setItems(JSON.parse(saved))
    } catch {}
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items, ready])

  const add = useCallback<CartContextValue['add']>((item, quantity = 1) => {
    setItems((prev) => {
      const limit = Math.min(item.maxQuantity, MAX_PER_ITEM)
      const existing = prev.find((i) => i.key === item.key)
      if (existing) {
        return prev.map((i) =>
          i.key === item.key
            ? { ...i, ...item, quantity: Math.min(i.quantity + quantity, limit) }
            : i,
        )
      }
      return [...prev, { ...item, quantity: Math.min(quantity, limit) }]
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((i) =>
          i.key === key
            ? { ...i, quantity: Math.max(0, Math.min(quantity, i.maxQuantity, MAX_PER_ITEM)) }
            : i,
        )
        .filter((i) => i.quantity > 0),
    )
  }, [])

  const remove = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key))
  }, [])

  const setLimits = useCallback((limits: Record<string, number>) => {
    setItems((prev) =>
      prev.map((i) => (i.key in limits ? { ...i, maxQuantity: limits[i.key], quantity: Math.min(i.quantity, Math.max(limits[i.key], 0)) } : i)),
    )
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.quantity * i.price, 0),
      add,
      setQuantity,
      remove,
      clear,
      setLimits,
    }),
    [items, ready, add, setQuantity, remove, clear, setLimits],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
