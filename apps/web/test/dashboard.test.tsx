import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lessonAbout, loadLessons } from '@motius/shared'
import { AudioProvider } from '@/audio/AudioProvider'
import { MidiProvider } from '@/midi/MidiProvider'
import { BottomNav } from '@/components/BottomNav'
import { TopBar } from '@/components/TopBar'
import { Dashboard } from '@/features/areas/Dashboard'
import { closeLessons } from '@/features/areas/lesson-here'
import { LessonComplete } from '@/features/areas/LessonResults'
import {
  LessonIntro,
  LessonsDrawer,
  LessonSoon,
  ReadyToStart,
  openLessonAbout,
} from '@/features/areas/Lessons'
import { resultsActions, useResultsStore } from '@/features/areas/results-store'
import {
  CATEGORIES,
  findCategory,
  writtenLessons,
  type CategoryId,
  type Section,
} from '@/lib/outline/outline'
import { useHandsReminder } from '@/state/hands-reminder'
import { useLearningStore } from '@/state/learning-store'
import { usePlayRequest } from '@/state/play-request'
import { pageActions, usePageStore, usePageSync } from '@/state/page-store'
import { usePanelStore } from '@/state/panel-store'
import { useGoalsStore } from '@/state/goals-store'
import { useHistoryStore } from '@/state/history-store'
import { useRunHistory } from '@/components/use-run-history'
import { useViewStore } from '@/state/view-store'

/**
 * The dashboard and the pages under it.
 *
 * Nine categories, as the mock has them (new dashboard.png, 2026-10-12), in
 * place of the four there were; what those held filed under the nine; and a
 * page for each place that is not built yet. What is pinned is that every
 * place in the table can be reached and says where it is — a card that opens
 * nothing, or a page with no way back, is a dead end in the one part of the
 * app whose whole job is getting somewhere else.
 *
 * And that they are laid out as the mock has them: each place a numbered card,
 * and the bar along the bottom under all of it.
 */

const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function Pages() {
  usePageSync()
  useRunHistory()
  const page = usePageStore((state) => state.page)
  return (
    <QueryClientProvider client={queries}>
      <AudioProvider>
        <MidiProvider>
          <TopBar />
          {page === 'lesson' ? (
            <>
              <LessonsDrawer />
              <LessonIntro />
              <LessonComplete />
              <LessonSoon />
              <ReadyToStart />
            </>
          ) : (
            page !== 'area' && (
              <>
                <Dashboard />
                <BottomNav />
              </>
            )
          )}
        </MidiProvider>
      </AudioProvider>
    </QueryClientProvider>
  )
}

// Easiest first: playing before rhythm and reading (the user, 2026-11-26),
// then Training Camp's games (2026-12-02), and Playing by Ear beside them (2026-12-16).
const ELEVEN = [
  'Piano Foundations',
  'Scales, Intervals & Keys',
  'Chords & Harmony',
  'Piano Technique',
  'Musical Expression',
  'Structure & Styles',
  'Practice & Repertoire',
  'Rhythm & Timing',
  'Music Notation & Reading',
  'Training Camp',
  'Playing by Ear',
]

const cards = () =>
  [...document.querySelectorAll<HTMLElement>('.area-card__name')].map((name) => name.textContent)
const numbers = () =>
  [...document.querySelectorAll<HTMLElement>('.area-card__number')].map((n) => n.textContent)
// A card, and not the place of the same name in the bar along the bottom. By
// its name as written: `Cut time (2/2)` is not a pattern.
const card = (name: string) =>
  within(screen.getByRole('main')).getByRole('button', {
    name: new RegExp(`^(Open )?${name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`),
  })
// A section's stage: the list of its lessons, opened from the bar, the chapters
// they are in, and the one that is up.
const openList = () => {
  if (!document.querySelector('.lesson-list'))
    fireEvent.click(screen.getByRole('button', { name: / lessons$/ }))
}
const lessons = () => {
  openList()
  return [...document.querySelectorAll('.lesson-list ol .lesson-list__item')].map(
    (item) => item.lastChild!.textContent,
  )
}
const chapterTitles = () => {
  openList()
  return [...document.querySelectorAll('.lesson-list__chapter-title')].map(
    (title) => title.textContent,
  )
}
// Which lesson is up: the one the list marks.
const lessonUp = () => {
  openList()
  return document.querySelector('.lesson-list [aria-current="step"]')?.lastChild?.textContent
}
// A written lesson's introduction: the app's dialog, named for the lesson.
const intro = () => screen.queryByRole('dialog', { name: 'Two black keys' })
const intro3 = () => screen.queryByRole('dialog', { name: 'Three black keys' })
// A lesson's button, its chapter opened first where the list folds.
const lesson = (name: string) => {
  openList()
  const list = within(screen.getByRole('navigation', { name: 'Lessons' }))
  const named = {
    name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$`),
  }
  for (const fold of document.querySelectorAll('.lesson-list__fold[aria-expanded="false"]')) {
    if (list.queryByRole('button', named)) break
    fireEvent.click(fold)
  }
  return list.getByRole('button', named)
}
// A folded list's chapters, by name.
const foldNames = () =>
  [...document.querySelectorAll('.lesson-list__fold')].map(
    (fold) => fold.firstElementChild!.nextElementSibling!.textContent,
  )
const trail = () =>
  [...document.querySelectorAll('.top-bar__trail > :not(svg)')].map((step) => step.textContent)
const at = async (hash: string) =>
  waitFor(() => expect(globalThis.location.hash).toBe(hash), { timeout: 3000 })
const category = (id: CategoryId) => findCategory(id)!

beforeEach(() => {
  globalThis.location.hash = ''
  // Start begins at once: the reminder before falling notes has its own test.
  useHandsReminder.setState({ show: false, waiting: null })
  usePageStore.setState({ page: 'dashboard', category: null, path: [] })
  // A lesson's stage is what was last open, as it is when the app is first started.
  useLearningStore.getState().setTopic('lesson')
})
afterEach(() => {
  cleanup()
  globalThis.location.hash = ''
  usePanelStore.getState().close()
})

describe('the dashboard', () => {
  it('has the eleven categories, each a name and a line about it, the course’s numbered', () => {
    render(<Pages />)
    expect(cards()).toEqual(ELEVEN)
    // The course's nine, numbered; Training Camp and Playing by Ear, off its path, are not.
    expect(numbers()).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09'])
    for (const name of ['Training Camp', 'Playing by Ear']) {
      expect(card(name).querySelector('.area-card__number')).toBeNull()
      expect(card(name).hasAttribute('data-optional')).toBe(true)
    }
    expect(card('Piano Foundations').hasAttribute('data-optional')).toBe(false)
    // The number is the order, which a reader of the page already has.
    for (const number of document.querySelectorAll('.area-card__number'))
      expect(number.getAttribute('aria-hidden')).toBe('true')
    // What is in a category is on its page, not listed on its card.
    for (const { label, description } of CATEGORIES) {
      expect(card(label).querySelector('.area-card__description')!.textContent).toBe(description)
      expect(card(label).querySelectorAll('ul, li, .area-card__inside')).toHaveLength(0)
    }
    expect(screen.queryByText('Fingering Exercises')).toBeNull()
  })

  it('gives the icons five colors in turn: no neighbor in a row or a column shares one', () => {
    const accents = CATEGORIES.map((category) => category.accent)
    expect(new Set(accents.slice(0, 5)).size).toBe(5)
    // Three to a row, or two: the card beside, and the one under it.
    for (const [at, accent] of accents.entries())
      for (const step of [1, 2, 3])
        if (accents[at + step]) expect(accents[at + step]).not.toBe(accent)
  })

  it('has none of the four categories there were: what they held is under the nine', () => {
    render(<Pages />)
    for (const gone of ['Songs', 'Lessons', 'Explore', 'Practice'])
      expect(cards()).not.toContain(gone)
    expect(findCategory('listen')).toBeNull()
  })

  it('is named in the bar, and has no heading or other words of its own', () => {
    render(<Pages />)
    const headings = screen.getAllByRole('heading')
    expect(headings.map((heading) => heading.textContent)).toEqual(['Dashboard'])
    expect(headings[0]!.closest('.top-bar')).not.toBeNull()
    expect(screen.queryByText(/Pick an area/)).toBeNull()
    expect(screen.queryByText(/New to this/)).toBeNull()
    // The page still says what it is, to something that cannot see the bar.
    expect(screen.getByRole('main').getAttribute('aria-label')).toBe('Dashboard')
  })

  it('has every one of the ten laid out: each opens onto its sections', () => {
    render(<Pages />)
    for (const name of ELEVEN) expect(card(name).getAttribute('title')).toBe(`Open ${name}`)
    for (const { sections } of CATEGORIES) expect(sections.length).toBeGreaterThan(0)
    // Nothing on a card sets one apart: no status, no other ring.
    expect(document.querySelectorAll('.area-card__status, [data-coming]')).toHaveLength(0)
  })

  it('opens a category with something in it onto its page', async () => {
    render(<Pages />)
    fireEvent.click(card('Chords & Harmony'))
    await at('#/chords-and-harmony')
    expect(usePageStore.getState()).toMatchObject({
      page: 'category',
      category: 'chords-and-harmony',
    })
  })
})

describe('a category’s page', () => {
  const open = async (id: CategoryId) => {
    render(<Pages />)
    act(() => pageActions.openCategory(category(id)))
    await at(`#/${id}`)
  }

  it('lists its sections, numbered, with the logo as the way back to the dashboard', async () => {
    await open('chords-and-harmony')
    expect(cards()).toEqual(Object.keys(CHORDS))
    expect(numbers()).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09'])
    expect(trail()).toEqual(['Chords & Harmony'])
    expect(screen.getByRole('heading', { name: 'Chords & Harmony' })).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: 'Motius: dashboard' }))
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('keeps an outlined category to its outline: the practice areas it held are not on it', async () => {
    await open('scales-intervals-and-keys')
    expect(cards()).toEqual(Object.keys(SCALES_KEYS))
    expect(cards()).not.toContain('Scales')
    cleanup()

    // Cadences is a section of its own here: it opens onto the lessons about them.
    await open('chords-and-harmony')
    fireEvent.click(card('Cadences'))
    await at('#/chords-and-harmony/cadences')
    expect(usePageStore.getState().page).toBe('lesson')
    expect(lessons()).toEqual(CHORDS.Cadences)
  })
})

