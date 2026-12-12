import { useRef, useState } from 'react'
import { getDateKey } from './dates.js'

const selectedDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

function TodoForm({ categories, onAddTodo }) {
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0].id)
  const [error, setError] = useState('')
  const titleInput = useRef(null)

  function handleSubmit(event) {
    event.preventDefault()
    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      setError('할 일 제목을 입력해 주세요.')
      titleInput.current.focus()
      return
    }

    onAddTodo(trimmedTitle, categoryId)
    setTitle('')
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <label htmlFor="todo-title" className="sr-only">할 일 제목</label>
      <input
        ref={titleInput}
        id="todo-title"
        type="text"
        placeholder="할 일 제목"
        value={title}
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'todo-title-error' : undefined}
        onChange={(event) => {
          setTitle(event.target.value)
          setError('')
        }}
      />
      <label htmlFor="todo-category" className="sr-only">카테고리</label>
      <select id="todo-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
        {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select>
      <button type="submit" className="add-button">추가</button>
      {error && <p id="todo-title-error" className="form-error" role="alert">{error}</p>}
    </form>
  )
}

function TodoList({ selectedDate, todos, categories, onAddTodo }) {
  const completedCount = todos.filter((todo) => todo.completedAt !== null).length

  return (
    <section className="panel todos-panel" aria-labelledby="todos-heading">
      <div className="panel-header todos-header">
        <h2 id="todos-heading">
          <time dateTime={getDateKey(selectedDate)}>{selectedDateFormatter.format(selectedDate)}</time>
        </h2>
        <p className="completion-count" aria-live="polite">{todos.length}개 중 {completedCount}개 완료</p>
      </div>

      <TodoForm categories={categories} onAddTodo={onAddTodo} />

      {todos.length === 0 && <p className="empty-state">선택한 날짜에 할 일이 없어요.</p>}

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
                <li key={todo.id} className="todo-item">
                  <span className="todo-title">{todo.title}</span>
                  <span className="todo-status" data-completed={todo.completedAt !== null}>
                    {todo.completedAt !== null ? '완료' : '미완료'}
                  </span>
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
