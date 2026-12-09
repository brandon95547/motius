# 0017 The practice areas are removed; the bar's Practice is Training

Accepted, 2026-12-03. Replaces the practice areas' part of 0008 (their builders loaded as tools) and of 0009 (their spec schemas).

**Context.** Before the course was laid out, the app's practice was six areas, each with its own settings panel: Scales, Chords, Arpeggios, Cadences, Fingering Exercises and Daily Practice. The bar along the bottom led to them as Practice. The lessons now teach the same material a section at a time, each with its own Listen, Lesson and Practice, and Training Camp holds the games. The areas no longer matched how the rest of the app works, and the user no longer used them (2026-12-03).

**Choice.**

- **The bar's Practice is Training.** It opens Training Camp, which is also the tenth card on the dashboard. `#/practice` is rewritten to `#/training-camp`, so Back does not lead to the old address.
- **The areas are deleted, code and all.** That covers their builders and specs in the shared package (`scale-exercise`, `chord-exercise`, `cadence-exercise`, `routine-exercise`, `fingering-exercise`, `progressions`, `practice-specs`, `practice-builders`, `music/cadences`). It also covers their option panels, This run, the key-theory drawer and the scale theory dialog with its circle of fifths, and the theory those drew on (`music/theory.ts`, `scaleFormula`, and the chord-building half of `music/chords.ts`). The menu's Fundamentals goes too, since every "Try it" in it opened an area.
- **What is left.** The learning store keeps two topics: `songs` and `lesson`. `practice-defaults.ts` keeps only the playable range and the opening tempo.
- **What stays, because lessons use it.** The scale fingering rules (`music/fingering*`), the scale definitions and spelling, the Listen demonstration and the metronome all stay.
- **Old runs.** Runs kept from the areas stay in the history and still count toward streaks and days. Progress no longer lists them under a heading of their own. Their addresses (`#/scales` …) name nothing now and land on the dashboard.

**Consequences.**

- The workspace no longer loads a scale builder when it opens.
- There is one way to practice a topic: its lessons.
- A drill that needs a place of its own becomes a Training Camp game (0016), not an area.
