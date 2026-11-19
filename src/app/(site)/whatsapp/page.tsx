import { WhatsappCommunity } from '@/components/site/WhatsappCommunity'
import { Container } from '@/components/site/ui'

export const metadata = { title: 'WhatsApp updates and enquiries | Care Atlas' }
export default function WhatsappPage() {
  return (
    <Container className='py-12'>
      <div className='max-w-3xl'>
        <h1 className='mb-8 text-3xl font-semibold'>Care Atlas on WhatsApp</h1>
        <WhatsappCommunity />
      </div>
    </Container>
  )
}
