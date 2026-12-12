import { BagDrawer } from '@/components/bag/bag-drawer'
import { BagProvider } from '@/components/bag/bag-provider'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <BagProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-background focus:p-3">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="min-h-[70svh]">
        {children}
      </main>
      <SiteFooter />
      <BagDrawer />
    </BagProvider>
  )
}
