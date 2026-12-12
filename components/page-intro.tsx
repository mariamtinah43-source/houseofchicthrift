import type { ReactNode } from 'react'

export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="animate-page-in flex flex-col gap-4 border-b hairline pb-10">
      {eyebrow && <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">{eyebrow}</p>}
      <h1 className="font-serif text-5xl leading-none font-light text-balance md:text-7xl">{title}</h1>
      {children && <div className="max-w-xl text-pretty text-muted-foreground">{children}</div>}
    </div>
  )
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'error' }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'border-l-2 border-destructive bg-secondary/50 px-4 py-3 text-sm text-destructive'
          : 'border-y hairline px-4 py-3 text-sm text-muted-foreground'
      }
    >
      {children}
    </div>
  )
}
