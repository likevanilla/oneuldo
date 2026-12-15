import { useId, useRef, useState } from 'react'
import { getDateKey } from './dates.js'
import { useFormSubmission } from './useFormSubmission.js'
import { getLatestRoutineRule, getRoutineErrors, weekdayNames } from './routines.js'

function RoutineForm({ categories, selectedDate, defaultWeekday, createId, onSave, routine }) {
  const formId = useId()
  const rule = routine ? getLatestRoutineRule(routine) : null
  const today = getDateKey(new Date())
  const minStartDate = routine ? [today, routine.startDate].sort().at(-1) : '0001-01-01'
  const titleInput = useRef(null)
  const [title, setTitle] = useState(rule?.title ?? '')
  const [submissionId, setSubmissionId] = useState(createId)
  const [draftCategory, setDraftCategory] = useState(rule?.categoryId ?? '')
  const [frequency, setFrequency] = useState(rule?.frequency ?? 'daily')
  const [weekdays, setWeekdays] = useState(rule?.weekdays ?? [defaultWeekday])
  const [startDate, setStartDate] = useState(routine ? [selectedDate, minStartDate].sort().at(-1) : selectedDate)
  const [endDate, setEndDate] = useState(rule?.endDate ?? '')
  const [noEndDate, setNoEndDate] = useState(!rule?.endDate)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const categoryId = categories.some((category) => category.id === draftCategory) ? draftCategory : categories[0]?.id ?? ''

  function submit(event) {
    event.preventDefault()
    const values = { title, categoryId, frequency, weekdays: frequency === 'daily' ? [] : weekdays, startDate, endDate: noEndDate ? null : endDate }
    const nextErrors = getRoutineErrors(values, categories)
    if (routine && startDate < minStartDate) nextErrors.startDate = '적용일은 오늘과 최초 시작일보다 빠를 수 없어요.'
    setErrors(nextErrors)
    setMessage('')
    const [invalidField] = Object.keys(nextErrors)
    if (invalidField) {
      const field = event.currentTarget.elements.namedItem(invalidField)
      if (field?.focus) field.focus()
      else event.currentTarget.querySelector('[name="weekdays"]')?.focus()
      return
    }
    onSave(values, submissionId)
    if (routine) return
    setSubmissionId(createId())
    setTitle('')
    setMessage('반복 일정을 추가했어요.')
    titleInput.current.focus()
  }

  function errorProps(field) {
    return { 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': errors[field] ? formId + '-error' : undefined }
  }

  const submission = useFormSubmission(submit)

  return (
    <form className="routine-form" {...submission} noValidate>
      {routine && <p className="form-feedback">적용일 이전 일정과 이미 완료·수정·이동한 일정은 유지돼요. 적용일 이후에 예약한 규칙 변경·종료는 새 설정으로 바뀌어요.</p>}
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
      <label htmlFor={formId + '-start'}>{routine ? '변경 적용일' : '시작일'}</label>
      <input id={formId + '-start'} type="date" name="startDate" min={minStartDate} max="9999-12-31" value={startDate} onChange={(event) => setStartDate(event.target.value)} required {...errorProps('startDate')} />
      <label className="routine-no-end"><input type="checkbox" checked={noEndDate} onChange={(event) => setNoEndDate(event.target.checked)} />종료일 없음</label>
      {!noEndDate && (
        <>
          <label htmlFor={formId + '-end'}>종료일 (이 날짜까지 반복)</label>
          <input id={formId + '-end'} type="date" name="endDate" min={startDate || '0001-01-01'} max="9999-12-31" value={endDate} onChange={(event) => setEndDate(event.target.value)} required {...errorProps('endDate')} />
        </>
      )}
      {Object.keys(errors).length > 0 && <p id={formId + '-error'} className="form-error" role="alert">{Object.values(errors).join(' ')}</p>}
      {message && <p className="form-feedback" role="status">{message}</p>}
      <button type="submit" className="add-button">{routine ? '규칙 저장' : '반복 일정 추가'}</button>
    </form>
  )
}

export default RoutineForm
