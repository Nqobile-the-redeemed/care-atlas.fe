import { notFound } from 'next/navigation'

import { Container } from '@/components/site/ui'
import { apiRequest } from '@/lib/api/client'

const legalSlugs = ['privacy-policy', 'refund-policy', 'conflict-of-interest', 'tender-writing-terms'] as const
type LegalSlug = (typeof legalSlugs)[number]

export const dynamic = 'force-dynamic'

type LegalDocument = {
  title: string
  version: string
  effectiveAt?: string
  effective_at?: string
  html: string
}

export default async function LegalDocumentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!legalSlugs.includes(slug as LegalSlug)) notFound()

  let document: LegalDocument
  try {
    const response = await apiRequest<LegalDocument>(`/public/legal/${slug}`, { next: { revalidate: 300 } })
    document = response.data
  } catch {
    throw new Error('Published legal content is temporarily unavailable.')
  }

  return (
    <section className='py-16 sm:py-24'>
      <Container>
        <article className='mx-auto max-w-4xl rounded-3xl border border-white/60 bg-white/80 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-xl sm:p-10'>
          <p className='mb-6 text-sm text-slate-500'>
            Published version {document.version} · Effective {document.effectiveAt ?? document.effective_at}
          </p>
          <div
            className='[&_a]:text-brand-700 space-y-4 leading-7 text-slate-700 [&_a]:font-semibold [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-slate-950 [&_h2]:pt-5 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-950 [&_li]:ml-5 [&_table]:w-full [&_td]:border [&_td]:border-slate-300 [&_td]:p-2 [&_th]:border [&_th]:border-slate-300 [&_th]:p-2'
            dangerouslySetInnerHTML={{ __html: document.html }}
          />
        </article>
      </Container>
    </section>
  )
}
