# 15. Sound is served by its hash alone

Replaces the part of [0014](0014-recordings-and-their-words.md) that kept the
recordings in `public/`.

## Context

The recordings sat in `public/narration/` and `public/guide/` and were served
under their own names. The sound effects were built, but their addresses still
carried their names (`challenge-DVJNF12K.m4a`). The user wants no file
name in any address (2026-12-01). A recording served under a fixed name also
can't be cached for long, because a new take keeps the same address.

## Choice

- The recordings live in `apps/web/src/assets/narration/` and
  `src/assets/guide/`, beside the sound effects, so the build hashes them.
- `lib/recordings.ts` finds them with `import.meta.glob` and gives each one's
  address (`recordingUrl`). `RECORDINGS` is that list, so it cannot drift from
  the folders.
- `vite.config.ts` names every sound file by its hash alone,
  `assets/<hash>.mp3`. Other assets keep `<name>-<hash>`.
- A recording's name everywhere else stays its place, `narration/<name>.mp3`:
  in a lesson's `narration`, in the Voices tab, and as the key of the words
  typed for it (`voice_words.file`). No stored data changes.

## Why

The served addresses show nothing about the files. A new take gets a new
address, so it can be cached for a year like the rest of `assets/`. Lessons and
saved words keep working because they name the recording, not the file the
browser fetches.
