import { useId, useState } from 'react'
import Modal from './Modal.jsx'
import RoutineForm from './RoutineForm.jsx'
import { getDateKey } from './dates.js'
import { getLatestRoutineRule, weekdayNames } from './routines.js'

function RoutineStop({ routine, onSave, onDismiss }) {
  const minDate = [getDateKey(new Date()), routine.startDate].sort().at(-1)
  const [startDate, setStartDate] = useState(minDate)
  const [error, setError] = useState('')
  const fieldId = useId()
  return (
    <Modal title="반복 종료" onDismiss={onDismiss}>
      <p className="modal-message">이날부터 새 반복을 중단하고 이후 예약한 규칙 변경도 취소해요. 이전 일정과 완료·수정·이동한 일정은 남아요.</p>
      <form className="routine-form" onSubmit={(event) => {
        event.preventDefault()
        if (!startDate || startDate < minDate) { setError('오늘과 최초 시작일 이후의 날짜를 선택해 주세요.'); return }
        onSave({ startDate })
      }}>
        <label htmlFor={fieldId}>종료 적용일 (이날부터 중단)</label>
        <input id={fieldId} type="date" name="startDate" min={minDate} max="9999-12-31" value={startDate} onChange={(event) => setStartDate(event.target.value)} required aria-describedby={error ? fieldId + '-error' : undefined} />
        {error && <p id={fieldId + '-error'} role="alert" className="form-error">{error}</p>}
        <button className="danger-button" type="submit">이날부터 반복 종료</button>
      </form>
    </Modal>
  )
}

function RoutineManager({ storageNotice, categories, routines, overrides, selectedDate, defaultWeekday, createId, onAdd, onRevise, onRestore, onDismiss }) {
  const [editingId, setEditingId] = useState(null)
  const [stoppingId, setStoppingId] = useState(null)
  const editing = routines.find((routine) => routine.id === editingId)
  const stopping = routines.find((routine) => routine.id === stoppingId)
  const listId = useId()
  const excluded = overrides.filter((override) => override.skipped)
  if (editing) return (
    <Modal title="반복 규칙 수정" onDismiss={() => setEditingId(null)}>
      <RoutineForm categories={categories} selectedDate={selectedDate} defaultWeekday={defaultWeekday} createId={createId} routine={editing} onSave={(values) => { onRevise(editing.id, values, false); setEditingId(null) }} />
    </Modal>
  )
  if (stopping) return <RoutineStop routine={stopping} onDismiss={() => setStoppingId(null)} onSave={(values) => { onRevise(stopping.id, values, true); setStoppingId(null) }} />
  return (
    <Modal title="반복 일정" onDismiss={onDismiss}>
      {storageNotice}
      {categories.length === 0 ? <p className="empty-state">반복 일정을 추가하려면 카테고리를 먼저 만들어 주세요.</p> : (
        <RoutineForm categories={categories} selectedDate={selectedDate} defaultWeekday={defaultWeekday} createId={createId} onSave={onAdd} />
      )}
      <section className="routine-list-section" aria-labelledby={listId}>
        <h3 id={listId}>등록한 반복 일정</h3>
        {routines.length === 0 ? <p className="form-feedback">아직 등록한 반복 일정이 없어요.</p> : (
          <ul className="routine-list">
            {routines.map((routine) => {
              const rule = getLatestRoutineRule(routine)
              const latest = routine.revisions.at(-1)
              return (
                <li key={routine.id}>
                  <strong>{rule.title}</strong>
                  <p>{categories.find((category) => category.id === rule.categoryId)?.name} · {rule.frequency === 'daily' ? '매일' : '매주 ' + rule.weekdays.map((day) => weekdayNames[day]).join('·')}</p>
                  <p><time dateTime={rule.startDate}>{rule.startDate}</time> ~ {rule.endDate ? <time dateTime={rule.endDate}>{rule.endDate}</time> : '종료일 없음'}</p>
                  {latest?.stopped && <p>{latest.startDate}부터 반복 중단</p>}
                  <div className="routine-actions">
                    <button type="button" className="secondary-button" onClick={() => setEditingId(routine.id)}>규칙 수정</button>
                    <button type="button" className="danger-button" onClick={() => setStoppingId(routine.id)}>반복 종료</button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      {excluded.length > 0 && <section className="routine-list-section" aria-labelledby={listId + '-excluded'}>
        <h3 id={listId + '-excluded'}>제외한 일정</h3>
        <ul className="routine-list">
          {excluded.map((item) => <li key={JSON.stringify([item.routineId, item.occurrenceDate])}>
            <strong>{item.title}</strong><p>{item.scheduledDate}</p>
            <button type="button" className="secondary-button" aria-label={item.title + ' ' + item.scheduledDate + ' 제외 취소'} onClick={() => onRestore(item)}>제외 취소</button>
          </li>)}
        </ul>
      </section>}
    </Modal>
  )
}

export default RoutineManager
