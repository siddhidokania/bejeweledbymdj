'use client'

import { useEffect } from 'react'
import { useCart } from '@/lib/cart'

export default function ClearCartOnMount() {
  const { clear, ready } = useCart()
  useEffect(() => {
    if (ready) clear()
  }, [ready, clear])
  return null
}
