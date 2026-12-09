# 14. Every recording is listed, with its words, on the admin page

## Context

The app plays recorded voices: each lesson's objective, a few challenges and
dialogs, and the guide's lines. The admin wanted to hear them all in one place
and know what each says, typing the words by hand rather than sending the
audio to a transcription service (2026-11-29).

## Choice

- `lib/recordings.ts` lists every recording (moved to `src/assets/`, see
  [0015](0015-sound-served-by-hash.md)); a test keeps it the same as the folders.
- The admin page has two tabs, Lesson settings and Voices, reached from Admin
  in the account menu (admins are `ADMIN_EMAILS`).
- Voices shows each recording's words from the lesson or dialog that holds
  them. Where nothing does, the admin types them; they are kept in the
  `voice_words` table through `GET` and `PUT /voices/words`, admins only.
- `public/guide/guide.txt` is gone: the tab is the one home of those words.

## Why

Words a lesson already holds are not typed twice, and typed words live in one
place that every admin sees. No outside service hears the recordings.
