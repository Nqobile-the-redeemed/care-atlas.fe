import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { apiRequest } from '@/lib/api/client'
import { WhatsappCommunity } from './WhatsappCommunity'

vi.mock('@/lib/api/client', () => ({ apiRequest: vi.fn() }))
beforeEach(() => {
  cleanup()
  vi.clearAllMocks()
})
describe('WhatsApp community links', () => {
  it('does not expose a fake invite when configuration is pending', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      success: true,
      message: '',
      data: { channelUrl: null, configured: false }
    })
    render(<WhatsappCommunity />)
    expect(await screen.findByText('Our WhatsApp channel is coming soon.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Join WhatsApp channel' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make a WhatsApp enquiry' })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/')
    )
  })
  it('points to the configured Channel', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      success: true,
      message: '',
      data: { channelUrl: 'https://whatsapp.com/channel/real', configured: true }
    })
    render(<WhatsappCommunity />)
    expect(await screen.findByRole('link', { name: 'Join WhatsApp channel' })).toHaveAttribute(
      'href',
      'https://whatsapp.com/channel/real'
    )
  })
  it('handles unavailable Channel details without hiding the enquiry link', async () => {
    vi.mocked(apiRequest).mockRejectedValue(new Error('offline'))
    render(<WhatsappCommunity />)
    expect(
      await screen.findByText('Channel details are temporarily unavailable. Please try again later.')
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make a WhatsApp enquiry' })).toBeInTheDocument()
  })
})
