# 16. Training Camp's games are played on a section's stage

## Context

The user asked for a tenth main category, Training Camp, after Music Notation &
Reading: games and training drills that are fun, each with badges of its own
(2026-12-02). The first is Interval Rush (named Interval Shatter until
2026-12-03; renamed in its code too, but its address, `interval-shatter`, and
its badges' ids stayed, since runs and badges are kept under them). A key is lit, and a glass cube
falls above it naming an interval, unison to octave. The player plays the key
that makes that interval from the lit key before the cube lands.

A game is not a lesson. It has no steps to walk through and no tempo, and it
keeps score in points, waves and lives.

## Choice

- **In the outline.** A game is an entry in `lib/outline/categories.ts` with
  `game` in place of `exercise`. It opens on its section's stage at a fixed
  address, as a lesson does: `#/training-camp/intervals/interval-shatter`.
  With no exercise on the keys, the bar shows no Listen, Lesson or Practice.
- **On the stage.** `Workspace` gives the whole stage to the game
  (`<Stage bare>`) and loads it as its own chunk, the first time it opens.
- **Its code** is one feature folder, `features/games/interval-rush/`. The
  rules are a pure engine on the game's own clock, counted by the frame, so a
  hidden tab pauses it. The screen draws the engine's state.
- **Offered from the lessons.** A section names the games that practice it
  (`games` in the outline). Its lessons list shows each after its chapters,
  outside them, as "Play" and the game's name with a game icon, and opens the
  game where it is played. The game has one address, in Training Camp.
- **What a game shows along the top** is one shared component,
  `features/games/GameHud.tsx`, which every game uses (the user, 2026-12-03).
  It has three panels: Health as a segmented bar beside a heart, the wave with
  a dot for each of its turns, and the score beside a star. A game passes its
  own numbers in, and may add a short note to a panel. No game draws its own.
- **Lit keys.** The game lights keys through `state/game-marks.ts`. While it
  has any, the keyboard shows them in place of a lesson's marks.
- **Runs.** A game played to its end is a run of a new kind, `game`, with its
  score, the wave it reached, its longest run and its clean waves (`game`).
  `bpm` is now optional, since a game has none. Runs are stored as JSON, so no
  migration is needed.
- **Badges.** Game badges (`game-…`) are counted from those runs. They are drawn
  as a teal hexagon and shelved under their own heading on the Progress page,
  so there is still one shelf for every badge. A game badge is revealed at
  Game over, and a lesson's results reveal only a lesson's badges, so each
  badge is shown where it was earned (`useBadgeReveal`, `ui/BadgeNews.tsx`;
  2026-12-03, after First Shatter turned up in a lesson's results).

## Why

A game reuses everything a lesson's stage already has: its address, the
lessons list, the keys, the top bar, the runs, the badges. None of that is
written twice. Loading the game only when it opens keeps it off every other
page.
