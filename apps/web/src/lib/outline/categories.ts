import {
  ALargeSmall,
  Activity,
  AlignVerticalSpaceAround,
  ArrowLeftRight,
  AudioLines,
  Blocks,
  BookOpen,
  ChartNoAxesColumn,
  CircleDashed,
  CirclePlay,
  ClipboardList,
  Compass,
  Contrast,
  Disc3,
  Drum,
  Ear,
  Dumbbell,
  Ellipsis,
  Eye,
  FlipVertical2,
  Gamepad2,
  Gauge,
  GraduationCap,
  Hand,
  Hash,
  House,
  KeyRound,
  KeyboardMusic,
  Landmark,
  Layers,
  Layers2,
  Library,
  ListMusic,
  ListPlus,
  ListTree,
  MapPin,
  Milestone,
  Moon,
  Music,
  Music2,
  Music3,
  Music4,
  Pause,
  PenLine,
  Piano,
  Pointer,
  Repeat,
  Repeat2,
  RotateCw,
  Route,
  Rows4,
  Ruler,
  Search,
  Shapes,
  Sparkles,
  Spline,
  Sun,
  Tally2,
  Tally4,
  Triangle,
  Trophy,
  Volume2,
  Waves,
  Waypoints,
} from 'lucide-react'
import { MetronomeIcon } from '@/ui/MetronomeIcon'
import { outlined, type Category } from './outline-types'

/** The outline itself: the eleven categories and the places on the bar along the bottom. What each is, is in `outline-types.ts`. */

/** Songs: an area, and a place in the bar along the bottom. */
const SONGS = {
  id: 'songs',
  label: 'Songs',
  icon: Music,
  description: 'Pick or bring a piece, and learn it hand by hand.',
  accent: 'songs',
  opens: { kind: 'area', topic: 'songs' },
} as const

/**
 * The tenth category, after the reading, as the user asked (2026-12-02): games
 * and training drills that make practice fun, each earning its own badges. On
 * the dashboard as a card, and along the bottom as Training (the user,
 * 2026-12-03, in place of the old Practice page).
 */
const TRAINING_CAMP: Category = {
  id: 'training-camp',
  label: 'Training Camp',
  icon: Gamepad2,
  description: 'Games and drills that test what you have learned.',
  accent: 'exercises',
  optional: true,
  sections: outlined({ icon: Gamepad2, accent: 'pink' }, [
    {
      label: 'Intervals',
      icon: Ruler,
      // Renamed from Interval Shatter (the user, 2026-12-03), at the address it had.
      under: [{ label: 'Interval Rush', id: 'interval-shatter', game: 'interval-rush' }],
    },
  ]),
}

/**
 * The eleventh category, beside Training Camp (the user, 2026-12-16): playing
 * by ear, off the course's path. It began Intervals, but a beginner who cannot
 * play yet gains little from echoing notes, and fine players often cannot; so
 * it is here for whoever wants it. Its lessons moved from Intervals keep their
 * names, and their old addresses lead here (`moved.ts`).
 */
const PLAYING_BY_EAR: Category = {
  id: 'playing-by-ear',
  label: 'Playing by Ear',
  icon: Ear,
  description: 'Hear notes and short tunes, then find them on the keys.',
  accent: 'songs',
  optional: true,
  sections: outlined({ icon: Ear, accent: 'songs' }, [
    {
      label: 'Hearing Direction',
      icon: ArrowLeftRight,
      description: 'Higher or lower, then the note you hear.',
      under: [
        { label: 'High or low?', id: 'high-and-low-pitch-recognition', exercise: 'high-or-low' },
        { label: 'Pitch recognition', exercise: 'pitch-recognition' },
      ],
    },
  ]),
}

