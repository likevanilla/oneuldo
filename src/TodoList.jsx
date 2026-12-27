import { Clover, LayoutIcon, LockIcon, PlusIcon, RepeatIcon } from './PlannerIcons.jsx'
import { getDateKey } from './dates.js'
import { getIndicatorColor } from './dayProgress.js'

const dateFormatter = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })

function TodoItem({ todo, onSetCompleted, onEditTodo }) {
  return (
    <li className="todo-item">
      <label className="todo-toggle">
        <input
          type="checkbox"
          checked={todo.completedAt !== null}
          onChange={(event) => onSetCompleted(todo, event.target.checked)}
        />
        <Clover checked={Boolean(todo.completedAt)} />
        <span className="todo-title">{todo.title}</span>
        {todo.routineId && (
          <span className="routine-label" title={todo.frequency === 'daily' ? '매일 반복' : '매주 반복'}>
            <RepeatIcon />
            <span className="sr-only">{todo.frequency === 'daily' ? '매일' : '매주'} 반복</span>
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
        <span aria-hidden="true">•••</span>
      </button>
    </li>
  )
}

function TodoList({ selectedDate, progress, categories, onAddTodo, onSetCompleted, onEditTodo, cards, onToggleCards, onManage }) {
  const { completed, total, groups } = progress
  const byCategory = new Map(groups.map((group) => [group.category.id, group]))

  return (
    <section className={cards ? 'todos-panel cards' : 'todos-panel'} aria-labelledby="todos-heading">
      <div className="panel-header todos-header">
        <button type="button" className="view-picker" onClick={onToggleCards} aria-label={cards ? '목록으로 보기' : '카드로 보기'}>
          <LayoutIcon cards={cards} />
        </button>
        <h2 id="todos-heading" tabIndex={-1}>
          <time dateTime={getDateKey(selectedDate)}>{dateFormatter.format(selectedDate)}</time>
        </h2>
        <p className="completion-count" aria-live="polite" aria-atomic="true">
          <span className="sr-only">{total}개 중 {completed}개 완료</span>
          <span aria-hidden="true"><b>{completed}</b> / {total} 완료</span>
        </p>
      </div>

      {!categories.length && (
        <button type="button" className="secondary-button" onClick={onManage}>첫 카테고리 만들기</button>
      )}

      <div className="todo-groups">
        {categories.map((category) => {
          const { items = [], completed: groupCompleted = 0 } = byCategory.get(category.id) ?? {}
          return (
            <section
              key={category.id}
              className="todo-group"
              aria-labelledby={`category-${category.id}`}
              style={{
                '--category-label': getIndicatorColor(category.color, 0.15),
                '--category-indicator': getIndicatorColor(category.color),
              }}
            >
              <h3 id={`category-${category.id}`}>
                <button
                  className="category-add"
                  type="button"
                  aria-label={`${category.name} 할 일 추가`}
                  aria-haspopup="dialog"
                  onClick={() => onAddTodo(category.id)}
                >
                  <LockIcon />
                  <span>{category.name}</span>
                  <span className="group-plus"><PlusIcon /></span>
                </button>
                <span className="sr-only">{items.length}개 중 {groupCompleted}개 완료</span>
              </h3>
              <ul>
                {items.map((todo) => (
                  <TodoItem
                    key={JSON.stringify([Boolean(todo.routineId), todo.id])}
                    todo={todo}
                    onSetCompleted={onSetCompleted}
                    onEditTodo={onEditTodo}
                  />
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </section>
  )
}

export default TodoList
