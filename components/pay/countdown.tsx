'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')

export function Countdown({ expiresAt }: { expiresAt: string }) {
  const router = useRouter()
  const target = new Date(expiresAt).getTime()
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const remaining = now === null ? null : Math.max(0, target - now)

  useEffect(() => {
    if (remaining === 0) {
      const id = setTimeout(() => router.refresh(), 1500)
      return () => clearTimeout(id)
    }
  }, [remaining, router])

  const minutes = remaining === null ? null : Math.floor(remaining / 60000)
  const seconds = remaining === null ? null : Math.floor((remaining % 60000) / 1000)

  return (
    <div className="flex items-baseline justify-between gap-4 border-y border-gold py-4">
      <span className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Reserved for</span>
      <span className="font-serif text-3xl tabular-nums" role="timer" aria-live="off">
        {remaining === null ? '--:--' : remaining === 0 ? 'Time is up' : `${pad(minutes!)}:${pad(seconds!)}`}
      </span>
    </div>
  )
}
