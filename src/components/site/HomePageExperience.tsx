'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'

import { useHalfScreenModal, type ModalTemplate } from '@/context/HalfScreenModalContext'
import { blogPosts, services, type BlogPost, type Service } from '@/data/site'
import { getPublicTenders, type PublicTender } from '@/lib/api/tenders'

import { BookingPanel } from './BookingPanel'
import { SiteIcon } from './SiteIcon'
import { TenderBoardHalfScreenContent, valueLabel } from './tender-board'

const FEATURED_SERVICE_SLUGS = [
  'supported-living-housing-benefit',
  'cqc-ofsted-registration-support',
  'tender-bidding-operational-planning',
  'cqc-inspection-support',
  'permanent-part-time-care-recruitment',
  'websites-technology-systems-support'
]

function daysLabel(tender: PublicTender) {
  if (tender.daysRemaining === null) return 'Closing date available'
  if (tender.daysRemaining <= 0) return 'Closing today'
  return `${tender.daysRemaining} day${tender.daysRemaining === 1 ? '' : 's'} left`
}

function isCareTender(tender: PublicTender) {
  const haystack = [tender.title, tender.summary, tender.category, ...tender.categories, ...(tender.keywords ?? [])]
    .join(' ')
    .toLowerCase()

  return ['supported living', 'domiciliary', 'home care', 'care service'].some(term => haystack.includes(term))
}

function ServiceSheet({ data: service, onClose }: { data: Service; onClose: () => void }) {
  return (
    <div className='space-y-8 p-6 sm:p-8'>
      <div className='glass-panel rounded-[28px] p-6'>
        <span className='orb-icon mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl'>
          <SiteIcon name={service.icon} className='h-5 w-5' />
        </span>
        <p className='text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase'>{service.category}</p>
        <h2 className='mt-3 text-3xl font-light tracking-[-0.03em] text-slate-950'>{service.navLabel}</h2>
        <p className='mt-4 text-base leading-7 text-slate-600'>{service.hero}</p>
      </div>
      <div className='grid gap-3 sm:grid-cols-2'>
        {service.benefits.slice(0, 4).map(benefit => (
          <div key={benefit} className='glass-card flex gap-3 rounded-2xl p-4 text-sm leading-6 text-slate-700'>
            <SiteIcon name='check' className='mt-1 h-4 w-4 shrink-0 text-emerald-600' />
            {benefit}
          </div>
        ))}
      </div>
      <div className='flex flex-col gap-3 sm:flex-row'>
        <Link href={service.href} onClick={onClose} className='cosmic-button justify-center'>
          View full service
          <SiteIcon name='arrow' className='h-4 w-4' />
        </Link>
        <Link href='/contact#booking' onClick={onClose} className='glass-button justify-center'>
          Book a consultation
        </Link>
      </div>
    </div>
  )
}

function BlogSheet({ data: post, onClose }: { data: BlogPost; onClose: () => void }) {
  return (
    <article className='space-y-8 p-6 sm:p-8'>
      <div className='glass-panel rounded-[28px] p-6'>
        <p className='text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase'>{post.category}</p>
        <h2 className='mt-3 text-3xl font-light tracking-[-0.03em] text-slate-950'>{post.title}</h2>
        <p className='mt-4 text-base leading-7 text-slate-600'>{post.excerpt}</p>
        <div className='mt-5 flex flex-wrap gap-2 text-xs font-medium text-slate-500'>
          <span>{post.author}</span>
          <span aria-hidden='true'>•</span>
          <span>{post.readTime}</span>
        </div>
      </div>
      {post.sections.slice(0, 2).map(section => (
        <section key={section.title} className='glass-card rounded-2xl p-5'>
          <h3 className='text-lg font-semibold text-slate-950'>{section.title}</h3>
          <p className='mt-2 text-sm leading-6 text-slate-600'>{section.body}</p>
        </section>
      ))}
      <Link href={`/blog/${post.slug}`} onClick={onClose} className='cosmic-button justify-center'>
        Read the full article <SiteIcon name='arrow' className='h-4 w-4' />
      </Link>
    </article>
  )
}