/**
 * Piano Foundations, as the user outlined it (2026-10-12): four sections, two
 * of them in topics, and the lessons under those. The outline is the user's,
 * word for word and in their order, and the table has to be that outline — not
 * one like it.
 */
const FOUNDATIONS = {
  'Keyboard Layout': {
    'White and black keys': [
      'Two black keys',
      'Three black keys',
      'Black-key pattern',
      'Black-key song: Hot Cross Buns',
    ],
    'Musical alphabet': ['Notes A to G', 'Notes A to G Higher Octave', 'Finding C and F'],
    'Keyboard navigation': [
      'Finding Middle C',
      'Finding any white key',
      'Left and right',
      'Octaves',
    ],
  },
  'Fingers & Hands': {
    'Finger numbering': [
      'Right hand: Goin’ Home',
      'Right hand: Rousseau’s melody',
      'Right hand: Jingle Bells',
      'Left hand: When the Saints',
      'Left hand: A-Working on the Railroad',
      'Left hand: Lightly Row',
    ],
    'Starting positions': [
      'C position: Ode to Joy',
      'C position: Outshine the Sun',
      'C position: Love Somebody',
      'Middle C: Amazing Grace',
      'Middle C: When the Train Comes Along',
      'Middle C: Yankee Doodle',
    ],
  },
  'First Notes': [
    'Both Hands on C',
    'Steps and Skips: Key of C',
    'Mixing Steps and Skips: Key of C',
    'Same Pattern, Any Key',
    'Pattern 1: Key of C',
    'Pattern 2: Key of C',
    'Patterns 1 and 2: Key of C',
    'Pattern 4: Key of C',
    'Your First Melody: Key of C',
  ],
}

/** Music Notation & Reading, as outlined the same day. A name with `[]` under it is a lesson among topics. */
const NOTATION = {
  'Musical Staff': {
    'Staff lines and spaces': [],
    'Treble clef': ['Line notes', 'Space notes'],
    'Bass clef': ['Line notes', 'Space notes'],
    'Grand staff': ['Treble and bass together', 'Middle C on the staff'],
    'Ledger lines': ['Above the staff', 'Below the staff'],
  },
  'Notes & Notation': [
    'Note heads',
    'Stems',
    'Flags',
    'Beams',
    'Note placement',
    'Notes written simultaneously',
    'Stem direction',
  ],
  'Musical Symbols': {
    Accidentals: ['Sharps', 'Flats', 'Naturals', 'Enharmonic notes'],
    'Key signatures': [],
    'Bar lines': ['Single bar lines', 'Double bar lines', 'Final bar lines'],
    'Repetition symbols': [
      'Repeat signs',
      'First and second endings',
      'Da Capo',
      'Dal Segno',
      'Fine',
      'Coda',
    ],
    'Additional symbols': ['Ties', 'Slurs', 'Fermatas', '8va and 8vb'],
  },
  'Sight-Reading': [
    'Recognizing notes',
    'Reading treble clef',
    'Reading bass clef',
    'Reading both staves',
    'Reading intervals',
    'Repeated notes',
    'Recognizing melodic patterns',
    'Reading ahead',
    'Reading unfamiliar music',
    'Reading chords on the staff',
    'Sight-reading challenges',
  ],
  'Music Writing': [
    'Writing notes',
    'Writing accidentals',
    'Writing key signatures',
    'Writing simple melodies',
    'Writing two-part music',
    'Letters to notes',
    'Transcribing melodies',
    'Harmonic dictation',
  ],
}

/** Rhythm & Timing, likewise. */
const RHYTHM = {
  'Beat & Counting': [
    'Understanding pulse',
    'Strong and weak beats',
    'Counting beats',
    'Counting aloud',
    'Subdividing beats',
    'Steady pulse',
  ],
  'Tempo & Metronome': [
    'Understanding tempo',
    'Beats per minute (BPM)',
    'Using a metronome',
    'Slow and fast tempos',
    'Steady timing',
    'Changing tempo',
  ],
  'Time Signatures': {
    'Measures and bar lines': [],
    'Simple meter': ['2/4', '3/4', '4/4'],
    'Compound meter': ['6/8'],
    'Common time': [],
    'Cut time (2/2)': [],
    'Changing time signatures': [],
    'Beat groupings': [],
  },
  'Note Values': {
    'Whole notes': [],
    'Half notes': [],
    'Quarter notes': [],
    'Eighth notes': [],
    'Sixteenth notes': [],
    'Dotted notes': ['Dotted half notes', 'Dotted quarter notes', 'Dotted eighth notes'],
    Triplets: [],
    'Note lengths': [],
  },
  Rests: [
    'Whole rests',
    'Half rests',
    'Quarter rests',
    'Eighth rests',
    'Sixteenth rests',
    'Dotted rests',
    'Counting silence',
  ],
  'Rhythm Patterns': [
    'Repeated rhythms',
    'Pickup measures',
    'Syncopation',
    'Swing rhythms',
    'Shuffle rhythms',
    'Dotted rhythms',
    'Triplet patterns',
    'Rhythmic accompaniment',
    'Independent rhythms',
  ],
  'Rhythm Exercises': [
    'Clapping rhythms',
    'Tapping beats',
    'Counting note values',
    'Recognizing rhythm patterns',
    'Metronome challenges',
    'Rhythms on the keys',
    'Beat recognition',
  ],
}

/** Scales, Intervals & Keys. */
const SCALES_KEYS = {
  Intervals: {
    'Half and whole steps': [
      'Half steps',
      'Half steps: one octave lower',
      'Half steps: one octave higher',
      'Whole steps',
      'Whole steps: one octave lower',
      'Whole steps: one octave higher',
      'Measuring distance in half steps',
      'Measuring distance in whole steps',
      'Sharps and flats',
    ],
    'Measuring intervals': ['Counting intervals', 'Melodic intervals', 'Harmonic intervals'],
    'Major scales': ['The C major scale', 'Major scale formula'],
    'Interval qualities': [
      'Major, minor and perfect intervals',
      'Augmented and diminished intervals',
      'Same key, new name',
      'Enharmonic intervals',
    ],
    'Interval relationships': [
      'Consonance',
      'Dissonance',
      'Interval inversions',
      'Simple intervals',
      'Compound intervals',
    ],
    'Interval ear training': [
      'Recognizing ascending melodic intervals',
      'Recognizing descending melodic intervals',
      'Recognizing harmonic intervals',
      'Recognizing interval qualities by ear',
    ],
    'Putting it together': [
      'Interval recognition',
      'Play a melody by intervals',
      'Interval construction',
      'Playing intervals with both hands',
      'Interval challenge',
    ],
  },
  'Major Scales': [
    'Tetrachords',
    'Ascending and descending scales',
    'Major scale fingering',
    'All 12 major scales',
  ],
  'Scale Technique': [
    'Finger patterns',
    'Thumb passing',
    'One-octave scales',
    'Hands-separate scales',
    'Hands-together scales',
    'Parallel motion',
    'Two-octave scales',
    'Multiple-octave scales',
    'Contrary motion',
    'Chromatic warm-ups',
    'Scale speed and accuracy',
  ],
  'Minor Scales': [
    'Natural minor',
    'Minor scale formulas',
    'Minor scale fingering',
    'Harmonic minor',
    'Melodic minor',
  ],
  'Scale Degrees': [
    'Introduction to scale degrees',
    'Scale degree names',
    'The tonic',
    'The dominant and subdominant',
    'Stable and unstable scale degrees',
    'Tension and resolution',
    'Major and minor scale degrees',
    'Identifying scale degrees',
  ],
  'Keys & Tonality': [
    'Tonics and tonal centers',
    'Major keys',
    'Key signatures',
    'Minor keys',
    'Relative major and minor',
    'Parallel major and minor',
    'Transposition',
    'Enharmonic keys',
    'Modulation',
  ],
  'Circle of Fifths': [
    'Circle construction',
    'Moving by fifths',
    'Moving by fourths',
    'Order of sharps',
    'Order of flats',
    'Identifying key signatures',
    'Closely related keys',
    'Dominant relationships',
    'Subdominant relationships',
  ],
  'Diatonic Modes': [
    'Ionian',
    'Dorian',
    'Phrygian',
    'Lydian',
    'Mixolydian',
    'Aeolian',
    'Locrian',
    'Mode construction',
    'Mode relationships',
  ],
  'Additional Scales': [
    'Major pentatonic',
    'Minor pentatonic',
    'Blues scales',
    'Chromatic scales',
    'Whole-tone scales',
  ],
}

