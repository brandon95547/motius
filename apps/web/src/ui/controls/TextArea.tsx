import type * as React from 'react'
import { cn } from '@/lib/cn'
import { controlShell } from './control-shell'

/** A few lines of text to type, in the same shell as every other field. */
export function TextArea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={2}
      {...props}
      className={cn(
        controlShell(props.disabled),
        'rounded-[var(--radius-md)] px-3 py-2 text-body-sm',
        'resize-y',
        className,
      )}
    />
  )
}
