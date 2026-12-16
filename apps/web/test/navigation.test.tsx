import { cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { pageActions, usePageStore, usePageSync } from '@/state/page-store'
import { useLearningStore } from '@/state/learning-store'
import { usePanelStore } from '@/state/panel-store'
import { useSongStore } from '@/state/song-store'
import { RunMeter } from '@/ui/RunMeter'

/**
 * The dashboard is the front door, and the address bar is where you are.
 *
 * Pinned because the page is held in the URL rather than in state alone: Back
 * has to leave an area for the dashboard, and leaving must not leave a song
 * that set itself playing again on the way back in.
 */

afterEach(() => {
  cleanup()
  globalThis.location.hash = ''
  usePanelStore.getState().close()
})

describe('moving between the dashboard and the areas', () => {
  it('opens on the dashboard', () => {
    expect(usePageStore.getState().page).toBe('dashboard')
  })

  it('opens an area by its address, and comes back to the dashboard', async () => {
    renderHook(() => usePageSync())

    pageActions.openArea('songs')
    await waitFor(() => expect(usePageStore.getState().page).toBe('area'))
    expect(globalThis.location.hash).toBe('#/songs')
    expect(useLearningStore.getState().topic).toBe('songs')

    pageActions.openDashboard()
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('stops a song that is playing when you leave for the dashboard', async () => {
    renderHook(() => usePageSync())
    pageActions.openArea('songs')
    await waitFor(() => expect(usePageStore.getState().page).toBe('area'))
    useSongStore.getState().setPlaying(true)

    pageActions.openDashboard()
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
    expect(useSongStore.getState().playing).toBe(false)
  })

  it('opens Songs on its chooser, and puts the chooser away on the way out', async () => {
    renderHook(() => usePageSync())

    pageActions.openArea('songs')
    await waitFor(() => expect(usePanelStore.getState().panel).toBe('library'))

    // Left open, it would be a dialog about songs over a lesson's staff.
    globalThis.location.hash =
      '#/piano-foundations/keyboard-layout/musical-alphabet/finding-c-and-f'
    await waitFor(() => expect(useLearningStore.getState().topic).toBe('lesson'))
    expect(usePanelStore.getState().panel).toBeNull()

    pageActions.openArea('songs')
    await waitFor(() => expect(usePanelStore.getState().panel).toBe('library'))
    pageActions.openDashboard()
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
    expect(usePanelStore.getState().panel).toBeNull()
  })

  it('opens the chooser again each time Songs is entered, with a song already open or not', async () => {
    renderHook(() => usePageSync())
    pageActions.openArea('songs')
    await waitFor(() => expect(usePanelStore.getState().panel).toBe('library'))
    usePanelStore.getState().close()

    // Asking for the area you are in is still arriving at it.
    pageActions.openArea('songs')
    await waitFor(() => expect(usePanelStore.getState().panel).toBe('library'))
  })

  it('treats an address that names no area as the dashboard', async () => {
    renderHook(() => usePageSync())
    pageActions.openArea('songs')
    await waitFor(() => expect(usePageStore.getState().page).toBe('area'))

    // Every area is open now, so the only way to miss is a name that is not one.
    globalThis.location.hash = '#/etudes'
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })
})

describe('the pages between the dashboard and the areas', () => {
  it('opens a category by its address, and one of its sections under it', async () => {
    renderHook(() => usePageSync())
    globalThis.location.hash = '#/chords-and-harmony'
    await waitFor(() => expect(usePageStore.getState().page).toBe('category'))
    expect(usePageStore.getState().category).toBe('chords-and-harmony')

    // A section is no page of its own: it opens onto its stage.
    globalThis.location.hash = '#/chords-and-harmony/cadences'
    await waitFor(() => expect(usePageStore.getState().page).toBe('lesson'))
    expect(usePageStore.getState()).toMatchObject({
      category: 'chords-and-harmony',
      path: ['cadences'],
    })
  })

  it('opens a lesson as far down as its address goes, and stops where it names nothing', async () => {
    renderHook(() => usePageSync())
    globalThis.location.hash = '#/piano-foundations/keyboard-layout/white-and-black-keys'
    await waitFor(() => expect(usePageStore.getState().page).toBe('lesson'))
    expect(usePageStore.getState()).toMatchObject({
      category: 'piano-foundations',
      path: ['keyboard-layout', 'white-and-black-keys'],
    })

    // A lesson, four steps down.
    globalThis.location.hash =
      '#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups'
    await waitFor(() => expect(usePageStore.getState().path).toHaveLength(3))

    // A name that is no lesson of it: the page above, which is one.
    globalThis.location.hash = '#/piano-foundations/keyboard-layout/nonsense/two-black-key-groups'
    await waitFor(() => expect(usePageStore.getState().path).toEqual(['keyboard-layout']))
    expect(usePageStore.getState().page).toBe('lesson')
  })

  it('opens Training Camp at the address the old Practice page had', async () => {
    renderHook(() => usePageSync())
    globalThis.location.hash = '#/practice'
    await waitFor(() => expect(usePageStore.getState().page).toBe('category'))
    expect(usePageStore.getState()).toMatchObject({ category: 'training-camp', path: [] })

    // An old practice area under it names nothing there: Training Camp's own page.
    globalThis.location.hash = '#/practice/scales'
    await waitFor(() => expect(globalThis.location.hash).toBe('#/practice/scales'))
    expect(usePageStore.getState()).toMatchObject({
      page: 'category',
      category: 'training-camp',
      path: [],
    })
  })

  it('opens Hearing Direction’s lessons in Playing by Ear at the addresses they had in Intervals', async () => {
    renderHook(() => usePageSync())
    globalThis.location.hash =
      '#/scales-intervals-and-keys/intervals/hearing-direction/pitch-recognition'
    await waitFor(() =>
      expect(globalThis.location.hash).toBe('#/playing-by-ear/hearing-direction/pitch-recognition'),
    )
    expect(usePageStore.getState()).toMatchObject({
      page: 'lesson',
      category: 'playing-by-ear',
      path: ['hearing-direction', 'pitch-recognition'],
    })
  })

  it('opens a place that is not built by its address, as the page that says so', async () => {
    renderHook(() => usePageSync())
    // The places the bar along the bottom leads to that have nothing in them yet.
    for (const place of ['progress', 'search']) {
      globalThis.location.hash = `#/${place}`
      await waitFor(() => expect(usePageStore.getState().category).toBe(place))
      expect(usePageStore.getState()).toMatchObject({ page: 'category', path: [] })
    }
  })

  it('treats the address of a category there no longer is as the dashboard', async () => {
    renderHook(() => usePageSync())
    globalThis.location.hash = '#/chords-and-harmony'
    await waitFor(() => expect(usePageStore.getState().page).toBe('category'))

    globalThis.location.hash = '#/explore'
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('keeps Songs an area: the place in the bar that is one has no page of its own', async () => {
    renderHook(() => usePageSync())
    globalThis.location.hash = '#/songs'
    await waitFor(() => expect(usePageStore.getState().page).toBe('area'))
    expect(usePageStore.getState().category).toBeNull()
  })

  it('stops a song that is playing when you leave for a category’s page, as for the dashboard', async () => {
    renderHook(() => usePageSync())
    pageActions.openArea('songs')
    await waitFor(() => expect(usePageStore.getState().page).toBe('area'))
    useSongStore.getState().setPlaying(true)

    globalThis.location.hash = '#/practice-and-repertoire'
    await waitFor(() => expect(usePageStore.getState().page).toBe('category'))
    expect(useSongStore.getState().playing).toBe(false)
    expect(usePanelStore.getState().panel).toBeNull()
  })
})

describe('the run meter', () => {
  it('reports its progress as one smooth progress bar, with no lines between the notes', () => {
    const { container } = render(<RunMeter done={6} total={15} label="the scale" />)
    const bar = screen.getByRole('progressbar', { name: 'Progress through the scale' })
    expect(bar.getAttribute('aria-valuenow')).toBe('6')
    expect(bar.getAttribute('aria-valuemax')).toBe('15')
    expect(bar.style.getPropertyValue('--fill')).toBe('40%')
    expect(container.querySelector('[class*=segments]')).toBeNull()
    expect(container.textContent).toContain('6/15')
  })

  it('keeps count of mistakes after the bar, and says nothing when there are none', () => {
    const { rerender } = render(<RunMeter done={2} total={15} label="the scale" />)
    expect(screen.queryByLabelText(/mistake/)).toBeNull()
    rerender(<RunMeter done={2} total={15} mistakes={1} label="the scale" />)
    expect(screen.getByLabelText('1 mistake').getAttribute('title')).toBe('1 mistake')
  })
})
