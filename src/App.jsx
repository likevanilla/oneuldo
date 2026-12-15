import { useState } from 'react'
import Calendar from './Calendar.jsx'
import CategoryManager from './CategoryManager.jsx'
import { BrandMark, CategoryIcon, DeviceIcon, RepeatIcon } from './PlannerIcons.jsx'
import StorageNotice from './StorageNotice.jsx'
import RoutineManager from './RoutineManager.jsx'
import { getTodosForDate, getRoutineOccurrence, hasRoutineConflict } from './routines.js'
import RoutineOccurrenceEditor from './RoutineOccurrenceEditor.jsx'
import TodoEditor from './TodoEditor.jsx'
import TodoList from './TodoList.jsx'
import { getDateKey } from './dates.js'
import { useStoredPlanner } from './useStoredPlanner.js'
import { useToday } from './useToday.js'
import './App.css'

function createId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}

function App() {
  const todayKey = useToday()
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const { planner, error, hasPendingChanges, dispatch, retrySave, reloadSaved } = useStoredPlanner()
  const [editor, setEditor] = useState(null)
  const [managingCategories, setManagingCategories] = useState(false)
  const [managingRoutines, setManagingRoutines] = useState(false)
  const { todos = [], categories = [], routines = [], overrides = [] } = planner ?? {}
  const editingTodo = editor && todos.find((todo) => todo.id === editor.id)
  const editingOccurrence = editor?.routineId && planner && getRoutineOccurrence(planner, editor.routineId, editor.occurrenceDate)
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

  function changeOccurrence(action) {
    dispatch({ routineId: editor.routineId, occurrenceDate: editor.occurrenceDate, now: new Date(), ...action })
    setEditor(null)
  }

  function reloadPlanner() {
    if (hasPendingChanges && !window.confirm('현재 탭의 변경 내용을 지우고 저장본을 다시 불러올까요?')) return

    setEditor(null)
    setManagingCategories(false)
    setManagingRoutines(false)
    reloadSaved()
  }

  const storageNotice = error && (
    <StorageNotice
      error={error}
      hasPendingChanges={hasPendingChanges}
      onRetrySave={retrySave}
      onReload={reloadPlanner}
    />
  )

  return (
    <main className="planner">
      <header className="app-header">
        <div className="app-brand">
          <BrandMark />
          <h1>오늘두</h1>
          <p className="tagline">오늘도, 하나씩.</p>
        </div>
        {planner && (
          <div className="app-header-actions">
            <button type="button" aria-label="카테고리 관리" aria-haspopup="dialog" onClick={() => setManagingCategories(true)}>
              <CategoryIcon />
              <span>카테고리<span className="manage-label"> 관리</span></span>
            </button>
            <button type="button" aria-haspopup="dialog" onClick={() => setManagingRoutines(true)}>
              <RepeatIcon />
              반복 일정
            </button>
          </div>
        )}
      </header>

      {!managingCategories && !managingRoutines && storageNotice}

      {planner && (
        <div className="planner-layout">
          <Calendar
            selectedDate={selectedDate}
            todayKey={todayKey}
            onSelectDate={setSelectedDate}
            getDayTodos={getDayTodos}
            categories={categories}
          />
          <TodoList
            selectedDate={selectedDate}
            isToday={dateKey === todayKey}
            todos={getDayTodos(dateKey)}
            categories={categories}
            onAddTodo={addTodo}
            onSetCompleted={(todo, completed) => dispatch(todo.routineId
              ? { type: 'set-routine-completed', routineId: todo.routineId, occurrenceDate: todo.occurrenceDate, completed, now: new Date() }
              : { type: 'set-completed', id: todo.id, completed, now: new Date() })}
            onEditTodo={(todo) => setEditor({ id: todo.id, routineId: todo.routineId, occurrenceDate: todo.occurrenceDate, copyId: createId() })}
          />
        </div>
      )}

      {planner && !error && (
        <p className="storage-note">
          <DeviceIcon />
          이 브라우저에 자동 저장돼요
        </p>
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

      {editingOccurrence && (
        <RoutineOccurrenceEditor
          todo={editingOccurrence}
          categories={categories}
          hasConflict={(date, copying) => hasRoutineConflict(planner, editor.routineId, date, copying ? undefined : editingOccurrence.id)}
          onSave={(values, allowCollision) => changeOccurrence({ type: 'edit-routine-occurrence', values, allowCollision })}
          onTomorrow={(allowCollision, now) => changeOccurrence({ type: 'schedule-routine-tomorrow', copyId: editingOccurrence.completedAt ? editor.copyId : undefined, allowCollision, now })}
          onExclude={() => changeOccurrence({ type: 'skip-routine-occurrence', skipped: true })}
          onDismiss={() => setEditor(null)}
        />
      )}

      {managingRoutines && (
        <RoutineManager
          storageNotice={storageNotice}
          categories={categories}
          routines={routines}
          overrides={overrides}
          selectedDate={dateKey}
          defaultWeekday={selectedDate.getDay()}
          createId={createId}
          onAdd={(values, newId) => dispatch({ type: 'add-routine', newId, values, now: new Date() })}
          onRevise={(id, values, stopped) => dispatch({ type: 'revise-routine', id, values, stopped, now: new Date() })}
          onRestore={(item) => dispatch({ type: 'skip-routine-occurrence', routineId: item.routineId, occurrenceDate: item.occurrenceDate, skipped: false, now: new Date() })}
          onDismiss={() => setManagingRoutines(false)}
        />
      )}

      {managingCategories && (
        <CategoryManager
          storageNotice={storageNotice}
          categories={categories}
          todos={todos}
          routines={routines}
          overrides={overrides}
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
