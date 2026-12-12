import Link from 'next/link'
import { Reveal } from '@/components/motion'

export function StoryTeaser() {
  return (
    <section className="mx-auto flex max-w-4xl flex-col items-center gap-8 px-5 py-24 text-center md:py-36">
      <Reveal>
        <p className="font-serif text-3xl leading-snug font-light text-balance md:text-5xl">
          &ldquo;We believe the most beautiful clothes are the ones that <em>already have a story</em> — and are ready
          for yours.&rdquo;
        </p>
      </Reveal>
      <Reveal delay={150}>
        <Link href="/about" className="border-b border-gold pb-0.5 text-xs tracking-[0.2em] uppercase">
          Our story
        </Link>
      </Reveal>
    </section>
  )
}