// In the course's order, easiest first, which is the number each card carries:
// playing before rhythm and reading, which come last (the user, 2026-11-26).
// Their icons take five colors in turn (songs, rose, scales, arpeggios,
// exercises), so no two cards side by side or one above the other share one
// (the user, 2026-12-06).
export const CATEGORIES: readonly Category[] = [
  {
    id: 'piano-foundations',
    label: 'Piano Foundations',
    icon: KeyboardMusic,
    description: 'The keyboard, the notes, and your first melodies.',
    accent: 'songs',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: KeyboardMusic, accent: 'songs' }, [
      {
        label: 'Keyboard Layout',
        icon: Piano,
        accent: 'songs',
        description: 'White and black keys, the musical alphabet and keyboard navigation.',
        under: [
          {
            label: 'White and black keys',
            icon: Contrast,
            description:
              'Two-black-key groups, three-black-key groups, keyboard patterns and a first black-key song.',
            under: [
              {
                label: 'Two black keys',
                id: 'two-black-key-groups',
                exercise: 'two-black-key-groups',
              },
              {
                label: 'Three black keys',
                id: 'three-black-key-groups',
                exercise: 'three-black-key-groups',
              },
              {
                label: 'Black-key pattern',
                id: 'recognizing-keyboard-patterns',
                exercise: 'keyboard-patterns',
              },
              { label: 'Black-key song: Hot Cross Buns', exercise: 'black-key-song' },
            ],
          },
          {
            label: 'Musical alphabet',
            icon: ALargeSmall,
            description: 'Notes A through G, a higher octave, and finding C and F.',
            under: [
              {
                label: 'Notes A to G',
                id: 'notes-a-through-g',
                exercise: 'notes-a-through-g',
              },
              {
                label: 'Notes A to G Higher Octave',
                // Its address from before the rename, kept.
                id: 'repeating-note-names',
                exercise: 'repeating-note-names',
              },
              {
                label: 'Finding C and F',
                exercise: 'finding-c-and-f',
              },
            ],
          },
          {
            label: 'Keyboard navigation',
            icon: Compass,
            description: 'Finding Middle C, locating notes, moving left and right, and octaves.',
            under: [
              {
                label: 'Finding Middle C',
                exercise: 'finding-middle-c',
              },
              {
                label: 'Finding any white key',
                id: 'locating-notes-across-the-keyboard',
                exercise: 'locating-notes',
              },
              {
                label: 'Left and right',
                id: 'moving-left-and-right',
                exercise: 'moving-left-and-right',
              },
              {
                label: 'Octaves',
                id: 'recognizing-octaves',
                exercise: 'recognizing-octaves',
              },
            ],
          },
        ],
      },
      {
        label: 'Fingers & Hands',
        id: 'fingers-and-hand-positions',
        icon: Hand,
        accent: 'exercises',
        description: 'Finger numbering, and the C and middle C positions.',
        // A beginner's start only. The G position and extended positions come
        // later in every method (the curriculum map's stages 4 and 5), so they
        // are under Piano Technique's Hand Coordination, beside its position
        // changes; five-finger positions were C and G again, and moving by
        // octaves is Keyboard Layout's Octaves.
        under: [
          {
            label: 'Finger numbering',
            icon: Hash,
            description: 'Right hand and left hand, 1 to 5, three songs each.',
            under: [
              {
                label: 'Right hand: Goin’ Home',
                id: 'right-hand-1-5',
                exercise: 'right-hand-finger-numbers',
              },
              { label: 'Right hand: Rousseau’s melody', exercise: 'right-hand-rousseau' },
              { label: 'Right hand: Jingle Bells', exercise: 'right-hand-jingle-bells' },
              {
                label: 'Left hand: When the Saints',
                id: 'left-hand-1-5',
                exercise: 'left-hand-finger-numbers',
              },
              { label: 'Left hand: A-Working on the Railroad', exercise: 'left-hand-railroad' },
              { label: 'Left hand: Lightly Row', exercise: 'left-hand-lightly-row' },
            ],
          },
          {
            label: 'Starting positions',
            icon: MapPin,
            description: 'C position and middle C position, three songs each.',
            under: [
              { label: 'C position: Ode to Joy', id: 'c-position', exercise: 'c-position' },
              { label: 'C position: Outshine the Sun', exercise: 'c-position-outshine-the-sun' },
              { label: 'C position: Love Somebody', exercise: 'c-position-love-somebody' },
              {
                label: 'Middle C: Amazing Grace',
                id: 'middle-c-position',
                exercise: 'middle-c-position',
              },
              { label: 'Middle C: When the Train Comes Along', exercise: 'middle-c-train' },
              { label: 'Middle C: Yankee Doodle', exercise: 'middle-c-yankee-doodle' },
            ],
          },
        ],
      },
      {
        label: 'First Notes',
        id: 'playing-your-first-notes',
        icon: Music2,
        accent: 'rose',
        description: 'A first melody in C, one pattern at a time.',
        // A first melody, built pattern by pattern: both hands on C and the
        // five keys under each, then the first song (the lessons' module says how).
        under: [
          {
            label: 'Both Hands on C',
            // Its address from before it was renamed (2026-11-25).
            id: 'play-in-the-key-of-c',
            exercise: 'hands-on-c',
          },
          { label: 'Steps and Skips: Key of C', exercise: 'steps-and-skips' },
          { label: 'Mixing Steps and Skips: Key of C', exercise: 'mixing-steps-and-skips' },
          { label: 'Same Pattern, Any Key', exercise: 'moving-the-pattern' },
          { label: 'Pattern 1: Key of C', exercise: 'pattern-1' },
          { label: 'Pattern 2: Key of C', exercise: 'pattern-2' },
          { label: 'Patterns 1 and 2: Key of C', exercise: 'patterns-1-and-2' },
          { label: 'Pattern 4: Key of C', exercise: 'pattern-4' },
          {
            label: 'Your First Melody: Key of C',
            // Its address from before it was renamed (2026-11-25).
            id: 'patterns-1-2-1-and-4-key-of-c',
            exercise: 'whole-melody',
          },
        ],
      },
    ]),
  },
  {
    id: 'scales-intervals-and-keys',
    label: 'Scales, Intervals & Keys',
    icon: Music,
    description: 'Explore intervals, scales, modes and key signatures.',
    accent: 'rose',
    // The user's outline of 2026-10-12, in its words; put in the order it is
    // learned, easiest first, with each lesson in one place (2026-11-26).
    sections: outlined({ icon: Music, accent: 'rose' }, [
      {
        label: 'Intervals',
        icon: Ruler,
        accent: 'songs',
        description: 'Half and whole steps, interval qualities, and hearing intervals.',
        // Played after the lessons, below them in the list (the user, 2026-12-03).
        games: ['interval-rush'],
        under: [
          {
            label: 'Half and whole steps',
            under: [
              { label: 'Half steps', exercise: 'half-steps' },
              { label: 'Half steps: one octave lower', exercise: 'half-steps-lower' },
              { label: 'Half steps: one octave higher', exercise: 'half-steps-higher' },
              { label: 'Whole steps', exercise: 'whole-steps' },
              { label: 'Whole steps: one octave lower', exercise: 'whole-steps-lower' },
              { label: 'Whole steps: one octave higher', exercise: 'whole-steps-higher' },
              { label: 'Measuring distance in half steps', exercise: 'half-step-distance' },
              { label: 'Measuring distance in whole steps', exercise: 'whole-step-distance' },
              // Before Augmented and diminished intervals spells its keys F♯ and G♭ (the user, 2026-12-07).
              { label: 'Sharps and flats', exercise: 'sharps-and-flats' },
            ],
          },
          {
            label: 'Measuring intervals',
            under: [
              { label: 'Counting intervals', exercise: 'counting-intervals' },
              { label: 'Melodic intervals', exercise: 'melodic-intervals' },
              { label: 'Harmonic intervals', exercise: 'harmonic-intervals' },
            ],
          },
          {
            label: 'Major scales',
            description:
              'The keys of a major scale, so a key has a meaning before interval qualities.',
            // As much of the major scale as Interval qualities needs, before it (the
            // user, 2026-12-09); the fuller study is Major Scales, after Intervals.
            under: [
              { label: 'The C major scale', exercise: 'c-major-scale' },
              { label: 'Major scale formula', exercise: 'major-scale-formula' },
            ],
          },
          {
            label: 'Interval qualities',
            description: 'Perfect, major, minor, augmented and diminished.',
            // One lesson teaches major, minor and perfect together in challenges, as
            // the user shaped it (2026-11-30); then augmented and diminished, as in
            // Alfred's Essentials.
            under: [
              { label: 'Major, minor and perfect intervals', exercise: 'interval-qualities' },
              { label: 'Augmented and diminished intervals', exercise: 'augmented-diminished' },
              // Its black keys as flats, after the sharps of the lesson before (the user, 2026-12-09).
              // Named for what it teaches (the user, 2026-12-18); it was Same key, new name.
              {
                label: 'Enharmonic intervals',
                id: 'same-key-new-name',
                exercise: 'same-key-new-name',
              },
            ],
          },
          {
            label: 'Interval relationships',
            description:
              'Consonance and dissonance, inversions, and simple and compound intervals.',
            under: [
              { label: 'Consonance', description: 'Intervals that sound stable or resolved.' },
              { label: 'Dissonance', description: 'Intervals that create musical tension.' },
              {
                label: 'Interval inversions',
                description: 'How a 3rd becomes a 6th, a 4th becomes a 5th, and so on.',
              },
              { label: 'Simple intervals', description: 'Intervals within an octave.' },
              { label: 'Compound intervals', description: 'Intervals beyond an octave.' },
            ],
          },
          {
            label: 'Interval ear training',
            description: 'Recognizing intervals and their qualities by ear.',
            under: [
              'Recognizing ascending melodic intervals',
              'Recognizing descending melodic intervals',
              'Recognizing harmonic intervals',
              'Recognizing interval qualities by ear',
            ],
          },
          {
            label: 'Putting it together',
            under: [
              'Interval recognition',
              'Play a melody by intervals',
              'Interval construction',
              'Playing intervals with both hands',
              'Interval challenge',
            ],
          },
        ],
      },
      {
        label: 'Major Scales',
        icon: Sun,
        accent: 'rose',
        description: 'The major scale formula, tetrachords, fingering and all 12 scales.',
        under: [
          'Tetrachords',
          'Ascending and descending scales',
          'Major scale fingering',
          'All 12 major scales',
        ],
      },
      {
        label: 'Scale Technique',
        icon: Hand,
        accent: 'progressions',
        description: 'Thumb passing, hands together, more octaves, and speed.',
        under: [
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
      },
      {
        label: 'Minor Scales',
        icon: Moon,
        accent: 'scales',
        description: 'Natural minor, its formula and fingering, then harmonic and melodic minor.',
        under: [
          'Natural minor',
          'Minor scale formulas',
          'Minor scale fingering',
          'Harmonic minor',
          'Melodic minor',
        ],
      },
      {
        label: 'Scale Degrees',
        icon: Hash,
        accent: 'teal',
        description: "Each note's place, name and role in a scale.",
        under: [
          {
            label: 'Introduction to scale degrees',
            description: 'Identify and number the seven degrees of a scale.',
          },
          {
            label: 'Scale degree names',
            description:
              'Learn the tonic, supertonic, mediant, subdominant, dominant, submediant, and leading tone or subtonic.',
          },
          {
            label: 'The tonic',
            description: 'Understand the tonal center and sense of resolution.',
          },
          {
            label: 'The dominant and subdominant',
            description: 'Understand their relationship to the tonic.',
          },
          {
            label: 'Stable and unstable scale degrees',
            description: 'Recognize how notes create stability and tension.',
          },
          {
            label: 'Tension and resolution',
            description: 'Understand why certain notes naturally lead toward others.',
          },
          {
            label: 'Major and minor scale degrees',
            description: 'Compare their interval relationships and tonal functions.',
          },
          {
            label: 'Identifying scale degrees',
            description: 'Practice recognizing scale degrees across different scales.',
          },
        ],
      },
      {
        label: 'Keys & Tonality',
        icon: KeyRound,
        accent: 'arpeggios',
        description: 'Key signatures, major and minor keys, transposition, modulation.',
        under: [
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
      },
      {
        label: 'Circle of Fifths',
        icon: CircleDashed,
        accent: 'exercises',
        description: 'Fifths, fourths, and the order of sharps and flats.',
        under: [
          'Circle construction',
          { label: 'Moving by fifths', id: 'clockwise-movement-by-fifths' },
          { label: 'Moving by fourths', id: 'counterclockwise-movement-by-fourths' },
          'Order of sharps',
          'Order of flats',
          'Identifying key signatures',
          'Closely related keys',
          'Dominant relationships',
          'Subdominant relationships',
        ],
      },
      {
        label: 'Diatonic Modes',
        icon: RotateCw,
        accent: 'pink',
        description: 'Ionian to Locrian, and how the modes are built.',
        under: [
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
      },
      {
        label: 'Additional Scales',
        icon: ListPlus,
        accent: 'teal',
        description: 'Pentatonic and blues scales, then chromatic and whole-tone.',
        under: [
          'Major pentatonic',
          'Minor pentatonic',
          'Blues scales',
          'Chromatic scales',
          'Whole-tone scales',
        ],
      },
    ]),
  },
  {
    id: 'chords-and-harmony',
    label: 'Chords & Harmony',
    icon: Layers,
    description: 'Learn chords, inversions, progressions and harmony.',
    accent: 'scales',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: Layers, accent: 'scales' }, [
      {
        label: 'Chord Foundations',
        icon: Blocks,
        accent: 'songs',
        description: 'What chords are, their roots and tones, and building them.',
        under: [
          'What is a chord?',
          'Root notes',
          'Chord tones',
          'Intervals within chords',
          'Chord construction formulas',
          'Diatonic harmony',
        ],
      },
      {
        label: 'Triads',
        icon: Triangle,
        accent: 'arpeggios',
        description: 'Major, minor, diminished, augmented and suspended triads, and hearing them.',
        under: [
          'Major triads',
          'Minor triads',
          'Diminished triads',
          'Augmented triads',
          { label: 'Suspended chords', description: 'Sus2 and Sus4.', under: ['Sus2', 'Sus4'] },
          'Diatonic triads',
          'Major and minor recognition',
        ],
      },
      {
        label: 'Sevenths & Beyond',
        id: 'seventh-and-extended-chords',
        icon: Rows4,
        accent: 'exercises',
        description: 'Seventh chords, sixths, ninths, elevenths and thirteenths.',
        under: [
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
      },
      {
        label: 'Chord Inversions',
        icon: FlipVertical2,
        accent: 'rose',
        description: 'Root position and the inversions of triads and seventh chords.',
        under: [
          'Root position',
          'First inversion',
          'Second inversion',
          { label: 'Third inversion', id: 'third-inversion-seventh-chords' },
          'Inverting major triads',
          'Inverting minor triads',
          'Inverting seventh chords',
          { label: 'Smooth inversions', id: 'smooth-inversion-transitions' },
        ],
      },
      {
        label: 'Chord Voicings',
        icon: AlignVerticalSpaceAround,
        accent: 'scales',
        description: 'Open and closed positions, broken and rolled chords, voice leading.',
        under: [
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
      },
      {
        label: 'Chord Progressions',
        icon: Route,
        accent: 'teal',
        description: 'Roman numerals, primary chords, common progressions and turnarounds.',
        under: [
          'Roman numeral notation',
          {
            label: 'Primary chords',
            description: 'I, IV, V and V7.',
            under: ['I', 'IV', 'V', 'V7'],
          },
          {
            label: 'Common progressions',
            description: 'I–IV–V, I–V–vi–IV, ii–V–I and the 12-bar blues.',
            under: ['I–IV–V', 'I–V–vi–IV', 'ii–V–I', '12-bar blues'],
          },
          'Circle-of-fifths progressions',
          'Turnarounds',
          'Chord substitutions',
          'Progressions in major keys',
          'Progressions in minor keys',
        ],
      },
      {
        label: 'Cadences',
        icon: Milestone,
        accent: 'pink',
        description: 'Authentic, half, plagal and deceptive cadences, and recognizing them.',
        under: [
          'Authentic cadences',
          'Perfect authentic cadences',
          'Imperfect authentic cadences',
          'Half cadences',
          'Plagal cadences',
          'Deceptive cadences',
          'Cadence recognition',
        ],
      },
      {
        label: 'Harmonic Relationships',
        icon: Waypoints,
        accent: 'progressions',
        description: 'Tonic, dominant and subdominant function, common tones and pivot chords.',
        under: [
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
      },
      {
        label: 'Chord Application',
        icon: CirclePlay,
        accent: 'arpeggios',
        description: 'Chord charts, accompaniment, harmonizing melodies and improvising.',
        under: [
          'Reading chord symbols',
          'Reading chord charts',
          'Left-hand accompaniment',
          'Harmonizing melodies',
          'Changing chords smoothly',
          'Accompaniment in different keys',
          { label: 'Chords by ear', id: 'playing-chords-by-ear' },
          'Improvisation',
          'Chord-based improvisation',
        ],
      },
    ]),
  },
  {
    id: 'piano-technique',
    label: 'Piano Technique',
    icon: Hand,
    description: 'Build your fingering and coordination skills.',
    accent: 'arpeggios',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: Hand, accent: 'progressions' }, [
      {
        label: 'Fingering',
        icon: Pointer,
        accent: 'songs',
        description: 'Finger independence, crossing, and fingering chords and arpeggios.',
        under: [
          'Finger independence',
          'Finger strength and control',
          'Finger crossing',
          'Finger substitution',
          'Alternative fingering',
          'Fingering for chords',
          'Fingering for arpeggios',
          'Fingering for melodies',
        ],
      },
      {
        label: 'Hand Coordination',
        icon: ArrowLeftRight,
        accent: 'arpeggios',
        description: 'Each hand alone, both together, and changing hand positions.',
        under: [
          'Right-hand exercises',
          'Left-hand exercises',
          'Hands-separate playing',
          'Hands-together playing',
          'Independent rhythms',
          { label: 'Melody with accompaniment', id: 'melody-and-accompaniment-coordination' },
          'G position',
          'Hand-position changes',
          'Extended hand positions',
          { label: 'Playing by feel', id: 'playing-without-looking-at-the-hands' },
          'Melody sharing between hands',
        ],
      },
      {
        label: 'Technical Exercises',
        icon: Dumbbell,
        accent: 'exercises',
        description:
          'Five-finger, Hanon, chromatic, octave, chord and arpeggio exercises, and etudes.',
        under: [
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
      },
      {
        label: 'Ornaments & Effects',
        id: 'ornaments-and-special-techniques',
        icon: Sparkles,
        accent: 'scales',
        description: 'Grace notes, trills, turns, mordents, tremolos and glissandos.',
        under: [
          'Grace notes',
          'Trills',
          'Turns',
          'Mordents',
          'Tremolos',
          'Glissandos',
          'Rolled chords',
          'Octave passages',
        ],
      },
    ]),
  },
  {
    id: 'musical-expression',
    label: 'Musical Expression',
    icon: AudioLines,
    description: 'Play with dynamics, articulation and phrasing.',
    accent: 'exercises',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: AudioLines, accent: 'arpeggios' }, [
      {
        label: 'Dynamics',
        icon: Volume2,
        accent: 'songs',
        description: 'Pianissimo to fortissimo, crescendo and diminuendo, contrast and balance.',
        under: [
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
      },
      {
        label: 'Articulation',
        icon: Ellipsis,
        accent: 'arpeggios',
        description: 'Legato, staccato, tenuto, marcato, accents and slurs, and touch control.',
        under: [
          'Legato',
          'Staccato',
          'Tenuto',
          'Marcato',
          'Accents',
          'Slurs',
          'Contrasting articulation',
          'Touch control',
        ],
      },
      {
        label: 'Musical Phrasing',
        icon: Spline,
        accent: 'exercises',
        description: 'Finding phrases, shaping melodies, breathing and lyrical playing.',
        under: [
          'Identifying phrases',
          'Phrase beginnings and endings',
          'Shaping melodies',
          'Musical breathing',
          'Lyrical playing',
          'Phrase development',
          'Expressive balance',
        ],
      },
      {
        label: 'Tempo & Interpretation',
        icon: Gauge,
        accent: 'rose',
        description: 'Tempo markings and changes, rubato, fermatas and interpretation.',
        under: [
          {
            label: 'Tempo markings',
            description: 'Largo to Presto.',
            under: ['Largo', 'Adagio', 'Andante', 'Moderato', 'Allegretto', 'Allegro', 'Presto'],
          },
          {
            label: 'Tempo changes',
            description: 'Accelerando, ritardando, rallentando and a tempo.',
            under: ['Accelerando', 'Ritardando', 'Rallentando', 'A tempo'],
          },
          'Rubato',
          'Fermatas',
          'Expressive timing',
          'Character markings',
          'Musical interpretation',
        ],
      },
    ]),
  },
  {
    id: 'musical-structure-and-styles',
    label: 'Structure & Styles',
    icon: Music4,
    description: 'Discover song forms, genres and great composers.',
    accent: 'songs',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: Music4, accent: 'teal' }, [
      {
        label: 'Musical Structure',
        icon: ListTree,
        accent: 'songs',
        description: 'Motifs, phrases, verse and chorus, forms, and writing songs.',
        under: [
          'Motifs',
          'Melodies',
          'Phrases',
          'Repetition and contrast',
          'Musical sequences',
          'Call and response',
          'Introductions and endings',
          'Verse and chorus',
          'Bridges',
          'Codas',
          {
            label: 'Musical forms',
            description: 'Binary, ternary, AABA, rondo, theme and variations, and sonata form.',
            under: [
              'Binary (AB)',
              'Ternary (ABA)',
              'AABA',
              'Rondo',
              'Theme and variations',
              'Sonata form',
            ],
          },
          'Canons and fugues',
          'Creating melodies',
          'Writing original songs',
          { label: 'Melody and lyrics', id: 'combining-melodies-with-lyrics' },
        ],
      },
      {
        label: 'Musical Textures',
        icon: Layers2,
        accent: 'arpeggios',
        description: 'Monophony to polyphony, countermelodies, bass lines and arranging.',
        under: [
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
      },
      {
        label: 'Accompaniment Patterns',
        icon: Repeat2,
        accent: 'exercises',
        description: 'Block and broken chords, bass patterns, stride and boogie-woogie.',
        under: [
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
      },
      {
        label: 'Arpeggios',
        icon: Waves,
        accent: 'rose',
        description:
          'Major, minor, diminished, augmented and seventh-chord arpeggios, ascending and descending.',
        under: [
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
      },
      {
        label: 'Musical Styles',
        icon: Disc3,
        accent: 'scales',
        description: 'Classical, blues, jazz, rock, pop, folk, Latin and film.',
        under: [
          {
            label: 'Classical',
            description: 'Baroque, Classical period, Romantic and contemporary classical.',
            under: ['Baroque', 'Classical period', 'Romantic', 'Contemporary classical'],
          },
          {
            label: 'Blues',
            description: 'Traditional blues and boogie-woogie.',
            under: ['Traditional blues', 'Boogie-woogie'],
          },
          {
            label: 'Jazz',
            description: 'Ragtime, swing, bebop and contemporary jazz.',
            under: ['Ragtime', 'Swing', 'Bebop', 'Contemporary jazz'],
          },
          'Rock',
          'Pop',
          'Country',
          'Folk',
          'Soul',
          'Motown',
          'Funk',
          'Reggae',
          'Waltz',
          'Polka',
          'Marches',
          'Latin',
          'Film and contemporary music',
        ],
      },
      {
        label: 'Music History & Composers',
        icon: Landmark,
        accent: 'teal',
        description: "The piano's origins, its music through the periods, and composers.",
        under: [
          'Origins of the piano',
          'Evolution of piano music',
          'Historical music periods',
          'Major classical composers',
          'Modern composers',
          'Contemporary composers',
          { label: 'Film and TV composers', id: 'film-and-television-composers' },
          { label: 'Influences and traditions', id: 'musical-influences-and-traditions' },
        ],
      },
    ]),
  },
  {
    id: 'practice-and-repertoire',
    label: 'Practice & Repertoire',
    icon: GraduationCap,
    description: 'Songs and repertoire, how to practice, and your progress.',
    accent: 'rose',
    // The user's outline of 2026-10-12, in its order and its words. Its
    // reading, rhythm, technical and theory practice repeated what each skill's
    // own category teaches, so what was new in them went there; and its ear
    // training and creativity went to the skills they train (2026-11-26).
    sections: outlined({ icon: GraduationCap, accent: 'pink' }, [
      {
        label: 'Practice Methods',
        icon: ClipboardList,
        accent: 'teal',
        description: 'Routines, slow and hands-separate practice, the metronome, and memorization.',
        under: [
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
      },
      {
        label: 'Songs & Repertoire',
        icon: Library,
        accent: 'pink',
        description: 'Beginner songs, classical, folk, popular, jazz, blues and duets.',
        under: [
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
          { label: 'Melodies by ear', id: 'playing-melodies-by-ear' },
          'Listening and imitation',
        ],
      },
      {
        label: 'Progress & Assessment',
        icon: Trophy,
        accent: 'arpeggios',
        description: 'Lesson completion, skill challenges, assessments and milestones.',
        under: [
          'Lesson completion',
          'Skill challenges',
          'Topic mastery',
          'Accuracy assessments',
          'Timing assessments',
          'Speed assessments',
          'Performance evaluations',
          'Learning milestones',
          { label: 'Achievements by level', id: 'beginner-intermediate-and-advanced-achievements' },
        ],
      },
    ]),
  },
  {
    id: 'rhythm-and-timing',
    label: 'Rhythm & Timing',
    icon: MetronomeIcon,
    description: 'Develop your sense of rhythm, beat and tempo.',
    accent: 'scales',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: MetronomeIcon, accent: 'exercises' }, [
      {
        label: 'Beat & Counting',
        icon: Activity,
        accent: 'songs',
        description: 'Pulse, strong and weak beats, counting and subdividing.',
        under: [
          'Understanding pulse',
          'Strong and weak beats',
          'Counting beats',
          'Counting aloud',
          'Subdividing beats',
          { label: 'Steady pulse', id: 'keeping-a-steady-pulse' },
        ],
      },
      {
        label: 'Tempo & Metronome',
        icon: Gauge,
        accent: 'arpeggios',
        description: 'Beats per minute, using a metronome, and keeping steady time.',
        under: [
          'Understanding tempo',
          'Beats per minute (BPM)',
          'Using a metronome',
          'Slow and fast tempos',
          { label: 'Steady timing', id: 'maintaining-consistent-timing' },
          'Changing tempo',
        ],
      },
      {
        label: 'Time Signatures',
        icon: Tally4,
        accent: 'exercises',
        description: 'Measures, simple and compound meter, common time and cut time.',
        under: [
          'Measures and bar lines',
          { label: 'Simple meter', description: '2/4, 3/4 and 4/4.', under: ['2/4', '3/4', '4/4'] },
          { label: 'Compound meter', description: '6/8.', under: ['6/8'] },
          'Common time',
          'Cut time (2/2)',
          'Changing time signatures',
          'Beat groupings',
        ],
      },
      {
        label: 'Note Values',
        icon: Music2,
        accent: 'rose',
        description: 'Whole notes to sixteenths, dotted notes and triplets.',
        under: [
          'Whole notes',
          'Half notes',
          'Quarter notes',
          'Eighth notes',
          'Sixteenth notes',
          {
            label: 'Dotted notes',
            description: 'Dotted half, quarter and eighth notes.',
            under: ['Dotted half notes', 'Dotted quarter notes', 'Dotted eighth notes'],
          },
          'Triplets',
          { label: 'Note lengths', id: 'note-duration-relationships' },
        ],
      },
      {
        label: 'Rests',
        icon: Pause,
        accent: 'scales',
        description: 'Whole rests to sixteenths, dotted rests and counting silence.',
        under: [
          'Whole rests',
          'Half rests',
          'Quarter rests',
          'Eighth rests',
          'Sixteenth rests',
          'Dotted rests',
          'Counting silence',
        ],
      },
      {
        label: 'Rhythm Patterns',
        icon: Drum,
        accent: 'teal',
        description: 'Syncopation, swing and shuffle, dotted and triplet rhythms.',
        under: [
          'Repeated rhythms',
          'Pickup measures',
          'Syncopation',
          'Swing rhythms',
          'Shuffle rhythms',
          'Dotted rhythms',
          'Triplet patterns',
          'Rhythmic accompaniment',
          { label: 'Independent rhythms', id: 'independent-rhythms-between-hands' },
        ],
      },
      {
        label: 'Rhythm Exercises',
        icon: Dumbbell,
        accent: 'pink',
        description: 'Clapping, tapping, counting and playing rhythms, and finding the beat.',
        under: [
          'Clapping rhythms',
          'Tapping beats',
          'Counting note values',
          'Recognizing rhythm patterns',
          'Metronome challenges',
          { label: 'Rhythms on the keys', id: 'playing-rhythms-on-the-keyboard' },
          'Beat recognition',
        ],
      },
    ]),
  },
  {
    id: 'music-notation-and-reading',
    label: 'Music Notation & Reading',
    icon: BookOpen,
    description: 'Master the staff, clefs, note values and sight-reading.',
    accent: 'arpeggios',
    // The user's outline of 2026-10-12, in its order and its words.
    sections: outlined({ icon: BookOpen, accent: 'arpeggios' }, [
      {
        label: 'Musical Staff',
        icon: ListMusic,
        accent: 'songs',
        description: 'Lines and spaces, treble and bass clefs, the grand staff.',
        under: [
          'Staff lines and spaces',
          {
            label: 'Treble clef',
            description: 'Line notes and space notes.',
            under: ['Line notes', 'Space notes'],
          },
          {
            label: 'Bass clef',
            description: 'Line notes and space notes.',
            under: ['Line notes', 'Space notes'],
          },
          {
            label: 'Grand staff',
            description: 'Treble and bass staff relationships, and Middle C on the grand staff.',
            under: [
              { label: 'Treble and bass together', id: 'treble-and-bass-staff-relationships' },
              { label: 'Middle C on the staff', id: 'middle-c-on-the-grand-staff' },
            ],
          },
          {
            label: 'Ledger lines',
            description: 'Notes above the staff and notes below it.',
            under: [
              { label: 'Above the staff', id: 'notes-above-the-staff' },
              { label: 'Below the staff', id: 'notes-below-the-staff' },
            ],
          },
        ],
      },
      {
        label: 'Notes & Notation',
        icon: Music3,
        accent: 'arpeggios',
        description: 'Note heads, stems, flags and beams, and placing notes.',
        under: [
          'Note heads',
          'Stems',
          'Flags',
          'Beams',
          'Note placement',
          'Notes written simultaneously',
          'Stem direction',
        ],
      },
      {
        label: 'Musical Symbols',
        icon: Shapes,
        accent: 'exercises',
        description: 'Accidentals, key signatures, bar lines, repeats and other symbols.',
        under: [
          {
            label: 'Accidentals',
            icon: Hash,
            description: 'Sharps, flats, naturals and enharmonic notes.',
            under: ['Sharps', 'Flats', 'Naturals', 'Enharmonic notes'],
          },
          'Key signatures',
          {
            label: 'Bar lines',
            icon: Tally2,
            description: 'Single, double and final bar lines.',
            under: ['Single bar lines', 'Double bar lines', 'Final bar lines'],
          },
          {
            label: 'Repetition symbols',
            icon: Repeat,
            description: 'Repeat signs, endings, Da Capo, Dal Segno, Fine and Coda.',
            under: [
              'Repeat signs',
              'First and second endings',
              'Da Capo',
              'Dal Segno',
              'Fine',
              'Coda',
            ],
          },
          {
            label: 'Additional symbols',
            icon: Spline,
            description: 'Ties, slurs, fermatas and octave signs.',
            under: [
              'Ties',
              'Slurs',
              'Fermatas',
              { label: '8va and 8vb', id: 'octave-signs-8va-and-8vb' },
            ],
          },
        ],
      },
      {
        label: 'Sight-Reading',
        icon: Eye,
        accent: 'rose',
        description: 'Reading both clefs, intervals, patterns and chords at sight.',
        under: [
          'Recognizing notes',
          'Reading treble clef',
          'Reading bass clef',
          'Reading both staves',
          'Reading intervals',
          { label: 'Repeated notes', id: 'recognizing-repeated-notes' },
          'Recognizing melodic patterns',
          'Reading ahead',
          'Reading unfamiliar music',
          'Reading chords on the staff',
          'Sight-reading challenges',
        ],
      },
      {
        label: 'Music Writing',
        icon: PenLine,
        accent: 'scales',
        description: 'Writing notes, key signatures and melodies, and transcribing music.',
        under: [
          { label: 'Writing notes', id: 'writing-notes-on-the-staff' },
          'Writing accidentals',
          'Writing key signatures',
          'Writing simple melodies',
          'Writing two-part music',
          { label: 'Letters to notes', id: 'converting-letter-notes-into-notation' },
          'Transcribing melodies',
          'Harmonic dictation',
        ],
      },
    ]),
  },
  TRAINING_CAMP,
  PLAYING_BY_EAR,
]

/**
 * The bar along the bottom: the dashboard, and then these. Progress (`lessons`)
 * takes you on through the course, and Journey (`progress`) shows how it is going;
 * their addresses kept their old names (the user, 2026-12-05). Songs is the area,
 * and Training is Training Camp, also a card on the dashboard (in place of the
 * old Practice page and its areas, the user, 2026-12-03). Progress and Search
 * are pages of their own.
 */
export const HOME = { id: 'home', label: 'Home', icon: House } as const
export const DESTINATIONS: readonly Category[] = [
  {
    id: 'lessons',
    label: 'Progress',
    icon: BookOpen,
    description: 'Your next lesson: the first one, in the course’s order, you have not finished.',
    accent: 'arpeggios',
    // Every lesson is on Home, under its category; this is the way back in.
    opens: { kind: 'next-lesson' },
    sections: [],
  },
  { ...SONGS, sections: [] },
  { ...TRAINING_CAMP, label: 'Training' },
  {
    id: 'progress',
    label: 'Journey',
    icon: ChartNoAxesColumn,
    description: 'What you have practiced, and how it is coming along.',
    accent: 'exercises',
    sections: [],
  },
  {
    id: 'search',
    label: 'Search',
    icon: Search,
    description: 'Find a lesson, a song or an exercise by its name.',
    accent: 'arpeggios',
    sections: [],
  },
]
