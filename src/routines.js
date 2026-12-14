import { addDays, getDateKey, isDateKey } from './dates.js'

export const weekdayNames = ['일', '월', '화', '수', '목', '금', '토']

export function getRoutineErrors(values, categories) {
  const errors = {}
  if (typeof values.title !== 'string' || !values.title.trim()) errors.title = '반복 일정 제목을 입력해 주세요.'
  if (!categories.some((category) => category.id === values.categoryId)) errors.categoryId = '카테고리를 선택해 주세요.'
  if (!['daily', 'weekly'].includes(values.frequency)) errors.frequency = '반복 주기를 선택해 주세요.'
  if (!Array.isArray(values.weekdays) || values.weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
    || new Set(values.weekdays).size !== values.weekdays.length
    || (values.frequency === 'weekly' && values.weekdays.length === 0)
    || (values.frequency === 'daily' && values.weekdays.length !== 0)) errors.weekdays = '매주 반복할 요일을 하나 이상 선택해 주세요.'
  if (typeof values.startDate !== 'string' || !isDateKey(values.startDate)) errors.startDate = '올바른 시작일을 선택해 주세요.'
  if (values.endDate !== null && (typeof values.endDate !== 'string' || !isDateKey(values.endDate) || values.endDate < values.startDate)) {
    errors.endDate = '종료일은 시작일과 같거나 그 이후여야 해요.'
  }
  return errors
}

export function getRoutineRule(routine, dateKey) {
  if (dateKey < routine.startDate) return null
  const revision = (routine.revisions ?? []).findLast((item) => item.startDate <= dateKey)
  return revision?.stopped === true ? null : revision ?? routine
}

export function getLatestRoutineRule(routine) {
  return (routine.revisions ?? []).findLast((item) => item.stopped !== true) ?? routine
}

export function occursOnDate(routine, dateKey) {
  if (!isDateKey(dateKey)) return false
  const rule = getRoutineRule(routine, dateKey)
  if (!rule || (rule.endDate && dateKey > rule.endDate)) return false
  if (rule.frequency === 'daily') return true
  // Calendar fields determine the weekday without converting a local date to another timezone.
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return rule.weekdays.includes(date.getUTCDay())
}

export function getRoutineOccurrence(planner, routineId, occurrenceDate, includeSkipped = false) {
  const routine = planner.routines.find((item) => item.id === routineId)
  if (!routine) return null
  const override = planner.overrides.find((item) => item.routineId === routineId && item.occurrenceDate === occurrenceDate)
  if (override) return override.skipped && !includeSkipped ? null : { ...override, id: JSON.stringify([routineId, occurrenceDate]) }
  if (!occursOnDate(routine, occurrenceDate)) return null
  const rule = getRoutineRule(routine, occurrenceDate)
  return {
    id: JSON.stringify([routineId, occurrenceDate]), routineId, occurrenceDate,
    title: rule.title, categoryId: rule.categoryId, frequency: rule.frequency,
    scheduledDate: occurrenceDate, completedAt: null, skipped: false,
  }
}

export function getTodosForDate(planner, dateKey) {
  const todos = planner.todos.filter((todo) => todo.scheduledDate === dateKey)
  const occurrences = planner.routines.flatMap((routine) => {
    const occurrence = getRoutineOccurrence(planner, routine.id, dateKey)
    return occurrence && occurrence.scheduledDate === dateKey ? [occurrence] : []
  })
  // Moved records must also be found when their original dates fall outside this view.
  for (const override of planner.overrides) {
    if (!override.skipped && override.scheduledDate === dateKey && override.occurrenceDate !== dateKey) {
      occurrences.push({ ...override, id: JSON.stringify([override.routineId, override.occurrenceDate]) })
    }
  }
  return [...todos, ...occurrences]
}

export function addRoutine(state, { newId, values, now }) {
  if (!newId || state.routines.some((routine) => routine.id === newId)
    || Object.keys(getRoutineErrors(values, state.categories)).length) return state
  const timestamp = now.toISOString()
  const routine = {
    id: newId, title: values.title.trim(), categoryId: values.categoryId,
    frequency: values.frequency, weekdays: [...values.weekdays].sort(),
    startDate: values.startDate, endDate: values.endDate, revisions: [],
    createdAt: timestamp, updatedAt: timestamp,
  }
  return { ...state, routines: [...state.routines, routine] }
}

