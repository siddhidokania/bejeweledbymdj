'use client'

import { useState } from 'react'
import { useClient, type DocumentActionComponent } from 'sanity'
import { apiVersion } from '../env'

type OrderDoc = {
  _id: string
  status?: string
  stockReserved?: boolean
  orderNumber?: string
  couponId?: string
  items?: { product?: { _ref: string }; sizeKey?: string; quantity?: number }[]
}

/** "Cancel order & restock": marks the order cancelled and puts its pieces back into stock. */
export const CancelOrderAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion })
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const doc = (props.published ?? props.draft) as OrderDoc | null

  if (!doc || doc.status === 'cancelled') return null

  const publishedId = props.id.replace(/^drafts\./, '')

  async function run() {
    if (!doc) return
    setBusy(true)
    try {
      const tx = client.transaction()
      if (doc.stockReserved) {
        const ids = [...new Set((doc.items ?? []).map((i) => i.product?._ref).filter(Boolean))] as string[]
        const drafts: { _id: string; keys?: string[] }[] = ids.length
          ? await client.fetch('*[_id in $ids]{_id, "keys": sizes[]._key}', { ids: ids.map((id) => `drafts.${id}`) })
          : []
        for (const item of doc.items ?? []) {
          const ref = item.product?._ref
          if (!ref || !item.quantity) continue
          const path = item.sizeKey ? `sizes[_key=="${item.sizeKey}"].stock` : 'stock'
          tx.patch(client.patch(ref).inc({ [path]: item.quantity }))
          const draft = drafts.find((d) => d._id === `drafts.${ref}`)
          if (draft && (!item.sizeKey || draft.keys?.includes(item.sizeKey))) {
            tx.patch(client.patch(`drafts.${ref}`).inc({ [path]: item.quantity }))
          }
        }
        if (doc.couponId) tx.patch(client.patch(doc.couponId).dec({ timesUsed: 1 }))
      }
      tx.patch(client.patch(publishedId).set({ status: 'cancelled', stockReserved: false }))
      if (props.draft) tx.patch(client.patch(props.draft._id).set({ status: 'cancelled', stockReserved: false }))
      await tx.commit({ autoGenerateArrayKeys: true })
    } finally {
      setBusy(false)
      setConfirming(false)
      props.onComplete()
    }
  }

  return {
    label: busy ? 'Cancelling…' : 'Cancel order & restock',
    tone: 'critical',
    disabled: busy,
    onHandle: () => setConfirming(true),
    dialog: confirming && {
      type: 'confirm',
      tone: 'critical',
      message: doc.stockReserved
        ? `Cancel ${doc.orderNumber ?? 'this order'} and add its pieces back to stock? Refund any online payment from the Razorpay dashboard.`
        : `Cancel ${doc.orderNumber ?? 'this order'}?`,
      onCancel: () => setConfirming(false),
      onConfirm: run,
    },
  }
}
