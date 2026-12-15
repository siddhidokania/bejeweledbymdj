'use client'

import { useRouter } from 'next/navigation'

export type SavedAddress = { _key: string; name: string; phone?: string; line1: string; line2?: string; city: string; state: string; pincode: string }

export default function AccountAddresses({ addresses }: { addresses: SavedAddress[] }) {
  const router = useRouter()
  if (addresses.length === 0) {
    return <p className="text-sm text-stone-500">Addresses you use at checkout are saved here for next time.</p>
  }
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {addresses.map((a) => (
        <div key={a._key} className="border border-stone-200 p-5 text-sm leading-relaxed">
          <p className="font-medium">{a.name}</p>
          <p className="text-stone-600">
            {a.line1}
            {a.line2 ? `, ${a.line2}` : ''}
            <br />
            {a.city}, {a.state} {a.pincode}
            {a.phone && (
              <>
                <br />
                {a.phone}
              </>
            )}
          </p>
          <button
            onClick={async () => {
              await fetch(`/api/account/addresses?key=${a._key}`, { method: 'DELETE' })
              router.refresh()
            }}
            className="mt-3 text-xs text-stone-400 underline underline-offset-4 hover:text-stone-900"
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  )
}
