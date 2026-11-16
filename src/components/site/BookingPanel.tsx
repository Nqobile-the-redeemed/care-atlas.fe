'use client'

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookingEventType,
  BookingSlot,
  createPublicBooking,
  getBookingAvailability,
  getBookingEventTypes
} from '@/lib/api/bookings'
import { CARE_ATLAS_RECAPTCHA_ACTIONS, getRecaptchaToken } from '@/lib/recaptcha'
import { recordTrackingEvent } from '@/lib/recordTrackingEvent'
import { recordActivity } from '@/lib/marketingActivity'
import { trackEvent } from '@/components/analytics/trackEvent'
import { SiteIcon } from './SiteIcon'
import { RegionCountiesFormSection } from './standalone-inputs'
import { Button } from './ui'
import { BookingDateSlotPicker } from './booking/BookingDateSlotPicker'

type BookingStatus = 'idle' | 'loading' | 'submitting' | 'success' | 'error'

function fieldClass(hasError = false) {
  return `w-full rounded-xl border bg-slate-950/55 px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,.05)] placeholder:text-slate-500 focus:ring-4 focus:outline-hidden ${
    hasError
      ? 'border-error-500 focus:border-error-500 focus:ring-error-500/10'
      : 'border-white/15 focus:border-cyan-300/70 focus:ring-cyan-300/10'
  }`
}

function groupSlots(slots: BookingSlot[]) {
  return slots.reduce<Record<string, BookingSlot[]>>((groups, slot) => {
    groups[slot.date] = [...(groups[slot.date] ?? []), slot]
    return groups
  }, {})
}