/** Chords & Harmony. */
const CHORDS = {
  'Chord Foundations': [
    'What is a chord?',
    'Root notes',
    'Chord tones',
    'Intervals within chords',
    'Chord construction formulas',
    'Diatonic harmony',
  ],
  Triads: {
    'Major triads': [],
    'Minor triads': [],
    'Diminished triads': [],
    'Augmented triads': [],
    'Suspended chords': ['Sus2', 'Sus4'],
    'Diatonic triads': [],
    'Major and minor recognition': [],
  },
  'Sevenths & Beyond': [
    'Dominant seventh',
    'Major seventh',
    'Minor seventh',
    'Diminished seventh',
    'Half-diminished seventh',
    'Sixth chords',
    'Ninth chords',
    'Eleventh chords',
    'Thirteenth chords',
  ],
  'Chord Inversions': [
    'Root position',
    'First inversion',
    'Second inversion',
    'Third inversion',
    'Inverting major triads',
    'Inverting minor triads',
    'Inverting seventh chords',
    'Smooth inversions',
  ],
  'Chord Voicings': [
    'Closed-position chords',
    'Open-position chords',
    'Block chords',
    'Broken chords',
    'Rolled chords',
    'Slash chords',
    'Two-handed voicings',
    'Chord extensions',
    'Voice leading',
  ],
  'Chord Progressions': {
    'Roman numeral notation': [],
    'Primary chords': ['I', 'IV', 'V', 'V7'],
    'Common progressions': ['I–IV–V', 'I–V–vi–IV', 'ii–V–I', '12-bar blues'],
    'Circle-of-fifths progressions': [],
    Turnarounds: [],
    'Chord substitutions': [],
    'Progressions in major keys': [],
    'Progressions in minor keys': [],
  },
  Cadences: [
    'Authentic cadences',
    'Perfect authentic cadences',
    'Imperfect authentic cadences',
    'Half cadences',
    'Plagal cadences',
    'Deceptive cadences',
    'Cadence recognition',
  ],
  'Harmonic Relationships': [
    'Chords built from scales',
    'Tonic function',
    'Dominant function',
    'Subdominant function',
    'Common tones',
    'Voice leading',
    'Shared chords',
    'Pivot chords',
    'Harmonic movement',
  ],
  'Chord Application': [
    'Reading chord symbols',
    'Reading chord charts',
    'Left-hand accompaniment',
    'Harmonizing melodies',
    'Changing chords smoothly',
    'Accompaniment in different keys',
    'Chords by ear',
    'Improvisation',
    'Chord-based improvisation',
  ],
}

/** Piano Technique. */
const TECHNIQUE = {
  Fingering: [
    'Finger independence',
    'Finger strength and control',
    'Finger crossing',
    'Finger substitution',
    'Alternative fingering',
    'Fingering for chords',
    'Fingering for arpeggios',
    'Fingering for melodies',
  ],
  'Hand Coordination': [
    'Right-hand exercises',
    'Left-hand exercises',
    'Hands-separate playing',
    'Hands-together playing',
    'Independent rhythms',
    'Melody with accompaniment',
    'G position',
    'Hand-position changes',
    'Extended hand positions',
    'Playing by feel',
    'Melody sharing between hands',
  ],
  'Technical Exercises': [
    'Five-finger exercises',
    'Hanon exercises',
    'Chromatic exercises',
    'Octave exercises',
    'Repeated-note exercises',
    'Chord exercises',
    'Inversion exercises',
    'Arpeggio exercises',
    'Speed and accuracy exercises',
    'Finger independence drills',
    'Etudes',
  ],
  'Ornaments & Effects': [
    'Grace notes',
    'Trills',
    'Turns',
    'Mordents',
    'Tremolos',
    'Glissandos',
    'Rolled chords',
    'Octave passages',
  ],
}

/** Musical Expression. */
const EXPRESSION = {
  Dynamics: [
    'Pianissimo (pp)',
    'Piano (p)',
    'Mezzo-piano (mp)',
    'Mezzo-forte (mf)',
    'Forte (f)',
    'Fortissimo (ff)',
    'Crescendo',
    'Diminuendo',
    'Dynamic contrast',
    'Melody and accompaniment balance',
  ],
  Articulation: [
    'Legato',
    'Staccato',
    'Tenuto',
    'Marcato',
    'Accents',
    'Slurs',
    'Contrasting articulation',
    'Touch control',
  ],
  'Musical Phrasing': [
    'Identifying phrases',
    'Phrase beginnings and endings',
    'Shaping melodies',
    'Musical breathing',
    'Lyrical playing',
    'Phrase development',
    'Expressive balance',
  ],
  'Tempo & Interpretation': {
    'Tempo markings': ['Largo', 'Adagio', 'Andante', 'Moderato', 'Allegretto', 'Allegro', 'Presto'],
    'Tempo changes': ['Accelerando', 'Ritardando', 'Rallentando', 'A tempo'],
    Rubato: [],
    Fermatas: [],
    'Expressive timing': [],
    'Character markings': [],
    'Musical interpretation': [],
  },
}

/** Structure & Styles. */
const STRUCTURE = {
  'Musical Structure': {
    Motifs: [],
    Melodies: [],
    Phrases: [],
    'Repetition and contrast': [],
    'Musical sequences': [],
    'Call and response': [],
    'Introductions and endings': [],
    'Verse and chorus': [],
    Bridges: [],
    Codas: [],
    'Musical forms': [
      'Binary (AB)',
      'Ternary (ABA)',
      'AABA',
      'Rondo',
      'Theme and variations',
      'Sonata form',
    ],
    'Canons and fugues': [],
    'Creating melodies': [],
    'Writing original songs': [],
    'Melody and lyrics': [],
  },
  'Musical Textures': [
    'Monophony',
    'Homophony',
    'Polyphony',
    'Melody and accompaniment',
    'Harmonized melodies',
    'Countermelodies',
    'Bass lines',
    'Two-part writing',
    'Basic arranging',
  ],
  'Accompaniment Patterns': [
    'Block-chord accompaniment',
    'Broken-chord accompaniment',
    'Arpeggiated accompaniment',
    'Root–fifth bass',
    'Alternating bass',
    'Walking bass',
    'Ostinato',
    'Alberti bass',
    'Stride piano',
    'Boogie-woogie patterns',
    'Rock and pop accompaniment',
  ],
  Arpeggios: [
    'Major arpeggios',
    'Minor arpeggios',
    'Diminished arpeggios',
    'Augmented arpeggios',
    'Seventh-chord arpeggios',
    'Ascending arpeggios',
    'Descending arpeggios',
    'One- and two-octave arpeggios',
    'Compound arpeggios',
    'Two-handed arpeggios',
  ],
  'Musical Styles': {
    Classical: ['Baroque', 'Classical period', 'Romantic', 'Contemporary classical'],
    Blues: ['Traditional blues', 'Boogie-woogie'],
    Jazz: ['Ragtime', 'Swing', 'Bebop', 'Contemporary jazz'],
    Rock: [],
    Pop: [],
    Country: [],
    Folk: [],
    Soul: [],
    Motown: [],
    Funk: [],
    Reggae: [],
    Waltz: [],
    Polka: [],
    Marches: [],
    Latin: [],
    'Film and contemporary music': [],
  },
  'Music History & Composers': [
    'Origins of the piano',
    'Evolution of piano music',
    'Historical music periods',
    'Major classical composers',
    'Modern composers',
    'Contemporary composers',
    'Film and TV composers',
    'Influences and traditions',
  ],
}

/** Practice & Repertoire. */
const REPERTOIRE = {
  'Practice Methods': [
    'Practice routines',
    'Short, consistent sessions',
    'Hands-separate practice',
    'Slow practice',
    'Metronome practice',
    'Gradual tempo increases',
    'Section-based practice',
    'Repetition and review',
    'Memorization',
    'Correcting difficult passages',
    'Backing-track practice',
  ],
  'Songs & Repertoire': [
    'Beginner songs',
    'Classical pieces',
    'Folk and traditional music',
    'Popular music',
    'Jazz and blues pieces',
    'Original compositions',
    'Duets',
    'Ensemble arrangements',
    'Play-along pieces',
    'Performance repertoire',
    'Melodies by ear',
    'Listening and imitation',
  ],
  'Progress & Assessment': [
    'Lesson completion',
    'Skill challenges',
    'Topic mastery',
    'Accuracy assessments',
    'Timing assessments',
    'Speed assessments',
    'Performance evaluations',
    'Learning milestones',
    'Achievements by level',
  ],
}

type Outline = readonly string[] | { readonly [label: string]: Outline }
/** The names under a place, as far down as they go: a list at the bottom, a table above it. */
const outlineOf = (sections: readonly Section[]): Outline =>
  sections.every((section) => !section.sections?.length)
    ? sections.map((section) => section.label)
    : Object.fromEntries(
        sections.map((section) => [section.label, outlineOf(section.sections ?? [])]),
      )

