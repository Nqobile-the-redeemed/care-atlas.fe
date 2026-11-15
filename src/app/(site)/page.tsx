import type { Metadata } from 'next'

import { HomePageExperience } from '@/components/site/HomePageExperience'
import { publicPageMetadata } from '@/lib/seo'

export const metadata: Metadata = publicPageMetadata({
  title: 'Care Atlas | Grow Your Care Business with Confidence',
  description:
    'Discover care tenders, specialist growth services, practical insights and live consultation booking with Care Atlas.',
  path: '/'
})

export default function HomePage() {
  return <HomePageExperience />
}
