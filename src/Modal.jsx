import { useEffect, useId, useRef } from 'react'

function Modal({ title, onDismiss, initialFocus, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    const opener = document.activeElement
    dialog.showModal()
    initialFocus?.current?.focus()
    return () => {
      dialog.close()
      // React may remove the dialog before native focus restoration can run.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [initialFocus])

  return (
    <dialog
      className="app-modal"
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
    >
      <div className="modal-header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="secondary-button" onClick={onDismiss}>닫기</button>
      </div>
      {children}
    </dialog>
  )
}

export default Modal
