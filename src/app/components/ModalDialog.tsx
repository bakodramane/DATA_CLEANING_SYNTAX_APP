import { useEffect, useId, useRef, type ReactNode } from 'react'

interface ModalDialogProps {
  title: string
  onCancel: () => void
  children: ReactNode
}

/**
 * A native modal dialog: focus stays inside, Escape cancels, and focus returns
 * to where it was. The element marked data-autofocus is focused first.
 */
export function ModalDialog({ title, onCancel, children }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current!
    const previous = document.activeElement as HTMLElement | null

    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()

    return () => {
      dialog.close()

      if (previous?.isConnected) {
        previous.focus()
      }
    }
  }, [])

  return (
    <dialog
      className="modal-dialog"
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      onClose={(event) => {
        // The browser may close the dialog on a repeated Escape.
        if (!event.currentTarget.open) {
          onCancel()
        }
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  )
}
