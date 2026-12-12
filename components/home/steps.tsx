import { Reveal } from '@/components/motion'

export const ORDER_STEPS = [
  {
    title: 'Reserve',
    body: 'Add your pieces to the bag and check out. They are held just for you while you pay.',
  },
  {
    title: 'Transfer',
    body: 'Pay by bank transfer using your order reference as the narration, then upload your receipt.',
  },
  {
    title: 'Receive',
    body: 'We verify your payment, wrap your pieces with care, and deliver or arrange pickup.',
  },
]

export function Steps() {
  return (
    <section className="border-y hairline bg-secondary/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-5 py-20 md:px-10 md:py-28">
        <h2 className="font-serif text-4xl font-light text-balance md:text-6xl">
          Ordering, <em>in three steps</em>
        </h2>
        <ol className="grid gap-10 md:grid-cols-3 md:gap-0">
          {ORDER_STEPS.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 120} className="flex flex-col gap-3 border-t hairline pt-6 transition-colors duration-300 hover:border-gold md:border-t-0 md:border-l md:px-8 md:pt-0">
              <span className="font-serif text-lg text-gold italic">Step {i + 1}</span>
              <h3 className="font-serif text-3xl font-light">{step.title}</h3>
              <p className="text-pretty text-muted-foreground">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
