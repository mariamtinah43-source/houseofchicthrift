import type { Metadata } from 'next'
import { OrderLookup } from '@/components/orders/order-lookup'
import { PageIntro } from '@/components/page-intro'

export const metadata: Metadata = {
  title: 'Track your order',
  description: 'Check the status of your House of Chic Thrift order with your reference and phone number.',
}

export default function OrderStatusPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-12 px-5 py-14 md:px-10 md:py-20">
      <PageIntro eyebrow="Orders" title={<>Track your <em>order</em></>}>
        Enter the reference from your payment page and the phone number you used at checkout.
      </PageIntro>
      <OrderLookup />
    </div>
  )
}
