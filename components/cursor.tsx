'use client'

import { useEffect, useRef } from 'react'

export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    if (!finePointer.matches) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dot = dotRef.current
    const ring = ringRef.current
    if (!dot || !ring) return

    document.documentElement.classList.add('has-custom-cursor')
    let x = -100
    let y = -100
    let rx = -100
    let ry = -100
    let frame = 0

    const onMove = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      dot.style.opacity = '1'
      ring.style.opacity = '1'
      const interactive = (e.target as Element | null)?.closest('a, button, [role="button"], label, select')
      ring.style.width = ring.style.height = interactive ? '44px' : '28px'
    }
    const onLeave = () => {
      dot.style.opacity = '0'
      ring.style.opacity = '0'
    }
    const tick = () => {
      rx += (x - rx) * (reducedMotion ? 1 : 0.18)
      ry += (y - ry) * (reducedMotion ? 1 : 0.18)
      dot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`
      frame = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove)
    document.addEventListener('pointerleave', onLeave)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.documentElement.classList.remove('has-custom-cursor')
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] hidden md:block">
      <div
        ref={ringRef}
        className="absolute top-0 left-0 size-7 rounded-full border border-gold opacity-0 transition-[width,height,opacity] duration-300"
      />
      <div ref={dotRef} className="absolute top-0 left-0 size-1.5 rounded-full bg-foreground opacity-0" />
    </div>
  )
}
