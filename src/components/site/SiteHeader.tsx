'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { CareAtlasLogo } from './CareAtlasLogo'
import { SiteIcon } from './SiteIcon'
import { Container } from './ui'

const navigation = [
  { href: '/tenders', label: 'Tenders' },
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Blog' }
]

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteHeader() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const isHome = pathname === '/'

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  return (
    <header className={`${isHome ? 'absolute' : 'sticky'} top-0 right-0 left-0 z-[80] pt-4 sm:pt-5`}>
      <Container>
        <div
          className={`flex min-h-16 items-center justify-between gap-4 rounded-full border px-3 py-2 backdrop-blur-2xl sm:px-4 ${isHome ? 'border-white/30 bg-slate-950/25 shadow-[0_18px_60px_rgba(2,12,27,.22)]' : 'border-white/55 bg-white/78 shadow-[0_18px_60px_rgba(2,12,27,.12)]'}`}
        >
          <Link
            href='/'
            aria-label='Care Atlas home'
            className='rounded-full px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400'
          >
            <CareAtlasLogo variant={isHome ? 'dark' : 'light'} />
          </Link>

          <nav
            aria-label='Main navigation'
            className={`hidden items-center gap-1 rounded-full border p-1 lg:flex ${isHome ? 'border-white/25 bg-white/12' : 'border-slate-200/70 bg-white/72'}`}
          >
            {navigation.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-5 py-2.5 text-sm font-medium transition ${isActive(pathname, item.href) ? 'bg-[#032dfb] text-white shadow-lg shadow-blue-950/20' : isHome ? 'text-white/90 hover:bg-white/14 hover:text-white' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className='flex items-center gap-2'>
            <Link
              href='/contact#booking'
              className='hidden rounded-full bg-[#032dfb] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition hover:-translate-y-0.5 hover:bg-blue-700 sm:inline-flex'
            >
              Book Now
            </Link>
            <button
              type='button'
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(open => !open)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border lg:hidden ${isHome ? 'border-white/30 bg-white/12 text-white' : 'border-slate-200 bg-white/80 text-slate-900'}`}
            >
              <SiteIcon name={mobileOpen ? 'close' : 'menu'} className='h-5 w-5' />
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label='Mobile navigation'
            className='mt-2 rounded-[28px] border border-white/45 bg-white/88 p-3 shadow-2xl backdrop-blur-2xl lg:hidden'
          >
            {navigation.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-2xl px-4 py-3 text-sm font-semibold ${isActive(pathname, item.href) ? 'bg-[#032dfb] text-white' : 'text-slate-800 hover:bg-slate-100'}`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href='/contact#booking'
              className='mt-2 flex justify-center rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white sm:hidden'
            >
              Book Now
            </Link>
          </nav>
        )}
      </Container>
    </header>
  )
}
