import * as React from 'react'

/** A sentence with every match of `marks` in bold. `marks` captures the whole match, once. */
export const bolded = (text: string, marks: RegExp): React.ReactNode[] =>
  text.split(marks).map((part, at) => (at % 2 === 1 ? <strong key={at}>{part}</strong> : part))

/** A sentence with these phrases in bold, in the order they come, each where it next appears. */
export function boldedPhrases(text: string, phrases: readonly string[] = []): React.ReactNode[] {
  let from = 0
  const parts = phrases.flatMap((phrase) => {
    const at = text.indexOf(phrase, from)
    if (at < 0) return []
    const before = text.slice(from, at)
    from = at + phrase.length
    return [before, <strong key={at}>{phrase}</strong>]
  })
  return [...parts, text.slice(from)]
}
