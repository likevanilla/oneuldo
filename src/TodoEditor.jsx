import { useEffect, useRef, useState } from 'react'
import Modal from './Modal.jsx'
import TodoForm from './TodoForm.jsx'

function TodoEditor({ todo, categories, onSave, onTomorrow, onDelete, onDismiss }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const backButton = useRef(null)

  useEffect(() => {
    if (confirmingDelete) backButton.current.focus()
  }, [confirmingDelete])

  return (
    <Modal title={confirmingDelete ? '할 일 삭제' : '할 일 수정'} onDismiss={onDismiss}>
      <div hidden={confirmingDelete}>
        <TodoForm categories={categories} todo={todo} onSave={onSave} />
        <div className="modal-actions todo-actions">
          <button type="button" className="secondary-button" onClick={onTomorrow}>
            {todo.completedAt ? '내일 또 하기' : '내일 하기'}
          </button>
          <button type="button" className="danger-button" onClick={() => setConfirmingDelete(true)}>삭제</button>
        </div>
      </div>
      {confirmingDelete && (
        <>
          <p className="modal-message">{`‘${todo.title}’ 할 일을 삭제할까요?`}</p>
          <div className="modal-actions">
            <button type="button" ref={backButton} className="secondary-button" onClick={() => setConfirmingDelete(false)}>돌아가기</button>
            <button type="button" className="danger-button" onClick={onDelete}>삭제 확인</button>
          </div>
        </>
      )}
    </Modal>
  )
}

export default TodoEditor
