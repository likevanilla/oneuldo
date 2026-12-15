import { RepeatIcon } from './PlannerIcons.jsx'
import TodoForm from './TodoForm.jsx'
import { getDateKey } from './dates.js'
import { getDayProgress, getIndicatorColor } from './dayProgress.js'

const selectedDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
})
const weekdayFormatter = new Intl.DateTimeFormat('ko-KR', { weekday: 'long' })

function TodoList({ selectedDate, isToday, todos, categories, onAddTodo, onSetCompleted, onEditTodo }) {
  const { completed: completedCount, groups } = getDayProgress(todos, categories)
  const dateKey = getDateKey(selectedDate)

  return (
    <section className="panel todos-panel" aria-labelledby="todos-heading">
      <div className="panel-header todos-header">
        <h2 id="todos-heading" tabIndex={-1}>
          <time dateTime={dateKey}>
            {selectedDateFormatter.format(selectedDate)} <span>{weekdayFormatter.format(selectedDate)}</span>
          </time>
          {isToday && <span className="today-label">오늘</span>}
        </h2>
        <p className="completion-count" aria-live="polite" aria-atomic="true">
          <span className="sr-only">{todos.length}개 중 {completedCount}개 완료</span>
          <span aria-hidden="true"><b>{completedCount}</b> / {todos.length} 완료</span>
        </p>
      </div>

      <TodoForm categories={categories} selectedDate={dateKey} onSave={onAddTodo} />

      {categories.length > 0 && todos.length === 0 && (
        <div className="empty-state empty-todos">
          <strong>아직 할 일이 없어요</strong>
          <p>작은 일부터 하나씩 적어보세요.</p>
        </div>
      )}

      {groups.map(({ category, items: categoryTodos, completed }) => (
        <section
          key={category.id}
          className="todo-group"
          aria-labelledby={`category-${category.id}`}
          style={{ '--category-color': category.color, '--category-indicator': getIndicatorColor(category.color) }}
        >
          <h3 id={`category-${category.id}`}>
            <span className="category-dot" aria-hidden="true" />
            <span>{category.name}</span>
            <span className="category-count">{completed} / {categoryTodos.length}<span className="sr-only"> 완료</span></span>
          </h3>
          <ul>
            {categoryTodos.map((todo) => (
              <li key={JSON.stringify([todo.routineId ? 'routine' : 'todo', todo.id])} className="todo-item">
                <label className="todo-toggle">
                  <input
                    type="checkbox"
                    checked={todo.completedAt !== null}
                    onChange={(event) => onSetCompleted(todo, event.target.checked)}
                  />
                  <span className="todo-title">{todo.title}</span>
                  {todo.routineId && (
                    <span className="routine-label">
                      <RepeatIcon />
                      {todo.frequency === 'daily' ? '매일' : '매주'}<span className="sr-only"> 반복</span>
                    </span>
                  )}
                </label>
                <button
                  type="button"
                  className="todo-menu-button"
                  aria-label={`${todo.title} 관리`}
                  aria-haspopup="dialog"
                  onClick={() => onEditTodo(todo)}
                >
                  <span aria-hidden="true">···</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  )
}

export default TodoList
