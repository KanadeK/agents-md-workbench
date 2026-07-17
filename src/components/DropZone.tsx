import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { UploadSimple } from '@phosphor-icons/react'

interface DropZoneProps {
  label: string
  detail?: string
  browseLabel: string
  accept?: string
  multiple?: boolean
  onFiles: (files: File[]) => void | Promise<void>
  compact?: boolean
  children?: ReactNode
  testId?: string
}

export function DropZone({
  accept,
  browseLabel,
  children,
  compact = false,
  detail,
  label,
  multiple = false,
  onFiles,
  testId = 'file-dropzone'
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const receive = (files: FileList | null) => {
    if (!files?.length) return
    void onFiles(Array.from(files))
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    receive(event.dataTransfer.files)
  }

  return (
    <div
      className={`drop-zone${dragging ? ' is-dragging' : ''}${compact ? ' drop-zone--compact' : ''}`}
      onDragEnter={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        const nextTarget = event.relatedTarget
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setDragging(false)
        }
      }}
      onDrop={handleDrop}
      data-testid={testId}
    >
      <UploadSimple aria-hidden="true" />
      <div className="drop-zone__copy">
        <strong>{label}</strong>
        {detail ? <span>{detail}</span> : null}
      </div>
      {children}
      <button className="drop-zone__button" type="button" onClick={() => inputRef.current?.click()}>
        {browseLabel}
      </button>
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept={accept}
        multiple={multiple}
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          receive(event.target.files)
          event.target.value = ''
        }}
      />
    </div>
  )
}
