import * as React from 'react'
import { cn } from '@/lib/cn'

/**
 * What a finished run was made of, a fact to a row with its icon before it:
 * a lesson's results and a Training Camp game's Game over (the user,
 * 2026-12-02: one component for each kind of thing).
 */
export function FactList({
  className,
  children,
}: {
  /** Where its page places it, as the results lay it beside the ring. */
  className?: string
  children: React.ReactNode
}) {
  return <ul className={cn('fact-list', className)}>{children}</ul>
}

export function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li>
      {icon}
      {children}
    </li>
  )
}
