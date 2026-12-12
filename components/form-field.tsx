import type { InputHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const inputClass =
  'w-full border-0 border-b hairline bg-transparent px-0 py-2.5 text-base placeholder:text-muted-foreground/60 focus:border-gold focus:ring-0 focus:outline-none aria-[invalid=true]:border-destructive'

export function Field({
  label,
  name,
  error,
  hint,
  className,
  children,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; error?: string; hint?: ReactNode; children?: ReactNode }) {
  const id = `f-${name}`
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
        {label}
      </label>
      {children ?? (
        <input
          id={id}
          name={name}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={inputClass}
          {...props}
        />
      )}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** Hidden from people, tempting for bots. Any value means the submission is rejected. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Company
        <input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  )
}