const serviceTemplate: ModalTemplate<Service> = { id: 'home-service', component: ServiceSheet }
const blogTemplate: ModalTemplate<BlogPost> = { id: 'home-blog', component: BlogSheet }
const tenderTemplate = { id: 'home-tender', component: TenderBoardHalfScreenContent }

function SectionIntro({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className='mx-auto max-w-3xl text-center'>
      <p className='section-kicker'>{eyebrow}</p>
      <h2 className='mt-4 text-4xl font-light tracking-[-0.04em] text-white sm:text-5xl'>{title}</h2>
      <p className='mx-auto mt-5 max-w-2xl text-base leading-7 text-white/70 sm:text-lg'>{body}</p>
    </div>
  )
}

export function HomePageExperience() {
  const router = useRouter()
  const { openModal } = useHalfScreenModal()
  const [email, setEmail] = useState('')
  const [tenders, setTenders] = useState<PublicTender[]>([])
  const [tendersLoading, setTendersLoading] = useState(true)
  const [servicePage, setServicePage] = useState(0)

  const featuredServices = useMemo(
    () =>
      FEATURED_SERVICE_SLUGS.map(slug => services.find(service => service.slug === slug)).filter(Boolean) as Service[],
    []
  )

  useEffect(() => {
    let active = true
    void getPublicTenders({ perPage: 12, sort: 'newest' })
      .then(response => {
        if (!active) return
        const careTenders = response.data.filter(isCareTender)
        setTenders((careTenders.length >= 3 ? careTenders : response.data).slice(0, 9))
      })
      .catch(() => {
        if (active) setTenders([])
      })
      .finally(() => {
        if (active) setTendersLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const bookMeeting = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    document.getElementById('home-booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openTender = useCallback(
    (tender: PublicTender) => {
      openModal({ tender }, tenderTemplate, {
        width: 'min(100vw, 760px)',
        headerConfig: { title: tender.title, subtitle: tender.buyer ?? 'Buyer not stated' }
      })
      router.push(`/tenders/${encodeURIComponent(tender.id)}`, { scroll: false })
    },
    [openModal, router]
  )

  const openService = (service: Service) => {
    openModal(service, serviceTemplate, {
      width: 'min(100vw, 760px)',
      headerConfig: { title: service.navLabel, subtitle: service.category }
    })
    router.push(`/services?service=${encodeURIComponent(service.slug)}`, { scroll: false })
  }

  const openBlog = (post: BlogPost) => {
    openModal(post, blogTemplate, {
      width: 'min(100vw, 760px)',
      headerConfig: { title: post.title, subtitle: post.category }
    })
    router.push(`/blog?article=${encodeURIComponent(post.slug)}`, { scroll: false })
  }

  const visibleServices = featuredServices.slice(servicePage * 3, servicePage * 3 + 3)

  return (
    <div className='cosmic-home overflow-hidden'>
      <section className='relative flex min-h-[100svh] flex-col overflow-hidden text-white'>
        <Image
          src='/images/site/care-atlas-growth-hero.png'
          alt='Care professionals supporting people in a bright residential care setting'
          fill
          priority
          sizes='100vw'
          className='object-cover object-[58%_center]'
        />
        <div className='absolute inset-0 bg-[linear-gradient(90deg,rgba(3,15,33,.74)_0%,rgba(3,15,33,.42)_50%,rgba(3,15,33,.24)_100%)]' />
        <div className='relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center px-5 pt-28 pb-32 sm:px-8 lg:px-[7%] lg:pt-32'>
          <div className='hero-glass max-w-[670px] p-7 sm:p-10 lg:p-12'>
            <h1 className='max-w-[620px] text-5xl leading-[0.98] font-light tracking-[-0.055em] sm:text-6xl lg:text-[86px]'>
              Your next stage of growth starts here
            </h1>
            <p className='mt-6 max-w-[600px] text-base leading-7 text-white/90 sm:text-xl sm:leading-8'>
              From winning tenders to opening new services, Care Atlas brings specialist advice and digital tools
              together.
            </p>
            <form onSubmit={bookMeeting} className='mt-8 flex max-w-[555px] rounded-full bg-white p-1.5 shadow-2xl'>
              <label htmlFor='hero-email' className='sr-only'>
                Email address
              </label>
              <input
                id='hero-email'
                type='email'
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder='Email address'
                className='min-w-0 flex-1 bg-transparent px-4 text-sm text-slate-900 outline-none placeholder:text-slate-500'
              />
              <button
                type='submit'
                className='rounded-full bg-[#032dfb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 sm:px-7'
              >
                Book meeting now
              </button>
            </form>
          </div>
        </div>
        <div className='absolute right-0 bottom-0 left-0 z-10 flex min-h-20 overflow-hidden border-t border-white/50 bg-slate-950/35 backdrop-blur-xl'>
          <Link
            href='/tenders'
            className='flex w-24 shrink-0 items-center justify-center bg-[#032dfb] px-3 text-sm leading-5 font-semibold text-white sm:w-32'
          >
            Live care
            <br />
            tenders
          </Link>
          <div className='tender-ticker min-w-0 flex-1'>
            <div className='tender-ticker-track'>
              {[...tenders, ...tenders].map((tender, index) => (
                <button
                  key={`${tender.id}-${index}`}
                  type='button'
                  onClick={() => openTender(tender)}
                  className='tender-ticker-card'
                >
                  <span className='truncate text-sm font-medium sm:text-base'>{tender.title}</span>
                  <span className='rounded-full bg-emerald-300 px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-emerald-950'>
                    {daysLabel(tender)}
                  </span>
                  <span className='block truncate text-xs text-white/65'>{tender.buyer ?? tender.region}</span>
                </button>
              ))}
              {!tendersLoading && tenders.length === 0 && (
                <Link href='/tenders' className='flex items-center px-6 text-sm text-white/80'>
                  Browse current tender opportunities
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className='cosmic-section'>
        <SectionIntro
          eyebrow='Live opportunities'
          title='Find your next opportunity.'
          body='The latest supported living and domiciliary care tenders, ready to explore.'
        />
        <div className='tender-carousel-fade mt-12'>
          <div className={`tender-carousel-track ${tendersLoading || tenders.length === 0 ? 'is-loading' : ''}`}>
            {tendersLoading
              ? Array.from({ length: 4 }, (_, index) => (
                  <div key={index} className='glass-card tender-card animate-pulse' />
                ))
              : [...tenders, ...tenders].map((tender, index) => (
                  <button
                    key={`${tender.id}-${index}`}
                    type='button'
                    onClick={() => openTender(tender)}
                    className='glass-card tender-card group text-left'
                  >
                    <span className='inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-950'>
                      {daysLabel(tender)}
                    </span>
                    <h3 className='mt-5 text-2xl font-light tracking-[-0.025em] text-white'>{tender.title}</h3>
                    <div className='mt-4 flex items-start justify-between gap-4 text-sm text-white/65'>
                      <span>{tender.buyer ?? tender.region}</span>
                      <span className='shrink-0 font-semibold text-white'>{valueLabel(tender)}</span>
                    </div>
                    <p className='mt-5 line-clamp-3 text-sm leading-6 text-white/65'>{tender.summary}</p>
                    <div className='mt-6 flex flex-wrap gap-2'>
                      <span className='tag tag-green'>New</span>
                      <span className='tag tag-gold'>{tender.category}</span>
                      <span className='tag tag-blue'>{tender.commercialVehicleLabels?.[0] ?? tender.region}</span>
                    </div>
                    <span className='mt-7 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300'>
                      View tender <SiteIcon name='arrow' className='h-4 w-4 transition group-hover:translate-x-1' />
                    </span>
                  </button>
                ))}
            {!tendersLoading && tenders.length === 0 && (
              <Link
                href='/tenders'
                className='glass-card tender-card flex items-center justify-center text-center text-lg text-white/75'
              >
                Browse current tender opportunities
              </Link>
            )}
          </div>
        </div>
        <div className='mt-10 text-center'>
          <Link href='/tenders' className='glass-button'>
            See all tenders
          </Link>
        </div>
      </section>

      <section className='cosmic-section'>
        <SectionIntro
          eyebrow='Services'
          title='Expert help for every stage.'
          body='Six focused services. One connected route to growth.'
        />
        <div className='mt-12 grid gap-5 md:grid-cols-3'>
          {visibleServices.map(service => (
            <button
              key={service.slug}
              type='button'
              onClick={() => openService(service)}
              className='glass-card service-card group text-left'
            >
              <span className='orb-icon inline-flex h-12 w-12 items-center justify-center rounded-2xl'>
                <SiteIcon name={service.icon} className='h-5 w-5' />
              </span>
              <p className='mt-8 text-xs font-semibold tracking-[0.14em] text-emerald-300 uppercase'>
                {service.category}
              </p>
              <h3 className='mt-3 text-2xl font-light tracking-[-0.03em] text-white'>{service.navLabel}</h3>
              <p className='mt-4 line-clamp-3 text-sm leading-6 text-white/65'>{service.summary}</p>
              <span className='mt-8 inline-flex items-center gap-2 text-sm font-semibold text-white'>
                Explore <SiteIcon name='arrow' className='h-4 w-4 transition group-hover:translate-x-1' />
              </span>
            </button>
          ))}
        </div>
        <div className='mt-8 flex items-center justify-center gap-3'>
          {[0, 1].map(page => (
            <button
              key={page}
              type='button'
              onClick={() => setServicePage(page)}
              aria-label={`Show services ${page * 3 + 1} to ${page * 3 + 3}`}
              className={`h-2.5 rounded-full transition-all ${servicePage === page ? 'w-10 bg-emerald-300' : 'w-2.5 bg-white/35'}`}
            />
          ))}
        </div>
      </section>

      <section className='cosmic-section'>
        <SectionIntro
          eyebrow='Insights'
          title='Ideas that move care forward.'
          body='Practical reading for providers building stronger services.'
        />
        <div className='mt-12 grid gap-5 md:grid-cols-3'>
          {blogPosts.slice(0, 3).map((post, index) => (
            <button
              key={post.slug}
              type='button'
              onClick={() => openBlog(post)}
              className='glass-card blog-card group text-left'
            >
              <div className={`blog-orb blog-orb-${index + 1}`} />
              <p className='relative text-xs font-semibold tracking-[0.14em] text-sky-300 uppercase'>{post.category}</p>
              <h3 className='relative mt-4 text-2xl font-light tracking-[-0.03em] text-white'>{post.title}</h3>
              <p className='relative mt-4 line-clamp-3 text-sm leading-6 text-white/65'>{post.excerpt}</p>
              <span className='relative mt-8 inline-flex items-center gap-2 text-sm font-semibold text-white'>
                Read insight <SiteIcon name='arrow' className='h-4 w-4 transition group-hover:translate-x-1' />
              </span>
            </button>
          ))}
        </div>
        <div className='mt-10 text-center'>
          <Link href='/blog' className='glass-button'>
            View all insights
          </Link>
        </div>
      </section>

      <section id='home-booking' className='cosmic-section scroll-mt-8'>
        <SectionIntro
          eyebrow='Book a meeting'
          title='Let’s plan your next move.'
          body='Choose a live slot and tell us where you want to grow.'
        />
        <div className='booking-glass mx-auto mt-12 max-w-5xl'>
          <BookingPanel key={email || 'blank'} defaultEmail={email} />
        </div>
      </section>
    </div>
  )
}
