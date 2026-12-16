#!/usr/bin/env node
/**
 * Puts a new take among the recordings: Opus in WebM, mono, 24 kbps, at the
 * loudness it was mastered to (docs/adr/0018-recordings-in-opus.md).
 *
 * Opus trims the very top of the voice, which the loudness meter weighs, so a
 * plain encode comes out a few tenths of a decibel quieter than its source.
 * Each take is measured before and after, and the gain that closes the gap is
 * put back, with a limiter half a decibel under the source's own peak.
 *
 *   npm run recording -- ~/Downloads/take.mp3 narration/half-steps
 *
 * Needs ffmpeg with libopus.
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ASSETS = fileURLToPath(new URL('../apps/web/src/assets/', import.meta.url))
const [source, place] = process.argv.slice(2)
if (!source || !/^(narration|guide)\/[a-z0-9-]+$/.test(place ?? '')) {
  console.error('Usage: npm run recording -- <take.mp3> <narration|guide>/<name>')
  process.exit(1)
}
const target = `${ASSETS}${place}.webm`

/** A file's integrated loudness (LUFS) and true peak (dBTP). */
function measure(file) {
  const run = spawnSync(
    'ffmpeg',
    ['-nostdin', '-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
    { encoding: 'utf8' },
  )
  const summary = run.stderr.slice(run.stderr.lastIndexOf('Summary:'))
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1])
  const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1])
  if (Number.isNaN(loudness) || Number.isNaN(peak)) throw new Error(`Could not measure ${file}`)
  return { loudness, peak }
}

function encode(gain, limit) {
  const run = spawnSync('ffmpeg', [
    ...['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', source],
    ...['-map_metadata', '-1', '-ac', '1'],
    ...['-af', `volume=${gain}dB,alimiter=limit=${limit}:level=disabled:attack=1:release=50`],
    ...['-c:a', 'libopus', '-b:a', '24k', '-vbr', 'on', '-application', 'audio', target],
  ])
  if (run.status !== 0) throw new Error(`ffmpeg failed: ${run.stderr}`)
}

const was = measure(source)
const limit = (10 ** ((was.peak - 0.5) / 20)).toFixed(4)
let gain = 0
for (let pass = 0; pass < 3; pass++) {
  encode(gain.toFixed(2), limit)
  gain += was.loudness - measure(target).loudness
}
encode(gain.toFixed(2), limit)
const now = measure(target)
console.log(
  `${place}.webm: ${now.loudness} LUFS (source ${was.loudness}), peak ${now.peak} dBTP (source ${was.peak})`,
)
