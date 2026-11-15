import { SiteFooter } from '@/components/site/SiteFooter'
import { HalfScreenModal } from '@/components/site/HalfScreenModal'
import { JsonLd } from '@/components/site/JsonLd'
import { SiteHeader } from '@/components/site/SiteHeader'
import { WhatsappChatBox } from '@/components/site/WhatsappChatBox'
import { CookieConsent } from '@/components/site/CookieConsent'
import { HalfScreenModalProvider } from '@/context/HalfScreenModalContext'
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo'
import type { ReactNode } from 'react'

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <HalfScreenModalProvider>
      <div className='site-shell min-h-screen text-gray-900'>
        <SiteHeader />
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        <main>{children}</main>
        <SiteFooter />
        <WhatsappChatBox />
        <CookieConsent />
        <HalfScreenModal />
      </div>
    </HalfScreenModalProvider>
  )
}
