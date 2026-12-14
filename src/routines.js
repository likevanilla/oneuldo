import { isDateKey } from './dates.js'

export const weekdayNames = ['일', '월', '화', '수', '목', '금', '토']

export function getRoutineErrors(values, categories) {
  const errors = {}
  if (typeof values.title !== 'string' || !values.title.trim()) errors.title = '반복 일정 제목을 입력해 주세요.'
  if (!categories.some((category) => category.id === values.categoryId)) errors.categoryId = '카테고리를 선택해 주세요.'
  if (!['daily', 'weekly'].includes(values.frequency)) errors.frequency = '반복 주기를 선택해 주세요.'
  if (!Array.isArray(values.weekdays) || values.weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
    || new Set(values.weekdays).size !== values.weekdays.length
    || (values.frequency === 'weekly' && values.weekdays.length === 0)
    || (values.frequency === 'daily' && values.weekdays.length !== 0)) {
    errors.weekdays = '매주 반복할 요일을 하나 이상 선택해 주세요.'
  }
  if (typeof values.startDate !== 'string' || !isDateKey(values.startDate)) errors.startDate = '올바른 시작일을 선택해 주세요.'
  if (values.endDate !== null && (typeof values.endDate !== 'string' || !isDateKey(values.endDate) || values.endDate < values.startDate)) {
    errors.endDate = '종료일은 시작일과 같거나 그 이후여야 해요.'
  }
  return errors
}

export function occursOnDate(routine, dateKey) {
  if (!isDateKey(dateKey) || dateKey < routine.startDate || (routine.endDate && dateKey > routine.endDate)) return false
  if (routine.frequency === 'daily') return true
  // Calculate the weekday from calendar fields, without converting a local date to another timezone.
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return routine.weekdays.includes(date.getUTCDay())
}

export function getTodosForDate(planner, dateKey) {
  const todos = planner.todos.filter((todo) => todo.scheduledDate === dateKey)
  const occurrences = (planner.routines ?? []).filter((routine) => occursOnDate(routine, dateKey)).map((routine) => {
    const override = (planner.overrides ?? []).find((item) => item.routineId === routine.id && item.occurrenceDate === dateKey)
    return {
      id: JSON.stringify([routine.id, dateKey]),
      routineId: routine.id,
      occurrenceDate: dateKey,
      title: routine.title,
      categoryId: routine.categoryId,
      scheduledDate: dateKey,
      completedAt: override?.completedAt ?? null,
      frequency: routine.frequency,
    }
  })
  return [...todos, ...occurrences]
}

export function addRoutine(state, { newId, values, now }) {
  if (!newId || (state.routines ?? []).some((routine) => routine.id === newId)
    || Object.keys(getRoutineErrors(values, state.categories)).length) return state
  const timestamp = now.toISOString()
  const routine = {
    id: newId, title: values.title.trim(), categoryId: values.categoryId,
    frequency: values.frequency, weekdays: [...values.weekdays].sort(),
    startDate: values.startDate, endDate: values.endDate,
    createdAt: timestamp, updatedAt: timestamp,
  }
  return { ...state, routines: [...(state.routines ?? []), routine] }
}

export function setRoutineCompleted(state, { routineId, occurrenceDate, completed, now }) {
  const routine = (state.routines ?? []).find((item) => item.id === routineId)
  if (!routine || !occursOnDate(routine, occurrenceDate) || typeof completed !== 'boolean') return state
  const overrides = state.overrides ?? []
  const existing = overrides.find((item) => item.routineId === routineId && item.occurrenceDate === occurrenceDate)
  if (Boolean(existing?.completedAt) === completed) return state
  const remaining = overrides.filter((item) => item !== existing)
  const timestamp = now.toISOString()
  return {
    ...state,
    overrides: completed ? [...remaining, { routineId, occurrenceDate, completedAt: timestamp, updatedAt: timestamp }] : remaining,
  }
}

