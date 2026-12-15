import { useEffect, useRef, useState } from 'react'
import Modal from './Modal.jsx'
import TodoForm from './TodoForm.jsx'
import { addDays, getDateKey } from './dates.js'

function RoutineOccurrenceEditor({ todo, categories, hasConflict, onSave, onTomorrow, onExclude, onDismiss }) {
  const [pending, setPending] = useState(null)
  const backButton = useRef(null)
  useEffect(() => { if (pending) backButton.current.focus() }, [pending])

  function requestSave(values) {
    if (values.scheduledDate !== todo.scheduledDate && hasConflict(values.scheduledDate, false)) {
      setPending({ type: 'save', values, date: values.scheduledDate })
    } else onSave(values, false)
  }

  function requestTomorrow(confirmedDate) {
    const now = new Date()
    const date = getDateKey(addDays(now, 1))
    const conflict = (todo.completedAt || date !== todo.scheduledDate) && hasConflict(date, Boolean(todo.completedAt))
    if (confirmedDate && confirmedDate !== date) {
      setPending({ type: 'tomorrow', date, dateChanged: true })
    } else if (conflict && confirmedDate !== date) {
      setPending({ type: 'tomorrow', date })
    } else onTomorrow(Boolean(conflict), now)
  }

  return (
    <Modal title={pending?.type === 'exclude' ? '이 일정만 제외' : pending?.dateChanged ? '내일 날짜 확인' : pending ? '같은 루틴 확인' : '이 날짜의 반복 일정'} onDismiss={onDismiss}>
      <div hidden={Boolean(pending)}>
        <p className="form-feedback">이 일정만 변경해요. 다른 날짜의 반복 규칙은 유지돼요.</p>
        {todo.occurrenceDate !== todo.scheduledDate && <p className="form-feedback">원래 날짜: {todo.occurrenceDate}</p>}
        <TodoForm categories={categories} todo={todo} onSave={requestSave} />
        <div className="modal-actions todo-actions">
          <button type="button" className="secondary-button" onClick={() => requestTomorrow()}>{todo.completedAt ? '내일 또 하기' : '내일 하기'}</button>
          <button type="button" className="danger-button" onClick={() => setPending({ type: 'exclude' })}>이 일정만 제외</button>
        </div>
      </div>
      {pending && <>
        <p className="modal-message">{pending.type === 'exclude'
          ? '이 일정만 목록에서 제외할까요? 다른 날짜는 바뀌지 않으며 반복 일정 관리에서 제외를 취소할 수 있어요.'
          : pending.dateChanged ? '날짜가 바뀌어 내일은 ' + pending.date + '이에요. 이 날짜로 진행할까요?'
          : pending.date + '에 같은 루틴이 있어요. 기존 일정은 그대로 두고 별도 항목으로 옮기거나 추가할까요?'}</p>
        <div className="modal-actions">
          <button ref={backButton} type="button" className="secondary-button" onClick={() => setPending(null)}>돌아가기</button>
          <button type="button" className={pending.type === 'exclude' ? 'danger-button' : 'add-button'} onClick={() => {
            if (pending.type === 'save') onSave(pending.values, true)
            else if (pending.type === 'tomorrow') requestTomorrow(pending.date)
            else onExclude()
          }}>{pending.type === 'exclude' ? '제외 확인' : pending.dateChanged ? '이 날짜로 진행' : '별도 항목으로 진행'}</button>
        </div>
      </>}
    </Modal>
  )
}

export default RoutineOccurrenceEditor
