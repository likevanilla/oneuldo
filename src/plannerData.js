import { addDays, getDateKey, isDateKey } from './dates.js'
import { addRoutine, setRoutineCompleted, editRoutineOccurrence, skipRoutineOccurrence, scheduleRoutineTomorrow, reviseRoutine, routineUsesCategory } from './routines.js'

export function getTodoErrors(values, categories) {
  const errors = {}

  if (typeof values.title !== 'string' || !values.title.trim()) errors.title = '할 일 제목을 입력해 주세요.'
  if (!isDateKey(values.scheduledDate)) errors.scheduledDate = '올바른 날짜를 선택해 주세요.'
  if (!categories.some((category) => category.id === values.categoryId)) {
    errors.categoryId = '카테고리를 선택해 주세요.'
  }

  return errors
}

export function isCategoryColor(color) {
  return /^#[0-9a-f]{6}$/i.test(color)
}

function saveTodo(state, { id, newId, values, now }) {
  if (Object.keys(getTodoErrors(values, state.categories)).length) return state

  const existingTodo = state.todos.find((todo) => todo.id === id)
  if (id && !existingTodo) return state
  if (!id && (typeof newId !== 'string' || !newId.trim() || state.todos.some((todo) => todo.id === newId))) return state

  const timestamp = now.toISOString()
  const todo = {
    ...(existingTodo ?? { id: newId, completedAt: null, createdAt: timestamp }),
    title: values.title.trim(),
    categoryId: values.categoryId,
    scheduledDate: values.scheduledDate,
    updatedAt: timestamp,
  }

  const todos = existingTodo
    ? state.todos.map((item) => item.id === id ? todo : item)
    : [...state.todos, todo]

  return { ...state, todos }
}

function scheduleTomorrow(state, { id, copyId, now }) {
  const todo = state.todos.find((item) => item.id === id)
  if (!todo || Boolean(todo.completedAt) !== Boolean(copyId)) return state

  const scheduledDate = getDateKey(addDays(now, 1))
  const timestamp = now.toISOString()

  if (copyId) {
    // Repeated events from one open editor share the same copy ID.
    if (state.todos.some((item) => item.id === copyId)) return state

    const copy = {
      id: copyId,
      title: todo.title,
      categoryId: todo.categoryId,
      scheduledDate,
      completedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    return { ...state, todos: [...state.todos, copy] }
  }

  if (todo.scheduledDate === scheduledDate) return state

  return {
    ...state,
    todos: state.todos.map((item) =>
      item.id === id ? { ...item, scheduledDate, updatedAt: timestamp } : item,
    ),
  }
}

function saveCategory(state, { id, newId, name, color, now }) {
  const trimmedName = name.trim()
  if (!trimmedName || !isCategoryColor(color)) return state

  const timestamp = now.toISOString()
  const categories = id
    ? state.categories.map((category) =>
      category.id === id ? { ...category, name: trimmedName, color, updatedAt: timestamp } : category,
    )
    : [...state.categories, { id: newId, name: trimmedName, color, createdAt: timestamp, updatedAt: timestamp }]

  return { ...state, categories }
}

function deleteCategory(state, { id, destinationId, now }) {
  const hasLinkedTodos = state.todos.some((todo) => todo.categoryId === id)
  const validDestination = state.categories.some((category) => category.id === destinationId && category.id !== id)
  const hasLinkedRoutines = state.routines.some((routine) => routineUsesCategory(routine, id))
    || state.overrides.some((override) => override.categoryId === id)
  if ((hasLinkedTodos || hasLinkedRoutines) && !validDestination) return state

  const timestamp = now.toISOString()
  return {
    ...state,
    categories: state.categories.filter((category) => category.id !== id),
    routines: state.routines.map((routine) => ({
      ...routine,
      ...(routine.categoryId === id ? { categoryId: destinationId, updatedAt: timestamp } : {}),
      revisions: routine.revisions.map((revision) => revision.categoryId === id
        ? { ...revision, categoryId: destinationId, updatedAt: timestamp } : revision),
    })),
    overrides: state.overrides.map((override) => override.categoryId === id
      ? { ...override, categoryId: destinationId, updatedAt: timestamp } : override),
    todos: hasLinkedTodos
      ? state.todos.map((todo) => todo.categoryId === id
        ? { ...todo, categoryId: destinationId, updatedAt: timestamp }
        : todo)
      : state.todos,
  }
}

export function plannerReducer(state, action) {
  switch (action.type) {
    case 'edit-routine-occurrence':
      return editRoutineOccurrence(state, action)
    case 'skip-routine-occurrence':
      return skipRoutineOccurrence(state, action)
    case 'schedule-routine-tomorrow':
      return scheduleRoutineTomorrow(state, action)
    case 'revise-routine':
      return reviseRoutine(state, action)
    case 'add-routine':
      return addRoutine(state, action)
    case 'set-routine-completed':
      return setRoutineCompleted(state, action)
    case 'save-todo':
      return saveTodo(state, action)
    case 'delete-todo':
      return { ...state, todos: state.todos.filter((todo) => todo.id !== action.id) }
    case 'set-completed': {
      const timestamp = action.now.toISOString()
      return {
        ...state,
        todos: state.todos.map((todo) => {
          if (todo.id !== action.id || Boolean(todo.completedAt) === action.completed) return todo
          return { ...todo, completedAt: action.completed ? timestamp : null, updatedAt: timestamp }
        }),
      }
    }
    case 'schedule-tomorrow':
      return scheduleTomorrow(state, action)
    case 'save-category':
      return saveCategory(state, action)
    case 'delete-category':
      return deleteCategory(state, action)
    default:
      return state
  }
}
