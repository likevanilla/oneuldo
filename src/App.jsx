import { useRef, useState } from 'react'
import Calendar from './Calendar.jsx'
import TodoList from './TodoList.jsx'
import { getDateKey } from './dates.js'
import { sampleCategories, createSampleTodos } from './sampleTodos.js'
import './App.css'

function App() {
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [todos, setTodos] = useState(() => createSampleTodos(selectedDate))
  const nextPreviewId = useRef(1)
  const dateKey = getDateKey(selectedDate)
  const todosByDate = new Map()

  for (const todo of todos) {
    const dateTodos = todosByDate.get(todo.scheduledDate) ?? []
    dateTodos.push(todo)
    todosByDate.set(todo.scheduledDate, dateTodos)
  }

  function addPreviewTodo(title, categoryId) {
    const todo = {
      id: `preview-${nextPreviewId.current}`,
      title,
      categoryId,
      scheduledDate: dateKey,
      completedAt: null,
    }

    nextPreviewId.current += 1
    setTodos((currentTodos) => [...currentTodos, todo])
  }

  return (
    <main className="planner">
      <header className="app-header">
        <div>
          <h1>오늘두</h1>
          <p className="tagline">오늘도, 하나씩.</p>
        </div>
        <p className="preview-note">샘플 화면 · 새로고침하면 초기화돼요</p>
      </header>

      <div className="planner-layout">
        <Calendar
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          todosByDate={todosByDate}
          categories={sampleCategories}
        />
        <TodoList
          selectedDate={selectedDate}
          todos={todosByDate.get(dateKey) ?? []}
          categories={sampleCategories}
          onAddTodo={addPreviewTodo}
        />
      </div>
    </main>
  )
}

export default App
