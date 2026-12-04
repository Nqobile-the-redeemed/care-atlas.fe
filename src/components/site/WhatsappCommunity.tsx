'use client'

import { useEffect, useState } from 'react'
import { SiteIcon } from './SiteIcon'
import { apiRequest } from '@/lib/api/client'
import { businessWhatsappUrl } from '@/lib/businessContact'

type Links = { channelUrl: string | null; configured: boolean }
export function WhatsappCommunity() {
  const [links, setLinks] = useState<Links>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    void apiRequest<Links>('/v1/public/whatsapp-community', { cache: 'no-store' })
      .then(r => {
        if (active) setLinks(r.data)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])
  const button =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-100'
  return (
    <div className='space-y-6'>
      <section className='border-b border-gray-200 pb-6'>
        <h2 className='text-xl font-semibold'>Announcements and tender updates</h2>
        <p className='mt-3 text-gray-600'>
          Follow our WhatsApp channel for Care Atlas announcements and tender updates. This is separate from
          personalised email or WhatsApp alerts.
        </p>
        <div className='mt-4'>
          {links?.channelUrl ? (
            <a className={button} href={links.channelUrl} target='_blank' rel='noopener noreferrer'>
              <SiteIcon name='whatsapp' className='h-4 w-4' /> Join WhatsApp channel
            </a>
          ) : (
            <p role='status' className='text-sm text-gray-600'>
              {failed
                ? 'Channel details are temporarily unavailable. Please try again later.'
                : links
                  ? 'Our WhatsApp channel is coming soon.'
                  : 'Loading channel details...'}
            </p>
          )}
        </div>
      </section>
      <section>
        <h2 className='text-xl font-semibold'>Speak to Care Atlas</h2>
        <p className='my-3 text-gray-600'>For enquiries and tender support, message our business account directly.</p>
        <a
          className={button}
          href={businessWhatsappUrl('Hello Care Atlas, I would like to make an enquiry.')}
          target='_blank'
          rel='noopener noreferrer'
        >
          <SiteIcon name='whatsapp' className='h-4 w-4' /> Make a WhatsApp enquiry
        </a>
      </section>
    </div>
  )
}