describe('Piano Foundations', () => {
  const foundations = () => category('piano-foundations')
  const open = async (hash: string) => {
    render(<Pages />)
    act(() => {
      globalThis.location.hash = hash
    })
    await at(hash)
    await waitFor(() => expect(usePageStore.getState().page).not.toBe('dashboard'))
  }

  it('is the outline it was given, in its order and its words', () => {
    expect(outlineOf(foundations().sections)).toEqual(FOUNDATIONS)
    // In the order written, which a table compared key by key would not say.
    expect(foundations().sections.map((section) => section.label)).toEqual(Object.keys(FOUNDATIONS))
  })

  it('has its three sections as cards, numbered, each with a line about it', async () => {
    await open('#/piano-foundations')
    expect(cards()).toEqual(Object.keys(FOUNDATIONS))
    expect(numbers()).toEqual(['01', '02', '03'])
    for (const name of Object.keys(FOUNDATIONS)) {
      expect(card(name).querySelector('.area-card__description')!.textContent).not.toBe('')
      expect(card(name).getAttribute('title')).toBe(`Open ${name}`)
    }
  })

  it('opens a section onto the stage, its topics as the chapters of its lessons', async () => {
    await open('#/piano-foundations')
    fireEvent.click(card('Keyboard Layout'))
    await at('#/piano-foundations/keyboard-layout')
    expect(usePageStore.getState()).toMatchObject({
      page: 'lesson',
      category: 'piano-foundations',
      path: ['keyboard-layout'],
    })
    const layout = FOUNDATIONS['Keyboard Layout']
    // More than ten lessons: folded, the first lesson's chapter open.
    expect(lessons()).toEqual(Object.values(layout)[0])
    expect(foldNames()).toEqual(Object.keys(layout))
    // On its first lesson, which is written: it says what it asks, and its
    // exercise is on the keys.
    expect(intro()!.textContent).toContain('Find the groups of two black keys')
    expect(lessonUp()).toBe('Two black keys')
    expect(useLearningStore.getState()).toMatchObject({
      topic: 'lesson',
      lesson: 'two-black-key-groups',
    })
    expect(useLearningStore.getState().exercise!.title).toBe('Two black keys')
    // The playing controls come with the workspace's chunk.
    expect(await screen.findByRole('radiogroup', { name: 'Mode' })).toBeDefined()

    // One not written yet has no introduction, only a tag that says so, and
    // leaves the keys clear to play.
    const unwritten = '#/music-notation-and-reading/musical-staff/staff-lines-and-spaces'
    act(() => {
      globalThis.location.hash = unwritten
    })
    await at(unwritten)
    expect(lessonUp()).toBe('Staff lines and spaces')
    expect(document.querySelector('.lesson-soon')!.textContent).toBe('Coming soon')
    expect(useLearningStore.getState()).toMatchObject({ lesson: null, exercise: null })
    expect(screen.queryByRole('radiogroup', { name: 'Mode' })).toBeNull()
    expect(trail()).toEqual(['Music Notation & Reading', 'Musical Staff', 'Staff lines and spaces'])
  })

  it('has Black-key pattern written: the twos and threes, a hand each', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open(
      '#/piano-foundations/keyboard-layout/white-and-black-keys/recognizing-keyboard-patterns',
    )
    const dialog = screen.getByRole('dialog', { name: 'Black-key pattern' })
    expect(dialog.textContent).toContain('Play the black keys pattern up the keyboard.')
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'keyboard-patterns' })
    expect(useLearningStore.getState().exercise!.pitchClasses).toEqual([1, 3, 6, 8, 10])
  })

  it('has Notes A to G written: the seven letters up from A, and A again', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/musical-alphabet/notes-a-through-g')
    const dialog = screen.getByRole('dialog', { name: 'Notes A to G' })
    expect(dialog.textContent).toContain('seven repeating note names')
    // No run finished yet: nothing to see results of.
    expect(within(dialog).queryByRole('button', { name: 'See results' })).toBeNull()
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'notes-a-through-g' })
    expect(
      useLearningStore
        .getState()
        .exercise!.steps.map((step) => step.label)
        .join(''),
    ).toBe('ABCDEFGA'.repeat(2))
  })

  it('has Notes A to G Higher Octave written: A to G again, an octave up, at its address from before', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/musical-alphabet/repeating-note-names')
    const dialog = screen.getByRole('dialog', { name: 'Notes A to G Higher Octave' })
    expect(dialog.textContent).toContain('seven repeating note names')
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'repeating-note-names' })
  })

  it('has Finding C and F written: every C, then every F', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/musical-alphabet/finding-c-and-f')
    const dialog = screen.getByRole('dialog', { name: 'Finding C and F' })
    expect(dialog.textContent).toContain('C is just left of every group of two')
    expect(useLearningStore.getState().exercise!.pitchClasses).toEqual([0, 5])
  })

  it('has Finding Middle C written: back to it from every other C', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/keyboard-navigation/finding-middle-c')
    const dialog = screen.getByRole('dialog', { name: 'Finding Middle C' })
    expect(dialog.textContent).toContain('returning to it from every other C')
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'finding-middle-c' })
  })

  it('has Locating notes written: every D and G, then E, A and B', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open(
      '#/piano-foundations/keyboard-layout/keyboard-navigation/locating-notes-across-the-keyboard',
    )
    const dialog = screen.getByRole('dialog', { name: 'Finding any white key' })
    expect(dialog.textContent).toContain('D is between the two black keys')
    expect(useLearningStore.getState().exercise!.pitchClasses).toEqual([2, 7, 4, 9, 11])
  })

  it('has Left and right written: right is higher, left is lower', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/keyboard-navigation/moving-left-and-right')
    const dialog = screen.getByRole('dialog', { name: 'Left and right' })
    expect(dialog.textContent).toContain('higher to the right and lower to the left')
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'moving-left-and-right' })
  })

  it('has Octaves written: eight keys, and a line an octave away', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/keyboard-navigation/recognizing-octaves')
    const dialog = screen.getByRole('dialog', { name: 'Octaves' })
    expect(dialog.textContent).toContain('from one C to the next')
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'recognizing-octaves' })
  })

  it('has Three black keys written: its introduction, and its exercise on the keys', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/three-black-key-groups')
    const dialog = screen.getByRole('dialog', { name: 'Three black keys' })
    expect(dialog.textContent).toContain('play each group together')
    expect(useLearningStore.getState()).toMatchObject({ lesson: 'three-black-key-groups' })
    expect(useLearningStore.getState().exercise!.pitchClasses).toEqual([6, 8, 10])
  })

  it('opens a section with no topics onto its lessons, with no chapters', async () => {
    await open('#/piano-foundations/playing-your-first-notes')
    expect(lessons()).toEqual(FOUNDATIONS['First Notes'])
    expect(chapterTitles()).toEqual([])
    expect(lessonUp()).toBe('Both Hands on C')
  })

  it('opens a topic’s address on its first lesson', async () => {
    await open('#/piano-foundations/keyboard-layout/musical-alphabet')
    expect(lessonUp()).toBe('Notes A to G')
    expect(lesson('Notes A to G').getAttribute('aria-current')).toBe('step')
  })

  it('gives each lesson an address that opens the stage on it', async () => {
    await open('#/piano-foundations/keyboard-layout/musical-alphabet/notes-a-through-g')
    expect(lessonUp()).toBe('Notes A to G')
    fireEvent.click(lesson('Octaves'))
    await at('#/piano-foundations/keyboard-layout/keyboard-navigation/recognizing-octaves')
    expect(lessonUp()).toBe('Octaves')
  })

  it('reads a lesson’s objective aloud as it opens, with a button to pause it and play on', async () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play)
    const pause = vi.mocked(HTMLMediaElement.prototype.pause)
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1))
    expect((play.mock.contexts[0] as HTMLAudioElement).src).toMatch(
      /\/narration\/two-black-key-groups\.webm$/,
    )
    const head = intro()!.querySelector('.lesson-intro__head')!
    expect(head.textContent).toContain('Your objective')

    fireEvent.click(within(intro()!).getByRole('button', { name: 'Pause' }))
    expect(pause).toHaveBeenCalled()
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Read the objective aloud' }))
    expect(play).toHaveBeenCalledTimes(2)

    // Quiet as the introduction closes.
    pause.mockClear()
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    expect(pause).toHaveBeenCalled()
  })

  it('has no button to read aloud where a lesson has no recording yet', async () => {
    // Every lesson has its recording now, so one is taken away for this.
    await loadLessons('whole-melody')
    const about = lessonAbout('whole-melody') as { narration?: string }
    const file = about.narration
    delete about.narration
    try {
      await open('#/piano-foundations/playing-your-first-notes/patterns-1-2-1-and-4-key-of-c')
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Your First Melody: Key of C' }),
        ).not.toBeNull(),
      )
      const dialog = screen.getByRole('dialog', { name: 'Your First Melody: Key of C' })
      expect(within(dialog).queryByRole('button', { name: /aloud|^Pause$/ })).toBeNull()
      expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
    } finally {
      about.narration = file
    }
  })

  it('introduces a written lesson until it is closed or a run starts, and not again for that lesson', async () => {
    await open('#/piano-foundations/keyboard-layout')
    // Where it is, what it asks, and how far through the section: the objective
    // says how to play it, with no How to play beside it.
    expect(intro()!.textContent).toContain('White and black keys')
    expect(intro()!.textContent).toContain('Lesson 1 of 11')
    expect(within(intro()!).getByRole('heading', { name: 'Your objective' })).toBeDefined()
    expect(within(intro()!).queryByRole('heading', { name: 'How to play' })).toBeNull()
    expect(
      within(intro()!).getByRole('progressbar', { name: 'Lessons played in Keyboard Layout' }),
    ).toBeDefined()
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    expect(intro()).toBeNull()
    cleanup()

    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    expect(intro()).not.toBeNull()
    // Its Start begins the run, in Learn where Explore has nothing to start.
    act(() => useLearningStore.getState().setMode('listen'))
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Start lesson' }))
    await waitFor(() => expect(intro()).toBeNull())
    expect(useLearningStore.getState()).toMatchObject({ mode: 'learn' })
    expect(useLearningStore.getState().session.status).toBe('running')
    act(() => useLearningStore.getState().reset())
    expect(intro()).toBeNull()
  })

  it('offers Start in a card on the stage once the introduction closes, for the mode chosen', async () => {
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    const card = () => screen.queryByRole('region', { name: /^Start / })
    // Not behind the introduction.
    expect(card()).toBeNull()
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    act(() => useLearningStore.getState().setMode('learn'))
    expect(card()!.textContent).toContain('Play each step. The lesson waits for you.')
    expect(within(card()!).getByRole('heading', { name: 'Lesson' })).toBeDefined()
    // The same card for every mode: Start says nothing of a lesson.
    act(() => useLearningStore.getState().setMode('listen'))
    expect(within(card()!).getByRole('heading', { name: 'Listen' })).toBeDefined()
    act(() => useLearningStore.getState().setMode('practice'))
    expect(within(card()!).getByRole('heading', { name: 'Practice' })).toBeDefined()
    // Start presses the bar's Play, which knows what each mode does.
    const asked = usePlayRequest.getState().asked
    fireEvent.click(within(card()!).getByRole('button', { name: 'Start' }))
    expect(usePlayRequest.getState().asked).toBe(asked + 1)
    // Gone once a run, or Listen's demonstration, is under way.
    act(() => useLearningStore.getState().start())
    expect(card()).toBeNull()
    act(() => useLearningStore.getState().reset())
    expect(card()).not.toBeNull()
    act(() => useLearningStore.getState().setDemoStep(0))
    expect(card()).toBeNull()
    act(() => useLearningStore.getState().setDemoStep(null))
    // Closed, it stays away until another mode is chosen.
    fireEvent.click(within(card()!).getByRole('button', { name: 'Close' }))
    expect(card()).toBeNull()
    act(() => useLearningStore.getState().setMode('learn'))
    expect(card()).not.toBeNull()
  })

  it('draws the hands under the reminder in Piano Foundations', async () => {
    // The hands say which is which, so the reminder says only what the numbers are.
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    const dialog = intro()!
    const reminder = dialog.querySelector('.lesson-intro__remember')!
    expect(reminder.textContent).toBe(
      'Remember: The numbers on each note represent which finger to use.',
    )
    expect(within(dialog).queryByRole('button', { name: /finger numbers/i })).toBeNull()
    // The drawing loads with the dialog: both hands captioned, no names or sentence.
    await waitFor(() => expect(dialog.textContent).toContain('Left hand'))
    expect(dialog.textContent).toContain('Right hand')
    expect(dialog.querySelectorAll('.finger-chart__number')).toHaveLength(10)
    expect(dialog.querySelector('.finger-chart__key')).toBeNull()
    expect(dialog.querySelector('.finger-chart__note')).toBeNull()
  })

  it('draws them under a lesson’s own reminder too', async () => {
    await open('#/piano-foundations/keyboard-layout/musical-alphabet/finding-c-and-f')
    const dialog = screen.getByRole('dialog', { name: 'Finding C and F' })
    expect(dialog.querySelector('.lesson-intro__remember')!.textContent).toBe(
      'Remember: C is just left of every group of two black keys, and F just left of every group of three.',
    )
    await waitFor(() => expect(dialog.textContent).toContain('Right hand'))
  })

  it('draws the hands in the interval lessons that are fingered', async () => {
    await open('#/playing-by-ear/hearing-direction/pitch-recognition')
    const heard = screen.getByRole('dialog', { name: 'Pitch recognition' })
    expect(heard.querySelector('.lesson-intro__remember')!.textContent).toBe(
      'Remember: The numbers on each note represent which finger to use.',
    )
    await waitFor(() => expect(heard.textContent).toContain('Right hand'))
  })

  it('offers no finger numbers on Half steps, where any finger will do', async () => {
    await open('#/scales-intervals-and-keys/intervals/half-and-whole-steps/half-steps')
    const steps = screen.getByRole('dialog', { name: 'Half steps' })
    expect(steps.querySelector('.lesson-intro__remember')).toBeNull()
    expect(steps.querySelector('.finger-chart')).toBeNull()
    expect(within(steps).queryByRole('button', { name: /finger numbers/i })).toBeNull()
  })

  it('offers no finger numbers on High or low?, answered Higher or Lower', async () => {
    await open('#/playing-by-ear/hearing-direction/high-and-low-pitch-recognition')
    const dialog = screen.getByRole('dialog', { name: 'High or low?' })
    expect(dialog.querySelector('.lesson-intro__remember')).toBeNull()
    expect(within(dialog).queryByRole('button', { name: /finger numbers/i })).toBeNull()
    expect(dialog.querySelector('.finger-chart')).toBeNull()
  })

  it('keeps the finger numbers a click away where the hands are not drawn', async () => {
    // After Piano Foundations: a button at the footer's start, not in the reminder.
    await open('#/scales-intervals-and-keys/intervals/measuring-intervals/melodic-intervals')
    const dialog = screen.getByRole('dialog', { name: 'Melodic intervals' })
    const reminder = dialog.querySelector('.lesson-intro__remember')!
    expect(reminder.textContent).not.toMatch(/finger numbers/i)
    expect(dialog.querySelector('.finger-chart')).toBeNull()
    const footer = dialog.querySelector('footer')!
    fireEvent.click(within(footer).getByRole('button', { name: 'Finger numbers' }))
    // A dialog of its own, over the introduction, which stays open under it.
    const chart = screen.getByRole('dialog', { name: 'Finger numbers' })
    expect(chart).not.toBe(dialog)
    // The chart loads the first time it opens.
    await waitFor(() => expect(chart.textContent).toContain('Left hand'))
    expect(chart.textContent).toContain('Right hand')
    expect(chart.textContent).toMatch(/1\s*thumb/)
    expect(chart.textContent).toMatch(/5\s*little finger/)
    // Escape closes the one on top, and only it.
    await waitFor(() => fireEvent.keyDown(document, { key: 'Escape' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Finger numbers' })).toBeNull())
    expect(screen.getByRole('dialog', { name: 'Melodic intervals' })).toBeTruthy()
  })

  it('shows a lesson’s introduction next time unless Show next time is unticked', async () => {
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
    await open('#/piano-foundations/keyboard-layout')
    const box = within(intro()!).getByRole('checkbox', {
      name: 'Show next time',
    })
    expect(box).toHaveProperty('checked', true)
    // Closed with the box ticked: back on the next visit.
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    cleanup()
    await open('#/piano-foundations/keyboard-layout')
    expect(intro()).not.toBeNull()

    // Unticked, then closed: the lesson opens straight on the stage from then on.
    fireEvent.click(within(intro()!).getByRole('checkbox', { name: 'Show next time' }))
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    cleanup()
    await open('#/piano-foundations/keyboard-layout')
    expect(intro()).toBeNull()

    // About this lesson on the bar opens it again, the box as it was left;
    // ticked again, the introduction is back on the next visit.
    fireEvent.click(screen.getByRole('button', { name: 'About this lesson' }))
    const again = within(intro()!).getByRole('checkbox', {
      name: 'Show next time',
    })
    expect(again).toHaveProperty('checked', false)
    fireEvent.click(again)
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    expect(intro()).toBeNull()
    cleanup()
    await open('#/piano-foundations/keyboard-layout')
    expect(intro()).not.toBeNull()
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
  })

  it('challenges a run under 90% to reach it, for the section’s gold badge', async () => {
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    useHistoryStore.setState({ runs: [] })
    useGoalsStore.setState({
      weeklyGoal: null,
      seenBadges: new Set(['course-first-steps']),
      loaded: true,
    })
    act(() => {
      const learning = useLearningStore.getState()
      learning.start()
      // A wrong key before each right one: well under 90%.
      for (const step of learning.exercise!.steps) {
        useLearningStore.getState().noteOn(step.notes[0]! - 1)
        for (const note of step.notes) useLearningStore.getState().noteOn(note)
      }
    })
    const done = screen.getByRole('dialog', { name: /^Lesson \d+ results$/ })
    await waitFor(() => expect(done.textContent).toContain('Challenge: 90% or better'))
    expect(done.textContent).toContain('to count it toward Keyboard Master')
  })

  it('ends a section’s last lesson with the way back to its unit', async () => {
    await open('#/piano-foundations/keyboard-layout/keyboard-navigation/recognizing-octaves')
    const octaves = screen.getByRole('dialog', { name: 'Octaves' })
    fireEvent.click(within(octaves).getByRole('button', { name: 'Close' }))
    act(() => {
      const learning = useLearningStore.getState()
      learning.start()
      for (const step of learning.exercise!.steps)
        for (const note of step.notes) useLearningStore.getState().noteOn(note)
    })
    const done = () => screen.queryByRole('dialog', { name: /^Lesson \d+ results$/ })
    expect(within(done()!).queryByRole('button', { name: 'Next lesson' })).toBeNull()
    fireEvent.click(within(done()!).getByRole('button', { name: 'Back to Piano Foundations' }))
    await at('#/piano-foundations')
    expect(done()).toBeNull()
  })

  it('beckons from the next section’s card after the last lesson, whatever was played before', async () => {
    // Octaves, the last of Keyboard Layout, with none of the lessons before it played.
    await open('#/piano-foundations/keyboard-layout/keyboard-navigation/recognizing-octaves')
    const intro = screen.getByRole('dialog', { name: 'Octaves' })
    fireEvent.click(within(intro).getByRole('button', { name: 'Close' }))
    act(() => {
      const learning = useLearningStore.getState()
      learning.start()
      for (const step of learning.exercise!.steps)
        for (const note of step.notes) useLearningStore.getState().noteOn(note)
    })
    const done = screen.getByRole('dialog', { name: /^Lesson \d+ results$/ })
    fireEvent.click(within(done).getByRole('button', { name: 'Back to Piano Foundations' }))
    await at('#/piano-foundations')
    expect(screen.getByTitle('Open Fingers & Hands').classList).toContain('area-card--beckon')
    // Once: it is not pointed to again.
    expect(useResultsStore.getState().nextUp).toBeNull()
  })

  it('ends a unit’s last section with the way Home, where no card beckons', async () => {
    // Your First Melody, the last lesson of Piano Foundations' last section.
    const foundations = category('piano-foundations')
    const last = writtenLessons()
      .filter((lesson) => lesson.category === foundations)
      .at(-1)!
    await open(`#/${last.key}`)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))
    act(() => {
      const learning = useLearningStore.getState()
      learning.start()
      for (const step of learning.exercise!.steps)
        for (const note of step.notes) useLearningStore.getState().noteOn(note)
    })
    const done = screen.getByRole('dialog', { name: /^Lesson \d+ results$/ })
    expect(within(done).queryByRole('button', { name: 'Back to Piano Foundations' })).toBeNull()
    fireEvent.click(within(done).getByRole('button', { name: 'Back to Home' }))
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
    // The next unit is the player's to pick.
    expect(document.querySelector('.area-card--beckon')).toBeNull()
    expect(useResultsStore.getState().nextUp).toBeNull()
  })

  it('reveals only a lesson’s badges in its results, never a game’s', async () => {
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    // Interval Rush's first wave cleared, its badge not shown yet.
    const rush = 'training-camp/intervals/interval-shatter'
    useHistoryStore.setState({
      runs: [
        {
          id: 'rush',
          at: Date.now(),
          kind: 'game',
          key: rush,
          title: 'Interval Rush',
          place: 'Training Camp',
          opens: `#/${rush}`,
          mode: 'practice',
          steps: 10,
          accuracy: 0.8,
          mistakes: 0,
          missed: 2,
          game: { score: 800, wave: 2, bestRun: 6, flawless: 0 },
        },
      ],
    })
    useGoalsStore.setState({ weeklyGoal: null, seenBadges: new Set(), loaded: true })
    act(() => {
      const learning = useLearningStore.getState()
      learning.start()
      for (const step of learning.exercise!.steps)
        for (const note of step.notes) useLearningStore.getState().noteOn(note)
    })
    const done = () => screen.getByRole('dialog', { name: /^Lesson \d+ results$/ })
    await waitFor(() => expect(done().textContent).toContain('Badge earned: First Steps'))
    expect(done().textContent).not.toContain('First Shatter')
    // Left for Game over to reveal.
    expect(useGoalsStore.getState().seenBadges.has('game-first-shatter')).toBe(false)
  })

  it('ends a lesson’s run in a dialog with the score, and goes again or on to the next lesson', async () => {
    await open('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    // The first lesson has none before it: its arrow back is there, dimmed.
    expect(
      within(intro()!).getByRole('button', { name: 'No lesson before this one' }),
    ).toHaveProperty('disabled', true)
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Close' }))
    // The walk through a lesson is called the lesson.
    expect(screen.getByRole('radio', { name: 'Lesson' })).toBeDefined()
    expect(screen.queryByRole('radio', { name: 'Learn' })).toBeNull()

    const finish = () =>
      act(() => {
        const learning = useLearningStore.getState()
        learning.start()
        for (const step of learning.exercise!.steps)
          for (const note of step.notes) useLearningStore.getState().noteOn(note)
      })
    const done = () => screen.queryByRole('dialog', { name: /^Lesson \d+ results$/ })

    useHistoryStore.setState({ runs: [] })
    useGoalsStore.setState({ weeklyGoal: null, seenBadges: new Set(), loaded: true })
    finish()
    // The first lesson finished earns the first badge, revealed here, once.
    await waitFor(() => expect(done()!.textContent).toContain('Badge earned: First Steps'))
    // The lesson by name, where it is in the section, and how many of the
    // section's lessons have been played.
    expect(within(done()!).getByText('Two black keys')).toBeDefined()
    expect(done()!.textContent).toContain('1 of 11 played')
    // And in blocks, one a lesson, the one played lit.
    const blocks = within(done()!).getByRole('progressbar', {
      name: 'Lessons played in Keyboard Layout',
    })
    expect(blocks.children).toHaveLength(11)
    expect(blocks.querySelectorAll('[data-done="true"]')).toHaveLength(1)
    // The lesson just finished is the white one.
    expect(blocks.children[0]!.getAttribute('data-current')).toBe('true')
    expect(done()!.querySelector('.lesson-results__ring')!.getAttribute('data-level')).toBe('good')
    // The score as a ring, and what the run was made of.
    expect(done()!.querySelector('.lesson-results__percent')!.textContent).toBe('100%')
    expect(done()!.textContent).toMatch(/\d+Groups played/)
    expect(done()!.textContent).toContain('0Wrong notes')
    // Kept the moment it ended, and its best said with the score.
    expect(done()!.textContent).toContain('100%Your best (1\u00a0try)')
    // Not also on the stage: the dialog is where a lesson's run ends.
    expect(document.querySelector('.run-complete')).toBeNull()
    // Put away, the results are one click from the lesson's introduction.
    act(() => resultsActions.close())
    expect(done()).toBeNull()
    act(() => openLessonAbout())
    fireEvent.click(within(intro()!).getByRole('button', { name: 'See results' }))
    expect(intro()).toBeNull()
    expect(done()).not.toBeNull()
    fireEvent.click(within(done()!).getByRole('button', { name: 'Try again' }))
    expect(done()).toBeNull()
    expect(useLearningStore.getState().session.status).toBe('running')

    finish()
    expect(done()!.textContent).toContain('100%Your best (2\u00a0tries)')
    await waitFor(() => expect(done()!.textContent).toContain('Next badge:'))
    expect(done()!.textContent).not.toContain('Badge earned')
    fireEvent.click(within(done()!).getByRole('button', { name: 'Next lesson' }))
    await at('#/piano-foundations/keyboard-layout/white-and-black-keys/three-black-key-groups')
    expect(done()).toBeNull()

    // And in the list of lessons, its best beside it; none beside one not played.
    fireEvent.click(within(intro3()!).getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'Keyboard Layout lessons' }))
    const list = screen.getByRole('dialog', { name: 'Keyboard Layout' })
    expect(within(list).getByRole('button', { name: /^Two black keys/ }).textContent).toContain(
      '100%',
    )
    expect(
      within(list).getByRole('button', { name: /^Three black keys/ }).textContent,
    ).not.toContain('%')

    // The introduction goes back to the lesson before.
    act(() => closeLessons())
    fireEvent.click(screen.getByRole('button', { name: 'About this lesson' }))
    fireEvent.click(
      within(intro3()!).getByRole('button', { name: 'Previous lesson: Two black keys' }),
    )
    await at('#/piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups')
    // …and goes on to the next one too.
    if (!intro()) fireEvent.click(screen.getByRole('button', { name: 'About this lesson' }))
    fireEvent.click(within(intro()!).getByRole('button', { name: 'Next lesson: Three black keys' }))
    await at('#/piano-foundations/keyboard-layout/white-and-black-keys/three-black-key-groups')
    useHistoryStore.setState({ runs: [] })
  })

  it('challenges the whole First Notes melody at 92 BPM, until it is played at it', async () => {
    await open('#/piano-foundations/playing-your-first-notes/patterns-1-2-1-and-4-key-of-c')
    const finish = () =>
      act(() => {
        const learning = useLearningStore.getState()
        learning.start()
        for (const step of learning.exercise!.steps)
          for (const note of step.notes) useLearningStore.getState().noteOn(note)
      })
    const done = () => screen.queryByRole('dialog', { name: /^Lesson \d+ results$/ })

    expect(useLearningStore.getState().targetBpm).toBe(72)
    finish()
    await waitFor(() =>
      expect(done()!.textContent).toContain('Turn the tempo up to 92 and try it again.'),
    )
    act(() => useLearningStore.getState().setTargetBpm(92))
    finish()
    await waitFor(() => expect(done()!.textContent).toContain('Challenge met: 92 BPM'))
  })

  it('opens the list from the bar, as a sheet from the right, and puts it away when one is picked', async () => {
    await open('#/piano-foundations/fingers-and-hand-positions')
    expect(document.querySelector('.lesson-list')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Fingers & Hands lessons' }))
    const sheet = screen.getByRole('dialog', { name: 'Fingers & Hands' })
    expect(sheet.textContent).toContain('12 lessons')
    // Its introduction hidden, so that nothing opens in the sheet's place.
    const lightlyRow =
      'piano-foundations/fingers-and-hand-positions/finger-numbering/left-hand-lightly-row'
    globalThis.localStorage.setItem('motius.lesson-intros-hidden', JSON.stringify([lightlyRow]))
    fireEvent.click(within(sheet).getByRole('button', { name: 'Left hand: Lightly Row' }))
    await at(`#/${lightlyRow}`)
    expect(screen.queryByRole('dialog')).toBeNull()
    globalThis.localStorage.removeItem('motius.lesson-intros-hidden')
  })

  it('makes every step of the way down a way back to it', async () => {
    await open('#/piano-foundations/fingers-and-hand-positions/starting-positions/c-position')
    expect(lessonUp()).toBe('C position: Ode to Joy')
    expect(trail()).toEqual(['Piano Foundations', 'Fingers & Hands', 'C position: Ode to Joy'])
    const bar = within(screen.getByRole('navigation', { name: 'You are here' }))
    // The unit leads with its books, which stay when the bar folds its name away.
    const unit = bar.getByRole('button', { name: 'Piano Foundations' })
    expect(unit.querySelector('.lucide-library-big')).not.toBeNull()

    fireEvent.click(unit)
    await at('#/piano-foundations')
    expect(cards()).toEqual(Object.keys(FOUNDATIONS))
    fireEvent.click(screen.getByRole('button', { name: 'Motius: dashboard' }))
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('says how far up each step back is, for the bar to fold the furthest first', async () => {
    await open('#/piano-foundations/keyboard-layout/musical-alphabet/finding-c-and-f')
    const steps = [...document.querySelectorAll<HTMLElement>('.top-bar__crumb')].map((step) => [
      step.textContent,
      step.dataset.up,
    ])
    expect(steps).toEqual([
      ['Piano Foundations', '2'],
      ['Keyboard Layout', '1'],
    ])
  })
})

describe('the categories outlined after it', () => {
  const open = async (hash: string) => {
    render(<Pages />)
    act(() => {
      globalThis.location.hash = hash
    })
    await at(hash)
    await waitFor(() => expect(usePageStore.getState().page).not.toBe('dashboard'))
  }
  /** Every name in order, a level at a time: what a table compared key by key does not check. */
  const inOrder = (sections: readonly Section[]): unknown[] =>
    sections.map((section) =>
      section.sections?.length ? [section.label, inOrder(section.sections)] : section.label,
    )
  const written = (outline: Outline): unknown[] =>
    Array.isArray(outline)
      ? [...outline]
      : Object.entries(outline).map(([label, under]) =>
          Array.isArray(under) && under.length === 0 ? label : [label, written(under)],
        )

  it.each([
    ['music-notation-and-reading', NOTATION],
    ['rhythm-and-timing', RHYTHM],
    ['scales-intervals-and-keys', SCALES_KEYS],
    ['chords-and-harmony', CHORDS],
    ['piano-technique', TECHNIQUE],
    ['musical-expression', EXPRESSION],
    ['musical-structure-and-styles', STRUCTURE],
    ['practice-and-repertoire', REPERTOIRE],
  ] as const)('%s is the outline it was given, in its order and its words', (id, outline) => {
    expect(outlineOf(category(id).sections)).toEqual(outline)
    expect(inOrder(category(id).sections)).toEqual(written(outline))
  })

  it.each([
    ['piano-foundations', 32],
    ['music-notation-and-reading', 53],
    ['rhythm-and-timing', 54],
    ['scales-intervals-and-keys', 92],
    ['chords-and-harmony', 79],
    ['piano-technique', 38],
    ['musical-expression', 41],
    ['musical-structure-and-styles', 81],
    ['practice-and-repertoire', 32],
  ] as const)('%s has every one of its %i lessons still to come', (id, count) => {
    const leaves = (sections: readonly Section[]): Section[] =>
      sections.flatMap((section) =>
        section.sections?.length ? leaves(section.sections) : [section],
      )
    const lessons = leaves(category(id).sections)
    expect(lessons).toHaveLength(count)
    // Its name, and nothing to open yet — but for the lessons written. A line
    // about it only where the outline gave one, as Scale Degrees' and Interval
    // relationships' lessons have.
    const described: readonly string[] = [
      ...SCALES_KEYS['Scale Degrees'],
      ...SCALES_KEYS.Intervals['Interval relationships'],
    ]
    for (const lesson of lessons.filter((entry) => !entry.exercise)) {
      expect(lesson.opens).toBeUndefined()
      if (described.includes(lesson.label)) expect(lesson.description).toBeTruthy()
      else expect(lesson.description).toBeUndefined()
    }
  })

  it('has Music Notation & Reading’s five sections as cards, and Rhythm & Timing’s seven', async () => {
    await open('#/music-notation-and-reading')
    expect(cards()).toEqual(Object.keys(NOTATION))
    expect(numbers()).toEqual(['01', '02', '03', '04', '05'])
    cleanup()

    await open('#/rhythm-and-timing')
    expect(cards()).toEqual(Object.keys(RHYTHM))
    expect(numbers()).toEqual(['01', '02', '03', '04', '05', '06', '07'])
  })

  it('folds a long list’s chapters, one open at a time, the lesson up’s first', async () => {
    await open('#/scales-intervals-and-keys/intervals')
    openList()
    const folds = () =>
      [...document.querySelectorAll<HTMLButtonElement>('.lesson-list__fold')].map((fold) => [
        fold.firstElementChild!.nextElementSibling!.textContent,
        fold.getAttribute('aria-expanded'),
      ])
    const names = Object.keys(SCALES_KEYS.Intervals)
    expect(folds()).toEqual(names.map((name, index) => [name, String(index === 0)]))
    // Only the open chapter's lessons are in the list, each with how many are done.
    expect(lessons()).toEqual(SCALES_KEYS.Intervals['Half and whole steps'])
    expect(
      screen.getByRole('button', { name: /^Interval qualities,\s?0 \/ 4\s?done$/ }),
    ).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: /^Interval qualities/ }))
    expect(folds().filter(([, expanded]) => expanded === 'true')).toEqual([
      ['Interval qualities', 'true'],
    ])
    expect(lessons()).toEqual(SCALES_KEYS.Intervals['Interval qualities'])

    // Closed again, nothing is open.
    fireEvent.click(screen.getByRole('button', { name: /^Interval qualities/ }))
    expect(lessons()).toEqual([])
  })

  it('offers its game after the lessons, outside their chapters, and opens it in Training Camp', async () => {
    await open('#/scales-intervals-and-keys/intervals')
    openList()
    const play = screen.getByRole('button', { name: 'Play Interval Rush' })
    // Last in the list, in no chapter, a game's icon before its name.
    expect(play.closest('.lesson-list__chapter')).toBeNull()
    expect(play.parentElement?.lastElementChild).toBe(play)
    expect(play.querySelector('svg.lucide-gamepad-2, svg.lucide-gamepad2')).not.toBeNull()
    fireEvent.click(play)
    await at('#/training-camp/intervals/interval-shatter')
    expect(document.querySelector('.lesson-list')).toBeNull()
  })

  it('folds a list of more than ten, as Keyboard Layout’s', async () => {
    await open('#/piano-foundations/keyboard-layout')
    openList()
    const folds = [...document.querySelectorAll('.lesson-list__fold')]
    expect(folds.map((fold) => fold.getAttribute('aria-expanded'))).toEqual([
      'true',
      'false',
      'false',
    ])
    expect(lessons()).toEqual(Object.values(FOUNDATIONS['Keyboard Layout'])[0])
  })

  it('keeps a list of ten or fewer open, as Note Values’ is', async () => {
    await open('#/rhythm-and-timing/note-values')
    openList()
    expect(document.querySelector('.lesson-list__fold')).toBeNull()
    expect(lessons()).toHaveLength(10)
  })

  it('has lessons and topics side by side where the outline does', async () => {
    await open('#/rhythm-and-timing/time-signatures')
    // A lesson of the section's own, among its topics, is headed with the section's name.
    expect(chapterTitles()).toEqual([
      'Time Signatures',
      'Simple meter',
      'Compound meter',
      'Time Signatures',
    ])
    expect(lessons()).toEqual([
      'Measures and bar lines',
      '2/4',
      '3/4',
      '4/4',
      '6/8',
      'Common time',
      'Cut time (2/2)',
      'Changing time signatures',
      'Beat groupings',
    ])
  })

  it('gives a lesson named in figures an address', async () => {
    await open('#/rhythm-and-timing/time-signatures')
    fireEvent.click(lesson('3/4'))
    await at('#/rhythm-and-timing/time-signatures/simple-meter/3-4')
    expect(lessonUp()).toBe('3/4')
    expect(trail()).toEqual(['Rhythm & Timing', 'Time Signatures', '3/4'])
  })

  it('gives a lesson named in numerals or with a question mark an address of its own', async () => {
    await open('#/chords-and-harmony/chord-progressions/common-progressions')
    fireEvent.click(lesson('I–V–vi–IV'))
    await at('#/chords-and-harmony/chord-progressions/common-progressions/i-v-vi-iv')
    expect(lessonUp()).toBe('I–V–vi–IV')
    fireEvent.click(lesson('V7'))
    await at('#/chords-and-harmony/chord-progressions/primary-chords/v7')
    cleanup()

    await open('#/chords-and-harmony/chord-foundations')
    fireEvent.click(lesson('What is a chord?'))
    await at('#/chords-and-harmony/chord-foundations/what-is-a-chord')
  })

  it('gives a lesson named with a comma or a mark in brackets an address of its own', async () => {
    await open('#/practice-and-repertoire/practice-methods')
    fireEvent.click(lesson('Short, consistent sessions'))
    await at('#/practice-and-repertoire/practice-methods/short-consistent-sessions')
    cleanup()

    await open('#/musical-expression/dynamics')
    fireEvent.click(lesson('Mezzo-forte (mf)'))
    await at('#/musical-expression/dynamics/mezzo-forte-mf')
    cleanup()

    await open('#/musical-structure-and-styles/musical-styles/classical')
    expect(lessonUp()).toBe('Baroque')
  })

  it('keeps apart two lessons of the same name under different topics', async () => {
    await open('#/music-notation-and-reading/musical-staff/bass-clef/line-notes')
    expect(lessonUp()).toBe('Line notes')
    openList()
    const current = document.querySelector('[aria-current="step"]')!
    expect(current.closest('section')!.querySelector('h3')!.textContent).toBe('Bass clef')
  })

  it('has a topic wear its section’s icon and color unless it was given its own', () => {
    const staff = category('music-notation-and-reading').sections[0]!
    for (const under of staff.sections!) {
      expect(under.icon).toBe(staff.icon)
      expect(under.accent).toBe(staff.accent)
    }
    const symbols = category('music-notation-and-reading').sections[2]!
    const [accidentals, keySignatures] = symbols.sections!
    expect(accidentals!.icon).not.toBe(symbols.icon)
    expect(accidentals!.accent).toBe(symbols.accent)
    expect(keySignatures!.icon).toBe(symbols.icon)
    // And a lesson wears its topic's.
    expect(accidentals!.sections![0]!.icon).toBe(accidentals!.icon)
  })
})

