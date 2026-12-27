import { useRef, useState } from 'react'
import Calendar from './Calendar.jsx'
import CategoryManager from './CategoryManager.jsx'
import Modal from './Modal.jsx'
import PlannerHeader from './PlannerHeader.jsx'
import TodoForm from './TodoForm.jsx'
import StorageNotice from './StorageNotice.jsx'
import RoutineManager from './RoutineManager.jsx'
import { getTodosForDate, getRoutineOccurrence, hasRoutineConflict } from './routines.js'
import RoutineOccurrenceEditor from './RoutineOccurrenceEditor.jsx'
import TodoEditor from './TodoEditor.jsx'
import TodoList from './TodoList.jsx'
import { getDayProgress } from './dayProgress.js'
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
  const [weekly, setWeekly] = useState(() => window.matchMedia('(max-width: 56rem)').matches)
  const [cards, setCards] = useState(false)
  const addTitle = useRef(null)
  const [addingCategory, setAddingCategory] = useState(null)
  const [editor, setEditor] = useState(null)
  const [managingCategories, setManagingCategories] = useState(false)
  const [managingRoutines, setManagingRoutines] = useState(false)
  const { todos = [], categories = [], routines = [], overrides = [] } = planner ?? {}
  const editingTodo = editor && todos.find((todo) => todo.id === editor.id)
  const editingOccurrence = editor?.routineId && planner && getRoutineOccurrence(planner, editor.routineId, editor.occurrenceDate)
  const dateKey = getDateKey(selectedDate)
  const getDayTodos = (key) => getTodosForDate(planner, key)
  const progress = planner && getDayProgress(getDayTodos(dateKey), categories)

  function addTodo(values) {
    dispatch({ type: 'save-todo', newId: createId(), values, now: new Date() })
    setAddingCategory(null)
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
    setAddingCategory(null)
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
      {planner ? (
        <PlannerHeader
          todayKey={todayKey}
          progress={progress}
          weekly={weekly}
          cards={cards}
          onToday={() => setSelectedDate(new Date())}
          onAdd={() => {
            if (categories.length) setAddingCategory(categories[0].id)
            else setManagingCategories(true)
          }}
          onTogglePeriod={() => setWeekly(!weekly)}
          onToggleCards={() => setCards(!cards)}
          onCategories={() => setManagingCategories(true)}
          onRoutines={() => setManagingRoutines(true)}
        />
      ) : <h1>오늘두</h1>}

      {!managingCategories && !managingRoutines && storageNotice}

      {planner && (
        <div className="planner-layout">
          <Calendar
            selectedDate={selectedDate}
            todayKey={todayKey}
            onSelectDate={setSelectedDate}
            getDayTodos={getDayTodos}
            weekly={weekly}
            onTogglePeriod={() => setWeekly(!weekly)}
            categories={categories}
          />
          <TodoList
            selectedDate={selectedDate}
            progress={progress}
            categories={categories}
            onAddTodo={setAddingCategory}
            cards={cards}
            onToggleCards={() => setCards(!cards)}
            onManage={() => setManagingCategories(true)}
            onSetCompleted={(todo, completed) => dispatch(todo.routineId
              ? { type: 'set-routine-completed', routineId: todo.routineId, occurrenceDate: todo.occurrenceDate, completed, now: new Date() }
              : { type: 'set-completed', id: todo.id, completed, now: new Date() })}
            onEditTodo={(todo) => setEditor({ id: todo.id, routineId: todo.routineId, occurrenceDate: todo.occurrenceDate, copyId: createId() })}
          />
        </div>
      )}

      {addingCategory && (
        <Modal initialFocus={addTitle} title={`${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일 할 일 추가`} onDismiss={() => setAddingCategory(null)}>
          <TodoForm titleRef={addTitle} categories={categories} defaultCategoryId={addingCategory} selectedDate={dateKey} onSave={addTodo} />
        </Modal>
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
