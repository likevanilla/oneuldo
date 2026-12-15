import { useId, useRef, useState } from 'react'
import { getTodoErrors } from './plannerData.js'
import { useFormSubmission } from './useFormSubmission.js'

function TodoForm({ categories, selectedDate, todo, onSave }) {
  const [title, setTitle] = useState(todo?.title ?? '')
  const [draftCategory, setDraftCategory] = useState(todo?.categoryId ?? '')
  const [scheduledDate, setScheduledDate] = useState(todo?.scheduledDate ?? selectedDate)
  const [errors, setErrors] = useState({})
  const formId = useId()
  const titleInput = useRef(null)
  const categoryId = categories.some((category) => category.id === draftCategory)
    ? draftCategory
    : categories[0]?.id ?? ''

  function handleSubmit(event) {
    event.preventDefault()
    const values = { title, categoryId, scheduledDate: todo ? scheduledDate : selectedDate }
    const nextErrors = getTodoErrors(values, categories)
    const [invalidField] = Object.keys(nextErrors)
    setErrors(nextErrors)

    if (invalidField) {
      event.currentTarget.elements.namedItem(invalidField)?.focus()
      return
    }

    onSave(values)
    if (!todo) {
      setTitle('')
      titleInput.current.focus()
    }
  }

  const submission = useFormSubmission(handleSubmit)

  if (!categories.length) return <p className="empty-state">할 일을 추가하려면 카테고리를 먼저 만들어 주세요.</p>

  return (
    <form className={todo ? 'todo-form todo-edit-form' : 'todo-form'} {...submission} noValidate>
      <label htmlFor={`${formId}-title`} className={todo ? undefined : 'sr-only'}>할 일 제목</label>
      <input
        ref={titleInput}
        id={`${formId}-title`}
        name="title"
        type="text"
        placeholder={todo ? '할 일 제목' : '할 일을 입력해 주세요'}
        value={title}
        required
        aria-invalid={errors.title ? true : undefined}
        aria-describedby={errors.title ? `${formId}-error` : undefined}
        onChange={(event) => {
          setTitle(event.target.value)
          if (errors.title) setErrors({ ...errors, title: undefined })
        }}
      />
      {todo && (
        <>
          <label htmlFor={`${formId}-date`}>날짜</label>
          <input
            id={`${formId}-date`}
            name="scheduledDate"
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            required
            value={scheduledDate}
            aria-invalid={errors.scheduledDate ? true : undefined}
            aria-describedby={errors.scheduledDate ? `${formId}-error` : undefined}
            onChange={(event) => {
              setScheduledDate(event.target.value)
              if (errors.scheduledDate) setErrors({ ...errors, scheduledDate: undefined })
            }}
          />
        </>
      )}
      <label htmlFor={`${formId}-category`} className={todo ? undefined : 'sr-only'}>카테고리</label>
      <select
        id={`${formId}-category`}
        name="categoryId"
        value={categoryId}
        aria-invalid={errors.categoryId ? true : undefined}
        aria-describedby={errors.categoryId ? `${formId}-error` : undefined}
        onChange={(event) => {
          setDraftCategory(event.target.value)
          if (errors.categoryId) setErrors({ ...errors, categoryId: undefined })
        }}
      >
        {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select>
      <button type="submit" className="add-button">
        {!todo && <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>}
        {todo ? '저장' : '추가'}
      </button>
      {Object.values(errors).some(Boolean) && (
        <p id={`${formId}-error`} className="form-error" role="alert">{Object.values(errors).filter(Boolean).join(' ')}</p>
      )}
    </form>
  )
}

export default TodoForm