function putOverride(state, occurrence, changes, now) {
  const record = { ...occurrence }
  delete record.id
  const override = { ...record, ...changes, updatedAt: now.toISOString() }
  return {
    ...state,
    overrides: [...state.overrides.filter((item) => item.routineId !== occurrence.routineId || item.occurrenceDate !== occurrence.occurrenceDate), override],
  }
}

export function setRoutineCompleted(state, { routineId, occurrenceDate, completed, now }) {
  const occurrence = getRoutineOccurrence(state, routineId, occurrenceDate)
  if (!occurrence || typeof completed !== 'boolean' || Boolean(occurrence.completedAt) === completed) return state
  return putOverride(state, occurrence, { completedAt: completed ? now.toISOString() : null }, now)
}

export function hasRoutineConflict(state, routineId, dateKey, excludedId) {
  return getTodosForDate(state, dateKey).some((item) =>
    (item.routineId ?? item.sourceRoutineId) === routineId && item.id !== excludedId,
  )
}

export function editRoutineOccurrence(state, { routineId, occurrenceDate, values, allowCollision = false, now }) {
  const occurrence = getRoutineOccurrence(state, routineId, occurrenceDate)
  if (!occurrence || typeof values.title !== 'string' || !values.title.trim() || !isDateKey(values.scheduledDate)
    || !state.categories.some((category) => category.id === values.categoryId)) return state
  const moving = values.scheduledDate !== occurrence.scheduledDate
  if (moving && !allowCollision && hasRoutineConflict(state, routineId, values.scheduledDate, occurrence.id)) return state
  if (!moving && values.title.trim() === occurrence.title && values.categoryId === occurrence.categoryId) return state
  return putOverride(state, occurrence, { title: values.title.trim(), categoryId: values.categoryId, scheduledDate: values.scheduledDate }, now)
}

export function skipRoutineOccurrence(state, { routineId, occurrenceDate, skipped, now }) {
  const occurrence = getRoutineOccurrence(state, routineId, occurrenceDate, true)
  if (!occurrence || typeof skipped !== 'boolean' || occurrence.skipped === skipped) return state
  return putOverride(state, occurrence, { skipped }, now)
}

export function scheduleRoutineTomorrow(state, { routineId, occurrenceDate, copyId, allowCollision = false, now }) {
  const occurrence = getRoutineOccurrence(state, routineId, occurrenceDate)
  if (!occurrence || Boolean(occurrence.completedAt) !== Boolean(copyId)) return state
  const scheduledDate = getDateKey(addDays(now, 1))
  if (!copyId) return editRoutineOccurrence(state, { routineId, occurrenceDate, values: { ...occurrence, scheduledDate }, allowCollision, now })
  if (state.todos.some((todo) => todo.id === copyId) || (!allowCollision && hasRoutineConflict(state, routineId, scheduledDate))) return state
  const timestamp = now.toISOString()
  const copy = {
    id: copyId, sourceRoutineId: routineId, title: occurrence.title, categoryId: occurrence.categoryId,
    scheduledDate, completedAt: null, createdAt: timestamp, updatedAt: timestamp,
  }
  return { ...state, todos: [...state.todos, copy] }
}

export function reviseRoutine(state, { id, values, stopped = false, now }) {
  const routine = state.routines.find((item) => item.id === id)
  if (!routine || !isDateKey(values.startDate) || values.startDate < getDateKey(now) || values.startDate < routine.startDate) return state
  if (!stopped && Object.keys(getRoutineErrors(values, state.categories)).length) return state
  const timestamp = now.toISOString()
  const revision = stopped ? { startDate: values.startDate, stopped: true, updatedAt: timestamp } : {
    title: values.title.trim(), categoryId: values.categoryId, frequency: values.frequency,
    weekdays: [...values.weekdays].sort(), startDate: values.startDate, endDate: values.endDate, updatedAt: timestamp,
  }
  // Earlier rules remain available; explicit occurrence snapshots survive even future rule changes.
  const revisions = [...routine.revisions.filter((item) => item.startDate < revision.startDate), revision]
  return { ...state, routines: state.routines.map((item) => item.id === id ? { ...item, revisions, updatedAt: timestamp } : item) }
}

export function routineUsesCategory(routine, categoryId) {
  return routine.categoryId === categoryId || routine.revisions.some((revision) => revision.categoryId === categoryId)
}
