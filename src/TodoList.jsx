import TodoForm from './TodoForm.jsx'
import { getDateKey } from './dates.js'

const selectedDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

function TodoList({ selectedDate, todos, categories, onAddTodo, onSetCompleted, onEditTodo }) {
  const completedCount = todos.filter((todo) => todo.completedAt !== null).length
  const dateKey = getDateKey(selectedDate)

  return (
    <section className="panel todos-panel" aria-labelledby="todos-heading">
      <div className="panel-header todos-header">
        <h2 id="todos-heading">
          <time dateTime={dateKey}>{selectedDateFormatter.format(selectedDate)}</time>
        </h2>
        <p className="completion-count" aria-live="polite">{todos.length}개 중 {completedCount}개 완료</p>
      </div>

      <TodoForm categories={categories} selectedDate={dateKey} onSave={onAddTodo} />

      {categories.length > 0 && todos.length === 0 && <p className="empty-state">선택한 날짜에 할 일이 없어요.</p>}

      {categories.map((category) => {
        const categoryTodos = todos.filter((todo) => todo.categoryId === category.id)
        if (categoryTodos.length === 0) return null

        return (
          <section key={category.id} className="todo-group" aria-labelledby={`category-${category.id}`}>
            <h3 id={`category-${category.id}`}>
              <span className="category-dot" style={{ backgroundColor: category.color }} aria-hidden="true" />
              {category.name}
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
                    {todo.routineId && <span className="routine-label">{todo.frequency === 'daily' ? '매일 반복' : '매주 반복'}</span>}
                  </label>
                  {!todo.routineId && <button
                    type="button"
                    className="todo-menu-button"
                    aria-label={`${todo.title} 관리`}
                    aria-haspopup="dialog"
                    onClick={() => onEditTodo(todo.id)}
                  >
                    <span aria-hidden="true">···</span>
                  </button>}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </section>
  )
}

export default TodoList
