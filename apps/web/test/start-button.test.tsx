import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StartButton } from '@/ui/Button'

afterEach(cleanup)

describe('StartButton', () => {
  it('starts on a click without taking focus from the press, so the keys played next never press it', () => {
    const start = vi.fn()
    render(<StartButton onClick={start}>Start</StartButton>)
    const button = screen.getByRole('button', { name: 'Start' })
    // A mouse press whose default is kept from it never moves focus.
    expect(fireEvent.mouseDown(button)).toBe(false)
    fireEvent.click(button)
    expect(start).toHaveBeenCalledOnce()
  })

  it('is still reached from the keyboard', () => {
    render(<StartButton>Start</StartButton>)
    const button = screen.getByRole('button', { name: 'Start' })
    button.focus()
    expect(document.activeElement).toBe(button)
  })
})
