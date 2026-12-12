const PHRASES = ['One of a kind', 'Hand-picked', 'Gently worn', 'Delivered across Nigeria', 'When it’s gone, it’s gone']

export function Marquee() {
  const row = [...PHRASES, ...PHRASES]
  return (
    <div className="group overflow-hidden border-y hairline bg-secondary py-4" aria-label={PHRASES.join(', ')}>
      <div className="animate-marquee flex w-max group-hover:[animation-play-state:paused]" aria-hidden="true">
        {[...row, ...row].map((phrase, i) => (
          <span key={i} className="flex items-center gap-8 pr-8 font-serif text-2xl font-light italic whitespace-nowrap">
            {phrase}
            <span className="size-1.5 rounded-full bg-gold" />
          </span>
        ))}
      </div>
    </div>
  )
}
