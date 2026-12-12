import { useEffect, useId, useRef } from 'react'

function Modal({ title, onDismiss, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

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
