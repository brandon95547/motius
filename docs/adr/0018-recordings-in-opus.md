# 0018 The recordings are Opus in WebM

Accepted, 2026-12-16. Replaces the `.mp3` in 0014 and 0015: a recording's place is now `narration/<name>.webm` or `guide/<name>.webm`.

**Context.** The spoken recordings (each lesson's introduction, the challenges' lines and the guide's) were MP3s at about 68 kbps: 47 files, 3.6 MB. They are one voice speaking, and Opus is made for that: it keeps speech clear at a fraction of an MP3's rate. The user asked for them in Opus, with their loudness mastering kept (2026-12-16).

**Choice.**

- **Opus in WebM, mono, 24 kbps.** The 47 files come to 1.5 MB. WebM is the container that every browser decodes, including Safari's `decodeAudioData`, which the guide's voice uses, since Safari 17.4 (iOS and macOS, March 2024). Ogg and MP4 Opus are less consistent there.
- **The loudness is kept.** A plain encode comes out 0.3 to 0.7 LU quieter, because Opus trims the very top of the voice, and the loudness meter weighs that. Each file was measured before and after, and the missing gain was put back with a limiter half a decibel under the source's own peak. Every file matches its source's integrated loudness to 0.1 LU, and its true peak stays under 0 dBTP.
- **One command for a new take:** `npm run recording -- <take.mp3> narration/<name>` (`scripts/recording.mjs`) does the same encode and matching. A take that is already mono Opus is moved into WebM as it is, with nothing lost.
- **Saved words follow.** Migration 9 renames the keys in `voice_words` from `.mp3` to `.webm`, and the schema accepts only `.webm`.
- The sound effects and the background music stay as they are: they are not speech, and they load once.

**Why.** The recordings are downloaded the first time each dialog plays, so smaller files mean a dialog speaks sooner on a slow phone. Safari before 17.4 can't decode them. That is about two and a half years of iPhones back, and the rest of the app is unchanged there.
