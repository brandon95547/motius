import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { IconButton } from './Button'
import { Checkbox } from './controls/Checkbox'
import { useDismissable, useFocusTrap, useMediaQuery } from '@/lib/hooks'

/* ===========================================================================
   DIALOG — UI Bible spec.

   A panel in the middle of the screen, over a scrim. It stops everything, so
   it is for the short task the page behind makes no sense without: choosing
   the song before there is a song to show. Anything read beside the workspace,
   or changed while watching it land, is a Drawer.

   Three sizes, one shape: every dialog is 4:3 — a notice (36 x 27rem: a
   line or two to read and close, as which hand is which), small (48 x 36rem:
   a lesson's introduction and results) or large (64 x 48rem: a picker that
   needs the room) — so one dialog never looks like a different kind of thing
   from another. On a screen too short or narrow for it, the whole panel
   scales down, still 4:3, rather than being squashed. Its height is fixed by
   its shape, so the body scrolls when it says more than fits, while the
   header and footer stay put. On a phone a small or large one fills the
   screen: a centered panel there has no margins to spare. A notice stays a
   card in the middle, as it fits.
   ======================================================================== */

export type DialogSize = 'notice' | 'sm' | 'lg'

/*
 * The dialogs open, the last opened on top. A dialog opened from another
 * (the finger numbers, from a challenge) is the only one Escape, a press
 * outside and Tab act on; the one under it waits, open, until it closes.
 */
let stack: readonly symbol[] = []
const listeners = new Set<() => void>()
function setStack(next: readonly symbol[]) {
  stack = next
  listeners.forEach((listener) => listener())
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether this dialog, while open, is the one on top. */
function useOnTop(open: boolean) {
  const [id] = React.useState(() => Symbol('dialog'))
  React.useEffect(() => {
    if (!open) return
    setStack([...stack, id])
    return () => setStack(stack.filter((each) => each !== id))
  }, [open, id])
  const top = React.useSyncExternalStore(subscribe, () => stack[stack.length - 1])
  return open && (top === id || top === undefined)
}

/* The width, and through the 4:3 shape the height: no wider than the size,
   than the screen less its margins, or than the screen's height allows. */
const widths: Record<DialogSize, string> = {
  notice: 'w-[min(36rem,calc(100vw-2rem),calc((100dvh-3rem)*4/3))]',
  sm: 'w-[min(48rem,calc(100vw-3rem),calc((100dvh-3rem)*4/3))]',
  lg: 'w-[min(64rem,calc(100vw-3rem),calc((100dvh-3rem)*4/3))]',
}

export function Dialog({
  open,
  onClose,
  eyebrow,
  title,
  description,
  children,
  footer,
  size = 'sm',
  fillsPhone = false,
  flush,
  showNext,
  start,
  aside,
}: {
  open: boolean
  onClose: () => void
  /** Where it is, in small capitals above the title: a chapter, a section. */
  eyebrow?: string
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
  size?: DialogSize
  /** A notice with more than a line or two to show (a drawing): on a phone it fills the screen, as a small one does. */
  fillsPhone?: boolean
  /** The body lays itself out and scrolls its own regions: no padding here. */
  flush?: boolean
  /**
   * A dialog the player can turn off for next time — an introduction, a
   * reminder, a tip: its box, at the footer's start, with the actions at its end.
   * Worded the same on every dialog: "Show next time" (the user, 2026-12-14).
   */
  showNext?: { checked: boolean; onChange: (checked: boolean) => void }
  /** At the footer's start, after any Show next time: a way to more help, such as the finger numbers. */
  start?: React.ReactNode
  /** Beside the title, before the close button: where the player is, in a run of dialogs. */
  aside?: React.ReactNode
}) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  // A phone, upright or on its side: either way a 4:3 panel would leave no
  // room inside it, so it takes the whole screen.
  const isNarrow = useMediaQuery('(max-width: 39.999rem), (max-height: 29.999rem)')
  const titleId = React.useId()
  const descriptionId = React.useId()

  const onTop = useOnTop(open)
  useDismissable(onTop, onClose, [panelRef])
  useFocusTrap(onTop, panelRef)

  // Focus moves into the panel on open and goes back where it was on close,
  // and the page behind stops scrolling. The panel takes the focus rather than
  // its first field: on a touch screen a focused field brings up the keyboard
  // over the thing that was just opened.
  React.useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null

  // On the page's own top layer, at the end of <body>: wherever a dialog is
  // opened from, a stage's or panel's stacking (a game's field, say) can never
  // draw the bar or the keys over it.
  return createPortal(
    <div
      className={cn('fixed inset-0 z-50 grid place-items-center', !isNarrow && 'p-6')}
      role="presentation"
    >
      {/* Dimmed and a little out of focus: the page reads as paused, not gone. */}
      <div
        className="absolute inset-0 bg-[var(--ds-layer-scrim)] backdrop-blur-[2px] motion-safe:animate-[fade-in_160ms_cubic-bezier(0.2,0,0,1)_both]"
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex flex-col overflow-hidden bg-[var(--c-bar-raised)] shadow-e5 outline-none',
          'motion-safe:animate-[scale-in_200ms_cubic-bezier(0.32,0.72,0,1)_both]',
          isNarrow && (size !== 'notice' || fillsPhone)
            ? 'h-dvh w-full'
            : cn(
                'aspect-[4/3] rounded-[var(--radius-2xl)] border border-[var(--ds-border)]',
                widths[size],
              ),
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--ds-border-subtle)] px-6 pt-5 pb-4">
          <div className="flex min-w-0 flex-col gap-1">
            {eyebrow && (
              <p className="text-label uppercase tracking-[0.09em] text-[var(--ds-fg-secondary)]">
                {eyebrow}
              </p>
            )}
            <h2 id={titleId} className="text-h3 text-[var(--ds-fg)]">
              {title}
            </h2>
            {description && (
              // A subheading, in the text's own colour: on the dark panel a
              // muted grey under a bright title read as faint.
              <p id={descriptionId} className="text-body-lg font-medium text-[var(--ds-fg)]">
                {description}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-4">
            {aside}
            <IconButton label="Close" icon={<X />} size="sm" onClick={onClose} />
          </div>
        </header>

        <div
          className={cn(
            // What a dialog says is read, so it is in the text's own colour.
            'min-h-0 flex-1 text-body text-[var(--ds-fg)]',
            flush ? 'flex flex-col' : 'overflow-y-auto px-6 py-5',
          )}
        >
          {children}
        </div>

        {(footer || showNext || start) && (
          <footer className="flex flex-wrap items-center justify-end gap-2.5 coarse:gap-3 border-t border-[var(--ds-border-subtle)] px-6 py-4">
            {(showNext || start) && (
              <div className="mr-auto flex flex-wrap items-center gap-x-4 gap-y-2">
                {showNext && (
                  <Checkbox
                    label="Show next time"
                    checked={showNext.checked}
                    onChange={showNext.onChange}
                  />
                )}
                {start}
              </div>
            )}
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  )
}
