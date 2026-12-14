import { useState } from 'react'
import Calendar from './Calendar.jsx'
import CategoryManager from './CategoryManager.jsx'
import StorageNotice from './StorageNotice.jsx'
import RoutineManager from './RoutineManager.jsx'
import { getTodosForDate } from './routines.js'
import TodoEditor from './TodoEditor.jsx'
import TodoList from './TodoList.jsx'
import { getDateKey } from './dates.js'
import { useStoredPlanner } from './useStoredPlanner.js'
import './App.css'

function createId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}

function App() {
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const { planner, error, hasPendingChanges, dispatch, retrySave, reloadSaved } = useStoredPlanner()
  const [editor, setEditor] = useState(null)
  const [managingCategories, setManagingCategories] = useState(false)
  const [managingRoutines, setManagingRoutines] = useState(false)
  const { todos = [], categories = [], routines = [] } = planner ?? {}
  const editingTodo = editor && todos.find((todo) => todo.id === editor.id)
  const dateKey = getDateKey(selectedDate)
  const getDayTodos = (key) => getTodosForDate(planner, key)

  function addTodo(values) {
    dispatch({ type: 'save-todo', newId: createId(), values, now: new Date() })
  }

  function editTodo(values) {
    dispatch({ type: 'save-todo', id: editor.id, values, now: new Date() })
    setEditor(null)
  }

  function scheduleTomorrow() {
    dispatch({
      type: 'schedule-tomorrow',
      id: editor.id,
      copyId: editingTodo.completedAt ? editor.copyId : undefined,
      now: new Date(),
    })
    setEditor(null)
  }

  function reloadPlanner() {
    if (hasPendingChanges && !window.confirm('현재 탭의 변경 내용을 지우고 저장본을 다시 불러올까요?')) return

    setEditor(null)
    setManagingCategories(false)
    setManagingRoutines(false)
    reloadSaved()
  }

  return (
    <main className="planner">
      <header className="app-header">
        <div>
          <h1>오늘두</h1>
          <p className="tagline">오늘도, 하나씩.</p>
        </div>
        {planner && (
          <div className="app-header-actions">
            {!error && <p className="storage-note">이 브라우저에 자동 저장돼요</p>}
            <button type="button" className="secondary-button" onClick={() => setManagingCategories(true)}>
              카테고리 관리
            </button>
            <button type="button" className="secondary-button" onClick={() => setManagingRoutines(true)}>
              반복 일정
            </button>
          </div>
        )}
      </header>

      {error && (
        <StorageNotice
          error={error}
          hasPendingChanges={hasPendingChanges}
          onRetrySave={retrySave}
          onReload={reloadPlanner}
        />
      )}

      {planner && (
        <div className="planner-layout">
          <Calendar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            getDayTodos={getDayTodos}
            categories={categories}
          />
          <TodoList
            selectedDate={selectedDate}
            todos={getDayTodos(dateKey)}
            categories={categories}
            onAddTodo={addTodo}
            onSetCompleted={(todo, completed) => dispatch(todo.routineId
              ? { type: 'set-routine-completed', routineId: todo.routineId, occurrenceDate: todo.occurrenceDate, completed, now: new Date() }
              : { type: 'set-completed', id: todo.id, completed, now: new Date() })}
            onEditTodo={(id) => setEditor({ id, copyId: createId() })}
          />
        </div>
      )}

      {editingTodo && (
        <TodoEditor
          todo={editingTodo}
          categories={categories}
          onSave={editTodo}
          onTomorrow={scheduleTomorrow}
          onDelete={() => {
            dispatch({ type: 'delete-todo', id: editor.id })
            setEditor(null)
          }}
          onDismiss={() => setEditor(null)}
        />
      )}

      {managingRoutines && (
        <RoutineManager
          categories={categories}
          routines={routines}
          selectedDate={dateKey}
          defaultWeekday={selectedDate.getDay()}
          createId={createId}
          onAdd={(values, newId) => dispatch({ type: 'add-routine', newId, values, now: new Date() })}
          onDismiss={() => setManagingRoutines(false)}
        />
      )}

      {managingCategories && (
        <CategoryManager
          categories={categories}
          todos={todos}
          routines={routines}
          onSave={(id, name, color) =>
            dispatch({
              type: 'save-category',
              id,
              newId: id ? undefined : createId(),
              name,
              color,
              now: new Date(),
            })
          }
          onDelete={(id, destinationId) =>
            dispatch({ type: 'delete-category', id, destinationId, now: new Date() })
          }
          onDismiss={() => setManagingCategories(false)}
        />
      )}
    </main>
  )
}

export default App
