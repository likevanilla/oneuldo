import { useId, useRef, useState } from 'react'
import Modal from './Modal.jsx'
import { getRoutineErrors, weekdayNames } from './routines.js'

function RoutineManager({ categories, routines, selectedDate, defaultWeekday, createId, onAdd, onDismiss }) {
  const formId = useId()
  const titleInput = useRef(null)
  const [title, setTitle] = useState('')
  const [submissionId, setSubmissionId] = useState(createId)
  const [draftCategory, setDraftCategory] = useState('')
  const [frequency, setFrequency] = useState('daily')
  const [weekdays, setWeekdays] = useState([defaultWeekday])
  const [startDate, setStartDate] = useState(selectedDate)
  const [endDate, setEndDate] = useState('')
  const [noEndDate, setNoEndDate] = useState(true)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const categoryId = categories.some((category) => category.id === draftCategory) ? draftCategory : categories[0]?.id ?? ''

  function submit(event) {
    event.preventDefault()
    const values = { title, categoryId, frequency, weekdays: frequency === 'daily' ? [] : weekdays, startDate, endDate: noEndDate ? null : endDate }
    const nextErrors = getRoutineErrors(values, categories)
    setErrors(nextErrors)
    setMessage('')
    const [invalidField] = Object.keys(nextErrors)
    if (invalidField) {
      const field = event.currentTarget.elements.namedItem(invalidField)
      if (field?.focus) field.focus()
      else event.currentTarget.querySelector('[name="weekdays"]')?.focus()
      return
    }
    onAdd(values, submissionId)
    setSubmissionId(createId())
    setTitle('')
    setMessage('반복 일정을 추가했어요.')
    titleInput.current.focus()
  }

  function errorProps(field) {
    return { 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': errors[field] ? formId + '-error' : undefined }
  }

  return (
    <Modal title="반복 일정" onDismiss={onDismiss}>
      {categories.length === 0 ? <p className="empty-state">반복 일정을 추가하려면 카테고리를 먼저 만들어 주세요.</p> : (
        <form className="routine-form" onSubmit={submit} noValidate>
          <label htmlFor={formId + '-title'}>반복 일정 제목</label>
          <input id={formId + '-title'} name="title" ref={titleInput} value={title} onChange={(event) => setTitle(event.target.value)} required {...errorProps('title')} />
          <label htmlFor={formId + '-category'}>카테고리</label>
          <select id={formId + '-category'} name="categoryId" value={categoryId} onChange={(event) => setDraftCategory(event.target.value)} {...errorProps('categoryId')}>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <label htmlFor={formId + '-frequency'}>반복 주기</label>
          <select id={formId + '-frequency'} name="frequency" value={frequency} onChange={(event) => setFrequency(event.target.value)}>
            <option value="daily">매일</option>
            <option value="weekly">매주</option>
          </select>
          {frequency === 'weekly' && (
            <fieldset className="routine-weekdays" {...errorProps('weekdays')}>
              <legend>반복할 요일 (하나 이상)</legend>
              {weekdayNames.map((day, index) => (
                <label key={day}>
                  <input type="checkbox" name="weekdays" value={index} checked={weekdays.includes(index)} onChange={(event) => {
                    setWeekdays(event.target.checked ? [...weekdays, index] : weekdays.filter((value) => value !== index))
                  }} />
                  {day}
                </label>
              ))}
            </fieldset>
          )}
          <label htmlFor={formId + '-start'}>시작일</label>
          <input id={formId + '-start'} type="date" name="startDate" min="0001-01-01" max="9999-12-31" value={startDate} onChange={(event) => setStartDate(event.target.value)} required {...errorProps('startDate')} />
          <label className="routine-no-end"><input type="checkbox" checked={noEndDate} onChange={(event) => setNoEndDate(event.target.checked)} />종료일 없음</label>
          {!noEndDate && (
            <>
              <label htmlFor={formId + '-end'}>종료일 (이 날짜까지 반복)</label>
              <input id={formId + '-end'} type="date" name="endDate" min={startDate || '0001-01-01'} max="9999-12-31" value={endDate} onChange={(event) => setEndDate(event.target.value)} required {...errorProps('endDate')} />
            </>
          )}
          {Object.keys(errors).length > 0 && <p id={formId + '-error'} className="form-error" role="alert">{Object.values(errors).join(' ')}</p>}
          {message && <p className="form-feedback" role="status">{message}</p>}
          <button type="submit" className="add-button">반복 일정 추가</button>
        </form>
      )}
      <section className="routine-list-section" aria-labelledby={formId + '-list'}>
        <h3 id={formId + '-list'}>등록한 반복 일정</h3>
        {routines.length === 0 ? <p className="form-feedback">아직 등록한 반복 일정이 없어요.</p> : (
          <ul className="routine-list">
            {routines.map((routine) => (
              <li key={routine.id}>
                <strong>{routine.title}</strong>
                <p>{categories.find((category) => category.id === routine.categoryId)?.name} · {routine.frequency === 'daily' ? '매일' : '매주 ' + routine.weekdays.map((day) => weekdayNames[day]).join('·')}</p>
                <p><time dateTime={routine.startDate}>{routine.startDate}</time> ~ {routine.endDate ? <time dateTime={routine.endDate}>{routine.endDate}</time> : '종료일 없음'}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Modal>
  )
}

export default RoutineManager
