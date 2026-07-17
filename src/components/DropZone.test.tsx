import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DropZone } from './DropZone'

describe('DropZone', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('opens the file picker and forwards files selected from the hidden input', () => {
    const onFiles = vi.fn()
    const inputClick = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined)
    const { container } = render(
      <DropZone
        label="Drop project files"
        detail="Local files only"
        browseLabel="Choose files"
        accept=".md"
        multiple
        compact
        onFiles={onFiles}
        testId="drop-target"
      >
        <span>Ready</span>
      </DropZone>
    )

    const target = screen.getByTestId('drop-target')
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    expect(target).toHaveClass('drop-zone--compact')
    expect(screen.getByText('Local files only')).toBeInTheDocument()
    expect(screen.getByText('Ready')).toBeInTheDocument()
    expect(input).toHaveAttribute('accept', '.md')
    expect(input).toHaveAttribute('multiple')

    fireEvent.click(screen.getByRole('button', { name: 'Choose files' }))
    expect(inputClick).toHaveBeenCalledOnce()

    fireEvent.change(input, { target: { files: [] } })
    expect(onFiles).not.toHaveBeenCalled()

    const first = new File(['# One'], 'AGENTS.md', { type: 'text/markdown' })
    const second = new File(['{}'], 'package.json', { type: 'application/json' })
    fireEvent.change(input, { target: { files: [first, second] } })

    expect(onFiles).toHaveBeenCalledWith([first, second])
    expect(input.value).toBe('')
  })

  it('tracks drag state, ignores leave events inside the target, and receives dropped files', () => {
    const onFiles = vi.fn().mockResolvedValue(undefined)
    render(<DropZone label="Drop here" browseLabel="Browse" onFiles={onFiles} />)

    const target = screen.getByTestId('file-dropzone')
    const child = screen.getByText('Drop here')
    const file = new File(['content'], 'AGENTS.md', { type: 'text/markdown' })

    fireEvent.dragEnter(target)
    expect(target).toHaveClass('is-dragging')

    const insideLeave = new Event('dragleave', { bubbles: true, cancelable: true })
    Object.defineProperty(insideLeave, 'relatedTarget', { value: child })
    fireEvent(target, insideLeave)
    expect(target).toHaveClass('is-dragging')

    fireEvent.dragLeave(target, { relatedTarget: document.body })
    expect(target).not.toHaveClass('is-dragging')

    fireEvent.dragEnter(target)
    fireEvent.dragOver(target)
    fireEvent.drop(target, { dataTransfer: { files: [file] } })

    expect(target).not.toHaveClass('is-dragging')
    expect(onFiles).toHaveBeenCalledWith([file])
  })
})
