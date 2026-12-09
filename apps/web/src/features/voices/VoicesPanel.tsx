import * as React from 'react'
import { Check } from 'lucide-react'
import { api } from '@/lib/api'
import { TextArea } from '@/ui/Controls'
import { Narration } from '@/ui/Narration'
import { listVoices, VOICE_GROUPS, type Voice } from './voice-list'

/**
 * The admin page's Voices tab (the user, 2026-11-29): every recording the app
 * plays, to listen to one by one and see what we have. Each says what plays
 * it, and its words: shown where a lesson or a dialog holds them, typed by the
 * admin where nothing does (a guide's line, a recording no lesson plays yet).
 * Typed words are saved on the server as the field is left.
 */
export function VoicesPanel() {
  const [voices, setVoices] = React.useState<Voice[] | null>(null)
  const [typed, setTyped] = React.useState<Record<string, string>>({})
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    const ask = new AbortController()
    Promise.all([listVoices(), api.listVoiceWords(ask.signal)])
      .then(([list, { items }]) => {
        setVoices(list)
        setTyped(Object.fromEntries(items.map((item) => [item.file, item.words])))
      })
      .catch((error: unknown) => {
        if (ask.signal.aborted) return
        console.error('Motius could not list the recordings.', error)
        setFailed(true)
      })
    return () => ask.abort()
  }, [])

  return (
    <section className="voices" aria-labelledby="voices-title">
      <header>
        <h2 id="voices-title" className="voices__title">
          Voices
        </h2>
        <p className="voices__line">
          Every recording the app plays. Where a lesson holds the words they show here; type the
          words of the rest.
        </p>
      </header>
      {failed && <p role="alert">The recordings could not be listed. Reload to try again.</p>}
      {!voices && !failed && <p className="voices__line">Listing the recordings…</p>}
      {voices &&
        VOICE_GROUPS.map((group) => {
          const these = voices.filter((voice) => voice.group === group)
          if (these.length === 0) return null
          return (
            <section key={group} className="voices__group">
              <h3 className="voices__group-title">
                {group} <span className="voices__count">{these.length}</span>
              </h3>
              <ul className="voices__rows">
                {these.map((voice) => (
                  <VoiceRow key={voice.file} voice={voice} typed={typed[voice.file] ?? ''} />
                ))}
              </ul>
            </section>
          )
        })}
    </section>
  )
}

function VoiceRow({ voice, typed }: { voice: Voice; typed: string }) {
  const [folder, name] = voice.file.split('/') as ['narration' | 'guide', string]
  const [words, setWords] = React.useState(typed)
  const [saved, setSaved] = React.useState(typed)
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const fieldId = `words-${voice.file}`

  const save = () => {
    if (words.trim() === saved.trim()) return
    setStatus('saving')
    api
      .setVoiceWords({ file: voice.file, words })
      .then((kept) => {
        setSaved(kept.words)
        setStatus('saved')
      })
      .catch((error: unknown) => {
        console.error(`Motius could not save the words of ${voice.file}.`, error)
        setStatus('failed')
      })
  }

  return (
    <li className="voices__row">
      <Narration
        file={name}
        folder={folder}
        open={false}
        remembers={false}
        variant="tonal"
        label={`Play ${name}`}
      />
      <div className="voices__about">
        <span className="voices__name">{name}</span>
        <span className="voices__used">
          {voice.usedBy.length > 0 ? voice.usedBy.join(' · ') : 'Not used anywhere'}
        </span>
      </div>
      {voice.words !== null ? (
        <p className="voices__words">{voice.words}</p>
      ) : (
        <div className="voices__typed">
          <label htmlFor={fieldId} className="voices__label">
            What it says
            <span className="voices__status" role="status">
              {status === 'saving' && 'Saving…'}
              {status === 'saved' && (
                <>
                  <Check size={14} aria-hidden /> Saved
                </>
              )}
              {status === 'failed' && 'Not saved. Try again.'}
            </span>
          </label>
          <TextArea
            id={fieldId}
            value={words}
            maxLength={2000}
            placeholder="Type what it says"
            onChange={(event) => setWords(event.target.value)}
            onBlur={save}
          />
        </div>
      )}
    </li>
  )
}
