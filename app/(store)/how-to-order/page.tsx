import type { Metadata } from 'next'
import Link from 'next/link'
import { ORDER_STEPS } from '@/components/home/steps'
import { Reveal } from '@/components/motion'
import { PageIntro } from '@/components/page-intro'

export const metadata: Metadata = {
  title: 'How to order',
  description: 'Reserve your pieces, pay by bank transfer, upload your receipt — here is how ordering works.',
}

const FAQ = [
  ['How long is a piece held for me?', 'Your pieces are reserved for a short window after checkout. The exact time is shown on your payment page with a live countdown. If the window passes, the pieces go back on the rail.'],
  ['What should I write as the narration?', 'Use your order reference (for example HCT-AB12CD) as the transfer narration so we can match your payment quickly.'],
  ['When will my order ship?', 'Once we verify your receipt, we wrap your pieces and send them out or arrange pickup. You can track progress on the Track order page.'],
  ['Can I return a piece?', 'Because every piece is one of a kind and pre-loved, all sales are final. Each listing describes condition honestly — ask us on WhatsApp if you want more photos.'],
]

export default function HowToOrderPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-16 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow="Ordering" title={<>How to <em>order</em></>}>
        Simple, personal and secure — no card details needed.
      </PageIntro>

      <ol className="flex flex-col">
        {ORDER_STEPS.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 90} className="grid gap-2 border-b hairline py-8 transition-colors duration-300 hover:border-gold md:grid-cols-[8rem_1fr]">
            <span className="font-serif text-lg text-gold italic">Step {i + 1}</span>
            <div className="flex flex-col gap-2">
              <h2 className="font-serif text-3xl font-light">{step.title}</h2>
              <p className="text-pretty text-muted-foreground">{step.body}</p>
            </div>
          </Reveal>
        ))}
      </ol>

      <section className="flex flex-col gap-6">
        <h2 className="font-serif text-4xl font-light">Questions</h2>
        <div className="flex flex-col">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b hairline py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl transition-colors hover:text-gold">
                {q}
                <span aria-hidden="true" className="text-gold transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="animate-fade-in pt-3 text-pretty text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <Link href="/shop" className="self-start bg-primary px-8 py-4 text-sm tracking-[0.2em] text-primary-foreground uppercase">
        Start browsing
      </Link>
    </div>
  )
}
