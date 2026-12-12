import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { SplitWords } from '@/components/motion'

export function Hero() {
  return (
    <section className="relative isolate flex h-[calc(100svh-4rem)] min-h-[540px] items-end overflow-hidden md:h-[calc(100svh-5rem)] md:items-center">
      <Image
        src="/hero-bag.jpg"
        alt="House of Chic Thrift signature blush bag surrounded by roses"
        fill
        priority
        sizes="100vw"
        className="animate-hero-zoom -z-20 object-cover object-center md:object-[78%_center]"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/75 to-background/15 md:bg-gradient-to-r md:from-background/95 md:via-background/65 md:to-transparent" />
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 pt-8 pb-12 sm:gap-6 sm:pb-16 md:px-10 md:py-0">
        <p className="animate-fade-in text-[11px] tracking-[0.28em] uppercase sm:text-xs sm:tracking-[0.3em]">
          One of one · Pre-loved · Lagos
        </p>
        <h1 className="max-w-2xl font-serif text-5xl leading-[0.95] font-light text-balance sm:text-6xl md:text-8xl">
          <SplitWords text="Pieces with a past," delay={160} />{' '}
          <em>
            <SplitWords text="chosen for your future." delay={580} />
          </em>
        </h1>
        <p className="max-w-md text-sm text-pretty text-muted-foreground animate-fade-in [animation-delay:1s] sm:text-base">
          Every garment is hand-picked and there is only ever one. Reserve it, pay by transfer, and it&apos;s yours.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-1 animate-fade-in [animation-delay:1.2s] sm:gap-6">
          <Link
            href="/shop"
            className="group inline-flex min-h-[48px] items-center gap-2.5 bg-primary px-7 py-3.5 text-xs tracking-[0.2em] text-primary-foreground uppercase hover:-translate-y-0.5 hover:shadow-md sm:px-8 sm:py-4 sm:text-sm"
          >
            Shop the rail
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            href="/how-to-order"
            className="inline-flex min-h-[44px] items-center border-b border-gold pb-0.5 text-xs tracking-[0.2em] uppercase hover:text-gold sm:text-sm"
          >
            How it works
          </Link>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="animate-float-cue pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-[10px] tracking-[0.25em] text-muted-foreground uppercase md:flex"
      >
        <span>Scroll</span>
        <ChevronDown className="size-3.5 text-gold" />
      </div>
    </section>
  )
}
