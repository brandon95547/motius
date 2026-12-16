import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminPage } from '@/components/AdminPage'
import { VoicesPanel } from '@/features/voices/VoicesPanel'
import { listVoices } from '@/features/voices/voice-list'
import { api } from '@/lib/api'
import { RECORDINGS, recordingUrl } from '@/lib/recordings'

/** The admin page's Voices tab: every recording, what plays it, and its words. */
const assetFiles = (folder: string) =>
  readdirSync(join(__dirname, '..', 'src', 'assets', folder))
    .filter((name) => name.endsWith('.webm'))
    .map((name) => `${folder}/${name}`)

afterEach(() => {
  vi.restoreAllMocks()
  cleanup()
})

describe('the recordings', () => {
  it('lists every recording on disk, and no other', () => {
    expect([...RECORDINGS].sort()).toEqual(
      [...assetFiles('narration'), ...assetFiles('guide')].sort(),
    )
  })

  it('has an address for every recording a lesson or dialog names', async () => {
    for (const voice of await listVoices()) expect(recordingUrl(voice.file)).toBeDefined()
    expect(recordingUrl('narration/no-such-recording.webm')).toBeUndefined()
  })

  it('knows what plays each, and the words a lesson holds', async () => {
    const voices = await listVoices()
    const of = (file: string) => voices.find((voice) => voice.file === file)!
    expect(of('narration/counting-intervals.webm')).toMatchObject({
      group: 'Lesson objectives',
      usedBy: ['Counting intervals'],
    })
    expect(of('narration/counting-intervals.webm').words).toContain('interval')
    expect(of('narration/right-hand-starts.webm').group).toBe('Challenges and dialogs')
    expect(of('narration/which-hand-is-which.webm').words).toContain('Blue is your left hand')
    expect(of('guide/take-notice-of-the-hand.webm')).toMatchObject({ group: 'Guide', words: null })
  })
})

describe('the Voices tab', () => {
  it('opens from the admin page, a play button a row, and saves typed words as the field is left', async () => {
    vi.spyOn(api, 'listVoiceWords').mockResolvedValue({ items: [] })
    const save = vi.spyOn(api, 'setVoiceWords').mockImplementation(async (sent) => ({ ...sent }))
    render(<AdminPage />)
    fireEvent.click(screen.getByRole('radio', { name: 'Voices' }))
    await screen.findByRole('heading', { name: /^Guide/ })
    expect(screen.getAllByRole('button', { name: /^Play / })).toHaveLength(RECORDINGS.length)

    // The guide's comes first: any other without words is a recording no lesson says.
    const field = screen.getAllByRole('textbox', { name: /What it says/ })[0]!
    fireEvent.change(field, { target: { value: 'Take notice of the hand.' } })
    fireEvent.blur(field)
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith({
        file: 'guide/take-notice-of-the-hand.webm',
        words: 'Take notice of the hand.',
      }),
    )
    await screen.findByText('Saved')
  })

  it('shows the words already typed, and says when they were not saved', async () => {
    vi.spyOn(api, 'listVoiceWords').mockResolvedValue({
      items: [{ file: 'guide/take-notice-of-the-hand.webm', words: 'Typed before.' }],
    })
    vi.spyOn(api, 'setVoiceWords').mockRejectedValue(new Error('offline'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<VoicesPanel />)
    const guide = (await screen.findByRole('heading', { name: /^Guide/ })).closest('section')!
    const field = within(guide).getByRole('textbox')
    expect((field as HTMLTextAreaElement).value).toBe('Typed before.')
    fireEvent.change(field, { target: { value: 'Changed.' } })
    fireEvent.blur(field)
    await within(guide).findByText('Not saved. Try again.')
  })
})
