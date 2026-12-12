import type { Metadata } from 'next'
import Image from 'next/image'
import { Reveal } from '@/components/motion'
import { PageIntro } from '@/components/page-intro'

export const metadata: Metadata = {
  title: 'About',
  description: 'House of Chic Thrift curates pre-loved, one-of-a-kind clothing from Lagos.',
}

export default function AboutPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-16 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow="Our story" title={<>Clothes with <em>a past</em></>} />
      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <Reveal className="relative aspect-[4/5] overflow-hidden bg-secondary">
          <Image src="/demo/camel-coat.png" alt="A camel wool coat from the House of Chic Thrift rail" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </Reveal>
        <div className="flex flex-col gap-6 text-pretty leading-relaxed md:pt-10">
          <p className="font-serif text-2xl font-light">
            House of Chic Thrift began with a simple belief: beautiful clothes deserve more than one life.
          </p>
          <p className="text-muted-foreground">
            We search markets, closets and collections for pieces with great fabric, careful construction and quiet character. Each one
            is cleaned, checked and photographed honestly before it reaches the rail.
          </p>
          <p className="text-muted-foreground">
            Because everything is one of a kind, there is only ever one of each piece. When it finds its new home, it&apos;s gone —
            which is exactly what makes it special.
          </p>
          <p className="text-muted-foreground">Thank you for choosing slower, kinder fashion.</p>
        </div>
      </div>
    </div>
  )
}
