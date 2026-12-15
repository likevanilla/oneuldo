import { useRef } from 'react'

export function useFormSubmission(onSubmit) {
  const composing = useRef(false)
  const submitting = useRef(false)

  return {
    onCompositionStart() { composing.current = true },
    onCompositionEnd() { composing.current = false },
    onKeyDown(event) {
      if (event.key === 'Enter' && (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) {
        event.preventDefault()
      }
    },
    onSubmit(event) {
      event.preventDefault()
      if (composing.current || submitting.current) return
      submitting.current = true
      try {
        onSubmit(event)
      } finally {
        // Two submit events in the same turn must not create two records.
        queueMicrotask(() => { submitting.current = false })
      }
    },
  }
}