export function BookingPanel({ defaultEmail = '' }: { defaultEmail?: string }) {
  const activityAttempt = useRef<string | null>(null)
  const activityStarted = useRef(false)
  const activity = (stage: string, control?: string) => {
    activityAttempt.current ??= crypto.randomUUID()
    recordActivity(`booking_${stage}`, { attemptId: activityAttempt.current, control })
  }
  useEffect(() => {
    recordTrackingEvent('booking_started')
    recordActivity('booking_page_viewed')
  }, [])
  const [eventTypes, setEventTypes] = useState<BookingEventType[]>([])
  const [selectedEventSlug, setSelectedEventSlug] = useState('')
  const [slots, setSlots] = useState<BookingSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null)
  const [status, setStatus] = useState<BookingStatus>('loading')
  const [message, setMessage] = useState('')
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [regions, setRegions] = useState<string[]>([])
  const [counties, setCounties] = useState<string[]>([])
  const formStartedAt = useRef(Math.floor(Date.now() / 1000))
  const slotGroups = useMemo(() => groupSlots(slots), [slots])
  const selectedEventType = eventTypes.find(eventType => eventType.slug === selectedEventSlug)

  useEffect(() => {
    let alive = true

    async function loadEventTypes() {
      try {
        setStatus('loading')
        const response = await getBookingEventTypes()
        if (!alive) return
        setEventTypes(response.data)
        setSelectedEventSlug(response.data[0]?.slug ?? '')
        setStatus('idle')
      } catch (error) {
        if (!alive) return
        setStatus('error')
        setMessage(error instanceof Error ? error.message : 'Booking options could not be loaded.')
      }
    }

    loadEventTypes()

    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!selectedEventSlug) return

    let alive = true

    async function loadAvailability() {
      try {
        setSelectedSlot(null)
        const response = await getBookingAvailability({
          eventTypeSlug: selectedEventSlug,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London'
        })
        if (!alive) return
        setSlots(response.data.slots)
      } catch (error) {
        if (!alive) return
        setSlots([])
        setStatus('error')
        setMessage(error instanceof Error ? error.message : 'Availability could not be loaded.')
      }
    }

    loadAvailability()

    return () => {
      alive = false
    }
  }, [selectedEventSlug])

  function validate(formData: FormData) {
    const nextErrors: Record<string, string> = {}

    ;['name', 'email', 'phone'].forEach(field => {
      if (!String(formData.get(field) ?? '').trim()) {
        nextErrors[field] = 'This field is required.'
      }
    })

    const email = String(formData.get('email') ?? '').trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (
      formData.get('whatsappTenderAlerts') &&
      !/^\+[1-9][0-9]{7,14}$/.test(String(formData.get('phone') ?? '').trim())
    ) {
      nextErrors.phone = 'For WhatsApp alerts, enter a number with country code, for example +447700900123.'
    }

    if (!selectedSlot) {
      nextErrors.slot = 'Choose a consultation time.'
    }

    if (!formData.get('consent')) {
      nextErrors.consent = 'Please confirm Care Atlas can contact you about this booking.'
    }

    return nextErrors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    activity('submit_attempted')
    const form = event.currentTarget
    const formData = new FormData(form)
    const nextErrors = validate(formData)

    setErrors(nextErrors)
    setMessage('')
    setHandoffUrl(null)

    trackEvent('booking_submitted', {
      booking_type: selectedEventSlug,
      outcome: Object.keys(nextErrors).length === 0 ? 'accepted' : 'validation_error'
    })

    if (Object.keys(nextErrors).length > 0 || !selectedSlot) {
      activity('validation_failed')
      return
    }

    try {
      setStatus('submitting')
      const recaptchaAction = CARE_ATLAS_RECAPTCHA_ACTIONS.booking
      const recaptchaToken = await getRecaptchaToken(recaptchaAction)
      const response = await createPublicBooking({
        eventTypeSlug: selectedEventSlug,
        startAt: selectedSlot.startAt,
        endAt: selectedSlot.endAt,
        timezone: selectedSlot.timezone,
        customer: {
          name: String(formData.get('name') ?? '').trim(),
          email: String(formData.get('email') ?? '').trim(),
          phone: String(formData.get('phone') ?? '').trim(),
          companyName: String(formData.get('companyName') ?? '').trim()
        },
        intake: {
          serviceInterest: selectedEventType?.name,
          currentStage: String(formData.get('currentStage') ?? '').trim(),
          message: String(formData.get('bookingMessage') ?? '').trim(),
          regions,
          counties
        },
        whatsappTenderAlerts: Boolean(formData.get('whatsappTenderAlerts')),
        consent: true,
        formStartedAt: formStartedAt.current,
        sourceUrl: window.location.href,
        website: String(formData.get('website') ?? ''),
        recaptchaToken,
        recaptchaAction
      })

      setStatus('success')
      activity('submitted')
      trackEvent('booking_success', { booking_type: selectedEventSlug })
      setHandoffUrl(response.data.handoff?.url ?? null)
      setMessage(
        response.data.handoff?.url
          ? `Booking received. Your reference is ${response.data.bookingReference}.`
          : `Booking received. Your reference is ${response.data.bookingReference}; we will confirm the Meet link shortly.`
      )
      setSelectedSlot(null)
      form.reset()
      setRegions([])
      setCounties([])
      formStartedAt.current = Math.floor(Date.now() / 1000)
    } catch (error) {
      activity('submit_failed')
      trackEvent('booking_error', { booking_type: selectedEventSlug })
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'The booking could not be confirmed.')
    }
  }

  return (
    <div
      id='booking'
      className='booking-panel rounded-[1.75rem] border border-white/15 bg-slate-950/55 p-6 text-white shadow-[0_28px_90px_rgba(0,0,0,.3)] backdrop-blur-2xl sm:p-8'
    >
      <div className='flex items-start gap-4'>
        <span className='bg-brand-600 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white'>
          <SiteIcon name='calendar' className='h-5 w-5' />
        </span>
        <div>
          <h2 className='text-2xl font-semibold text-white'>Book a Care Atlas consultation</h2>
          <p className='mt-2 text-sm leading-6 text-slate-300'>
            Pick a consultation type and a live slot. We will create the calendar booking and send the confirmation by
            email.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`mt-5 rounded-lg border p-4 text-sm leading-6 ${
            status === 'success'
              ? 'border-success-200 bg-success-50 text-success-800'
              : 'border-error-200 bg-error-50 text-error-700'
          }`}
          role='status'
        >
          <p>{message}</p>
          {status === 'success' && handoffUrl && (
            <div className='mt-3 grid gap-2 sm:grid-cols-2'>
              <a
                href={handoffUrl}
                onClick={() => trackEvent('care_atlas_handoff_started', { flow: 'booking' })}
                className='bg-brand-600 hover:bg-brand-700 inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold text-white'
              >
                Continue to Orbit Mirai
              </a>
              <button
                type='button'
                onClick={() => setHandoffUrl(null)}
                className='inline-flex min-h-10 items-center justify-center rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-white'
              >
                Maybe later
              </button>
            </div>
          )}
        </div>
      )}

      <form
        className='mt-6 grid gap-5'
        noValidate
        onSubmit={handleSubmit}
        onFocusCapture={() => {
          if (!activityStarted.current) {
            activityStarted.current = true
            activity('form_started')
          }
        }}
        onBlurCapture={event => {
          const target = event.target
          if (
            target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement ||
            target instanceof HTMLSelectElement
          )
            activity(
              'step_completed',
              target instanceof HTMLTextAreaElement
                ? 'message'
                : target instanceof HTMLInputElement && target.type === 'checkbox'
                  ? 'consent'
                  : 'identity'
            )
        }}
      >
        <input type='text' name='website' tabIndex={-1} autoComplete='off' aria-hidden='true' className='hidden' />

        <div>
          <label htmlFor='eventType' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'>
            <SiteIcon name='spark' className='h-4 w-4 text-cyan-300' /> Consultation type
          </label>
          <select
            id='eventType'
            value={selectedEventSlug}
            onChange={event => {
              const eventTypeSlug = event.target.value
              setSelectedEventSlug(eventTypeSlug)
              trackEvent('booking_type_selected', { booking_type: eventTypeSlug })
            }}
            className={fieldClass()}
            disabled={status === 'loading' || eventTypes.length === 0}
          >
            {eventTypes.map(eventType => (
              <option key={eventType.id} value={eventType.slug}>
                {eventType.name} - {eventType.durationMinutes} min
              </option>
            ))}
          </select>
          {selectedEventType?.description && (
            <p className='mt-2 text-xs leading-5 text-gray-500'>{selectedEventType.description}</p>
          )}
        </div>

        <div>
          <div className='mb-2 flex items-center justify-between gap-3'>
            <label className='flex items-center gap-2 text-sm font-semibold text-slate-200'>
              <SiteIcon name='calendar' className='h-4 w-4 text-cyan-300' /> Available times
            </label>
            <span className='text-xs font-medium text-slate-400'>{slots.length} slots</span>
          </div>
          <BookingDateSlotPicker
            slots={slots}
            slotGroups={slotGroups}
            selectedSlot={selectedSlot}
            loading={status === 'loading'}
            onSelectSlot={slot => {
              setSelectedSlot(slot)
              trackEvent('booking_slot_selected', { booking_type: selectedEventSlug })
            }}
            onClearSlot={() => setSelectedSlot(null)}
          />
          {errors.slot && <p className='text-error-600 mt-1.5 text-xs font-medium'>{errors.slot}</p>}
        </div>

        <div className='grid gap-5 md:grid-cols-2'>
          <div>
            <label htmlFor='name' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'>
              <SiteIcon name='users' className='h-4 w-4 text-cyan-300' /> Full name *
            </label>
            <input id='name' name='name' className={fieldClass(Boolean(errors.name))} placeholder='Your name' />
            {errors.name && <p className='text-error-600 mt-1.5 text-xs font-medium'>{errors.name}</p>}
          </div>
          <div>
            <label htmlFor='email' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'>
              <SiteIcon name='mail' className='h-4 w-4 text-cyan-300' /> Email address *
            </label>
            <input
              id='email'
              name='email'
              type='email'
              defaultValue={defaultEmail}
              className={fieldClass(Boolean(errors.email))}
              placeholder='you@example.co.uk'
            />
            {errors.email && <p className='text-error-600 mt-1.5 text-xs font-medium'>{errors.email}</p>}
          </div>
          <div>
            <label htmlFor='phone' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'>
              <SiteIcon name='phone' className='h-4 w-4 text-cyan-300' /> Phone number *
            </label>
            <input
              id='phone'
              name='phone'
              type='tel'
              className={fieldClass(Boolean(errors.phone))}
              placeholder='Best number to reach you'
            />
            {errors.phone && <p className='text-error-600 mt-1.5 text-xs font-medium'>{errors.phone}</p>}
          </div>
          <div>
            <label htmlFor='companyName' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'>
              <SiteIcon name='briefcase' className='h-4 w-4 text-cyan-300' /> Organisation
            </label>
            <input
              id='companyName'
              name='companyName'
              className={fieldClass()}
              placeholder='Company or provider name'
            />
          </div>
          <div className='md:col-span-2'>
            <label htmlFor='currentStage' className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'>
              <SiteIcon name='spark' className='h-4 w-4 text-cyan-300' /> Current stage
            </label>
            <select id='currentStage' name='currentStage' className={fieldClass()} defaultValue=''>
              <option value='' disabled>
                Select an option
              </option>
              <option>Exploring options</option>
              <option>Preparing documents</option>
              <option>Ready to launch</option>
              <option>Need urgent support</option>
            </select>
          </div>
        </div>

        <RegionCountiesFormSection
          id='booking'
          selectedRegions={regions}
          selectedCounties={counties}
          onRegionsChange={setRegions}
          onCountiesChange={setCounties}
        />

        <div className='grid gap-5 md:grid-cols-2'>
          <div className='md:col-span-2'>
            <label
              htmlFor='bookingMessage'
              className='mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200'
            >
              <SiteIcon name='message' className='h-4 w-4 text-cyan-300' /> Notes for the meeting
            </label>
            <textarea
              id='bookingMessage'
              name='bookingMessage'
              rows={4}
              className={fieldClass()}
              placeholder='Add anything useful before the call.'
            />
          </div>
        </div>

        <div>
          <label className='flex gap-3 text-sm leading-6 text-gray-600'>
            <input type='checkbox' name='whatsappTenderAlerts' className='mt-1.5 h-5 w-5 rounded border-gray-300' />
            <span>
              Sign up for WhatsApp tender alerts using the phone number above. Include your country code (for example
              +447700900123). No OrbitMirai account is needed. Reply STOP at any time.
            </span>
          </label>
          <label className='flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 text-sm leading-6 text-gray-700'>
            <input
              type='checkbox'
              name='consent'
              className='text-brand-600 focus:ring-brand-500 mt-1 h-4 w-4 rounded border-gray-300'
              aria-invalid={Boolean(errors.consent)}
            />
            <span>Care Atlas can contact me about this booking and related support.</span>
          </label>
          {errors.consent && <p className='text-error-600 mt-1.5 text-xs font-medium'>{errors.consent}</p>}
        </div>

        <Button
          type='submit'
          disabled={status === 'submitting' || !selectedEventSlug}
          loading={status === 'submitting'}
          fullWidth
          leftIcon={<SiteIcon name='check' className='h-4 w-4' />}
        >
          Confirm booking
        </Button>
      </form>
    </div>
  )
}