describe('the bar along the bottom', () => {
  const bar = () => within(screen.getByRole('navigation', { name: 'Primary' }))
  const here = () =>
    bar()
      .getAllByRole('button')
      .filter((item) => item.getAttribute('aria-current') === 'page')
      .map((item) => item.textContent)

  it('has the six places, in their order, each with its word', () => {
    render(<Pages />)
    expect(
      bar()
        .getAllByRole('button')
        .map((item) => item.textContent),
    ).toEqual(['Home', 'Progress', 'Songs', 'Training', 'Journey', 'Search'])
    expect(here()).toEqual(['Home'])
  })

  it('keeps Home marked on a category’s page, which is a page under the dashboard', async () => {
    render(<Pages />)
    fireEvent.click(card('Chords & Harmony'))
    await at('#/chords-and-harmony')
    expect(here()).toEqual(['Home'])

    fireEvent.click(bar().getByRole('button', { name: 'Home' }))
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('opens Training on Training Camp, and marks it there', async () => {
    render(<Pages />)
    fireEvent.click(bar().getByRole('button', { name: 'Training' }))
    await at('#/training-camp')
    expect(here()).toEqual(['Training'])
    expect(cards()).toEqual(category('training-camp').sections.map(({ label }) => label))
  })

  it('takes the old Practice address to Training Camp’s, and marks Training', async () => {
    render(<Pages />)
    act(() => {
      globalThis.location.hash = '#/practice'
    })
    await waitFor(() => expect(usePageStore.getState().category).toBe('training-camp'))
    // Written over, so the address says where you are and Back skips the old one.
    expect(globalThis.location.hash).toBe('#/training-camp')
    expect(here()).toEqual(['Training'])
  })

  it('opens Progress on the first lesson not finished, in the course’s order', async () => {
    const first = 'piano-foundations/keyboard-layout/white-and-black-keys/two-black-key-groups'
    const run = (key: string) => ({
      id: key,
      at: Date.now(),
      kind: 'lesson' as const,
      key,
      title: 'A lesson',
      place: 'Piano Foundations',
      opens: `#/${key}`,
      mode: 'learn' as const,
      bpm: 60,
      steps: 4,
      accuracy: 1,
      mistakes: 0,
      missed: 0,
    })
    useHistoryStore.setState({ runs: [], lessonsResetAt: null })
    render(<Pages />)
    fireEvent.click(bar().getByRole('button', { name: 'Progress' }))
    await at(`#/${first}`)

    // Finished, it is passed over for the one after it.
    act(() => {
      useHistoryStore.setState({ runs: [run(first)] })
      pageActions.openDashboard()
    })
    await at('#/')
    fireEvent.click(bar().getByRole('button', { name: 'Progress' }))
    await at('#/piano-foundations/keyboard-layout/white-and-black-keys/three-black-key-groups')
    act(() => useHistoryStore.setState({ runs: [] }))
  })

  it.each([
    ['Journey', '#/progress'],
    ['Search', '#/search'],
  ] as const)('opens %s on a page that says it is to come', async (name, hash) => {
    render(<Pages />)
    fireEvent.click(bar().getByRole('button', { name }))
    await at(hash)
    expect(here()).toEqual([name])
    expect(trail()).toEqual([name])

    const page = within(screen.getByRole('main'))
    expect(screen.getByRole('main').getAttribute('aria-label')).toBe(name)
    expect(page.getByText('Coming soon')).toBeDefined()
    fireEvent.click(page.getByRole('button', { name: 'Back to Dashboard' }))
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('opens Songs as the area it is, where the bar gives way to the keys', async () => {
    render(<Pages />)
    fireEvent.click(bar().getByRole('button', { name: 'Songs' }))
    await at('#/songs')
    expect(usePageStore.getState().page).toBe('area')
    expect(screen.queryByRole('navigation', { name: 'Primary' })).toBeNull()
  })
})

describe('the next badge on the bar', () => {
  const chip = () => screen.queryByRole('button', { name: /^Next badge: / })

  it('is on the bar where there is no music to play, opens Journey, and is not on Journey', async () => {
    useHistoryStore.setState({ runs: [], lessonsResetAt: null })
    useGoalsStore.setState({ weeklyGoal: null, seenBadges: new Set(), loaded: true })
    render(<Pages />)
    await waitFor(() => expect(chip()).not.toBeNull())
    expect(chip()!.getAttribute('aria-label')).toMatch(/^Next badge: First Steps\./)
    fireEvent.click(chip()!)
    await at('#/progress')
    expect(chip()).toBeNull()

    act(() => pageActions.openArea('songs'))
    await at('#/songs')
    expect(chip()).toBeNull()
  })
})

describe('the menu', () => {
  it('keeps the dashboard’s places off the menu: it has the way home and the app’s tools', async () => {
    render(<Pages />)
    act(() => pageActions.openArea('songs'))
    await at('#/songs')

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    const menu = within(screen.getByRole('menu'))
    for (const place of ['Songs', 'Training', ...ELEVEN])
      expect(menu.queryByRole('menuitemradio', { name: place })).toBeNull()
    expect(menu.queryByRole('menuitem', { name: 'Fundamentals' })).toBeNull()
    expect(menu.getByRole('menuitem', { name: 'Keyboard & MIDI setup' })).toBeDefined()

    // Dashboard on every screen, just above the keyboard's setup.
    const items = [...screen.getByRole('menu').querySelectorAll('[role^="menuitem"]')].map(
      (item) => item.textContent,
    )
    expect(items.indexOf('Dashboard')).toBe(items.indexOf('Keyboard & MIDI setup') - 1)
    fireEvent.click(menu.getByRole('menuitemradio', { name: 'Dashboard' }))
    await waitFor(() => expect(usePageStore.getState().page).toBe('dashboard'))
  })

  it('has a MIDI keyboard button whose light flashes until one is connected, and opens the setup', async () => {
    render(<Pages />)
    act(() => pageActions.openArea('songs'))
    await at('#/songs')
    const button = screen.getByRole('button', { name: 'Connect a MIDI keyboard' })
    expect(button.querySelector('.midi-status__dot')!.getAttribute('data-connected')).toBe('false')
    fireEvent.click(button)
    expect(usePanelStore.getState().panel).toBe('devices')
    act(() => usePanelStore.getState().close())
  })

  it('has one View menu on every screen: above the keys, hands, film and theme, each kept', async () => {
    render(<Pages />)
    // On the dashboard too: how things look is the same choice everywhere.
    fireEvent.click(screen.getByRole('button', { name: 'View' }))
    let menu = within(screen.getByRole('menu'))
    for (const item of ['Staff', 'Falling notes', 'None', 'Fireplace', 'Peaceful', 'Dark Concert'])
      expect(menu.getByRole('menuitemradio', { name: item })).toBeDefined()
    expect(menu.getByRole('menuitemcheckbox', { name: 'Hands on the keys' })).toBeDefined()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

    act(() => pageActions.openArea('songs'))
    await at('#/songs')
    fireEvent.click(screen.getByRole('button', { name: 'View' }))
    menu = within(screen.getByRole('menu'))
    fireEvent.click(menu.getByRole('menuitemradio', { name: 'Falling notes' }))
    expect(useViewStore.getState().stageView).toBe('falling')
    expect(globalThis.localStorage.getItem('motius.stage-view')).toBe('falling')

    fireEvent.click(screen.getByRole('button', { name: 'View' }))
    fireEvent.click(
      within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'Hands on the keys' }),
    )
    // On from the start, so the click turns them off.
    expect(useViewStore.getState().hands).toBe(false)
    expect(globalThis.localStorage.getItem('motius.hands')).toBe('off')

    // Still the choice on a lesson's stage, from the same menu.
    act(() => {
      globalThis.location.hash = '#/piano-foundations/keyboard-layout'
    })
    await at('#/piano-foundations/keyboard-layout')
    fireEvent.click(screen.getByRole('button', { name: 'View' }))
    expect(
      within(screen.getByRole('menu')).getByRole('menuitemradio', { name: 'Falling notes' }),
    ).toHaveProperty('ariaChecked', 'true')
    act(() => {
      useViewStore.getState().setStageView('staff')
      useViewStore.getState().setHands(false)
    })
  })

  it('takes no focus from a click on the bar’s controls, but lets the tempo field be typed in', async () => {
    render(<Pages />)
    act(() => {
      globalThis.location.hash = '#/piano-foundations/keyboard-layout'
    })
    await at('#/piano-foundations/keyboard-layout')
    // A mouse-down left alone would move focus: refused, it stays with the music.
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Start' }))).toBe(false)
    expect(fireEvent.mouseDown(screen.getByRole('radio', { name: /Practice/ }))).toBe(false)
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'View' }))).toBe(false)
    const tempo = document.querySelector<HTMLInputElement>('.top-bar input')
    if (tempo) expect(fireEvent.mouseDown(tempo)).toBe(true)
  })

  it('has the same playing controls, in the same order, in a song and a lesson', async () => {
    render(<Pages />)
    /** The bar's playing controls, by what each is, left to right; the modes by name. */
    const kinds = () => [
      ...[...document.querySelectorAll('.top-bar [role="radiogroup"], .top-bar button')]
        .map((control) =>
          control.classList.contains('bar-start')
            ? 'play'
            : (control.getAttribute('aria-label') ?? ''),
        )
        .map((label) =>
          label === 'Mode' || label === 'play'
            ? label.toLowerCase()
            : /^Metronome/.test(label)
              ? 'metronome'
              : /record/i.test(label)
                ? 'record'
                : null,
        )
        .filter(Boolean),
      ...[...document.querySelectorAll('.top-bar [role="radiogroup"] [role="radio"]')].map(
        (mode) => mode.textContent,
      ),
    ]

    act(() => pageActions.openArea('songs'))
    await at('#/songs')
    const songs = kinds()
    // One Play button, the mode saying what it plays: no Hear beside it.
    expect(songs).toEqual(['mode', 'metronome', 'record', 'play', 'Listen', 'Learn', 'Practice'])
    expect(screen.queryByRole('button', { name: /^Hear/ })).toBeNull()

    act(() => {
      globalThis.location.hash = '#/piano-foundations/keyboard-layout'
    })
    await at('#/piano-foundations/keyboard-layout')
    // The same controls; a lesson's Learn goes by the lesson's name.
    expect(kinds()).toEqual(songs.map((kind) => (kind === 'Learn' ? 'Lesson' : kind)))
    // And none of a song's own transport beside them.
    expect(screen.queryByRole('button', { name: 'Back a bar' })).toBeNull()
  })
})
