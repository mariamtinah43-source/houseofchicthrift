import type { Metadata } from 'next'
import { PageIntro } from '@/components/page-intro'
import { whatsappLink } from '@/lib/format'
import { getSettings } from '@/lib/orders'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with House of Chic Thrift on WhatsApp or email.',
}

export default async function ContactPage() {
  const settings = await getSettings()
  const whatsapp = settings?.whatsapp_number

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-12 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow="Say hello" title={<>Get in <em>touch</em></>}>
        Questions about a piece, sizing or your order? We usually reply within a few hours.
      </PageIntro>
      <dl className="flex flex-col">
        {whatsapp && (
          <div className="flex flex-col gap-1 border-b hairline py-6">
            <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">WhatsApp</dt>
            <dd>
              <a href={whatsappLink(whatsapp, 'Hello House of Chic Thrift!')} target="_blank" rel="noreferrer" className="font-serif text-2xl underline-offset-4 hover:underline">
                Chat with us
              </a>
            </dd>
          </div>
        )}
        <div className="flex flex-col gap-1 border-b hairline py-6">
          <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Instagram</dt>
          <dd className="font-serif text-2xl">@houseofchicthrift</dd>
        </div>
        <div className="flex flex-col gap-1 border-b hairline py-6">
          <dt className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Based in</dt>
          <dd className="font-serif text-2xl">Lagos, Nigeria · Delivery nationwide</dd>
        </div>
      </dl>
    </div>
  )
}
