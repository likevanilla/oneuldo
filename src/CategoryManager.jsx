import { useId, useRef, useState } from 'react'
import Modal from './Modal.jsx'
import { useFormSubmission } from './useFormSubmission.js'
import { isCategoryColor } from './plannerData.js'
import { routineUsesCategory } from './routines.js'

function CategoryForm({ category, onSave, onStartDelete }) {
  const [name, setName] = useState(category?.name ?? '')
  const [color, setColor] = useState(category?.color ?? '#6848ba')
  const [message, setMessage] = useState('')
  const [invalid, setInvalid] = useState(false)
  const formId = useId()
  const nameInput = useRef(null)

  function handleSubmit(event) {
    event.preventDefault()
    const trimmedName = name.trim()

    if (!trimmedName || !isCategoryColor(color)) {
      setInvalid(true)
      setMessage('카테고리 이름과 색상을 확인해 주세요.')
      nameInput.current.focus()
      return
    }

    onSave(category?.id, trimmedName, color)
    setName(category ? trimmedName : '')
    setInvalid(false)
    setMessage(category ? '카테고리를 수정했어요.' : '카테고리를 추가했어요.')
  }

  const submission = useFormSubmission(handleSubmit)

  function updateName(event) {
    setName(event.target.value)
    setInvalid(false)
    setMessage('')
  }

  return (
    <form className="category-form" {...submission} noValidate>
      <label className="sr-only" htmlFor={`${formId}-name`}>{category ? `${category.name} 이름` : '새 카테고리 이름'}</label>
      <input
        id={`${formId}-name`}
        ref={nameInput}
        value={name}
        onChange={updateName}
        placeholder="카테고리 이름"
        required
        aria-invalid={invalid || undefined}
        aria-describedby={message ? `${formId}-message` : undefined}
      />
      <label className="sr-only" htmlFor={`${formId}-color`}>{category ? `${category.name} 색상` : '새 카테고리 색상'}</label>
      <input
        id={`${formId}-color`}
        type="color"
        value={color}
        onChange={(event) => {
          setColor(event.target.value)
          setMessage('')
          setInvalid(false)
        }}
      />
      <button type="submit" className={category ? 'secondary-button' : 'add-button'}>{category ? '저장' : '추가'}</button>
      {category && (
        <button type="button" className="danger-button" onClick={() => onStartDelete(category.id)}>삭제</button>
      )}
      {message && (
        <p id={`${formId}-message`} className={invalid ? 'form-error' : 'form-feedback'} role={invalid ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </form>
  )
}

function CategoryDeletion({ category, categories, todoCount, routineCount, onConfirm, onBack, onDismiss }) {
  const [destinationId, setDestinationId] = useState('')
  const destinationSelectId = useId()
  const linkedCount = todoCount + routineCount
  const canDelete = linkedCount === 0 || categories.some((item) => item.id === destinationId)

  return (
    <Modal title="카테고리 삭제" onDismiss={onDismiss}>
      <p className="modal-message">{`‘${category.name}’ 카테고리를 삭제할까요?`}</p>
      {linkedCount > 0 && (
        categories.length > 0 ? (
          <div className="category-transfer">
            <label htmlFor={destinationSelectId}>{`할 일 ${todoCount}개와 반복 일정 ${routineCount}개를 옮길 카테고리`}</label>
            <select id={destinationSelectId} value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>
              <option value="">카테고리 선택</option>
              {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <p className="form-feedback">예정 날짜와 완료 기록은 그대로 유지돼요.</p>
          </div>
        ) : (
          <p className="modal-message">연결된 할 일과 반복 일정을 옮기려면 먼저 다른 카테고리를 만들어 주세요.</p>
        )
      )}
      <div className="modal-actions">
        <button type="button" className="secondary-button" onClick={onBack}>돌아가기</button>
        <button type="button" className="danger-button" disabled={!canDelete} onClick={() => onConfirm(category.id, destinationId)}>
          {linkedCount > 0 ? '이동 후 삭제' : '삭제 확인'}
        </button>
      </div>
    </Modal>
  )
}

function CategoryManager({ storageNotice, categories, todos, routines, overrides, onSave, onDelete, onDismiss }) {
  const [deletingId, setDeletingId] = useState(null)
  const deletingCategory = categories.find((category) => category.id === deletingId)

  if (deletingCategory) {
    return (
      <CategoryDeletion
        category={deletingCategory}
        categories={categories.filter((category) => category.id !== deletingId)}
        todoCount={todos.filter((todo) => todo.categoryId === deletingId).length}
        routineCount={routines.filter((routine) => routineUsesCategory(routine, deletingId)
          || overrides.some((override) => override.routineId === routine.id && override.categoryId === deletingId)).length}
        onConfirm={(id, destinationId) => {
          onDelete(id, destinationId)
          setDeletingId(null)
        }}
        onBack={() => setDeletingId(null)}
        onDismiss={onDismiss}
      />
    )
  }

  return (
    <Modal title="카테고리 관리" onDismiss={onDismiss}>
      {storageNotice}
      <h3>카테고리 추가</h3>
      <CategoryForm onSave={onSave} />
      {categories.length > 0 && (
        <ul className="category-list">
          {categories.map((category) => (
            <li key={category.id}>
              <CategoryForm category={category} onSave={onSave} onStartDelete={setDeletingId} />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

export default CategoryManager
