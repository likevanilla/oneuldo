import { isDateKey } from './dates.js'
import { isCategoryColor } from './plannerData.js'
import { getRoutineErrors, occursOnDate, getRoutineOccurrence } from './routines.js'

export const plannerStorageKey = 'oneuldo.planner'
const schemaVersion = 3

function getBrowserStorage() {
  return window.localStorage
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function isTimestamp(value) {
  if (typeof value !== 'string') return false

  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}

function isCategory(category) {
  return isRecord(category)
    && isNonEmptyString(category.id)
    && isNonEmptyString(category.name)
    && typeof category.color === 'string'
    && isCategoryColor(category.color)
    && isTimestamp(category.createdAt)
    && isTimestamp(category.updatedAt)
}

function isTodo(todo, categoryIds) {
  return isRecord(todo)
    && isNonEmptyString(todo.id)
    && todo.routineId === undefined
    && isNonEmptyString(todo.title)
    && categoryIds.has(todo.categoryId)
    && typeof todo.scheduledDate === 'string'
    && isDateKey(todo.scheduledDate)
    && (todo.completedAt === null || isTimestamp(todo.completedAt))
    && isTimestamp(todo.createdAt)
    && isTimestamp(todo.updatedAt)
}

function hasValidPlannerData({ categories, todos }) {
  if (!Array.isArray(categories) || !categories.every(isCategory) || !Array.isArray(todos)) return false

  const categoryIds = new Set(categories.map((category) => category.id))
  if (categoryIds.size !== categories.length || !todos.every((todo) => isTodo(todo, categoryIds))) return false

  const todoIds = new Set(todos.map((todo) => todo.id))
  return todoIds.size === todos.length
}

function hasValidLegacyRoutines({ categories, routines, overrides }) {
  if (!Array.isArray(routines) || !Array.isArray(overrides)) return false
  const routineMap = new Map()
  for (const routine of routines) {
    if (!isRecord(routine) || !isNonEmptyString(routine.id) || routineMap.has(routine.id)
      || Object.keys(getRoutineErrors(routine, categories)).length
      || !isTimestamp(routine.createdAt) || !isTimestamp(routine.updatedAt)) return false
    routineMap.set(routine.id, routine)
  }
  const occurrenceIds = new Set()
  for (const override of overrides) {
    if (!isRecord(override) || !isNonEmptyString(override.routineId) || !isDateKey(override.occurrenceDate)) return false
    const routine = routineMap.get(override.routineId)
    const key = JSON.stringify([override.routineId, override.occurrenceDate])
    if (!routine || !occursOnDate({ ...routine, revisions: [] }, override.occurrenceDate)
      || occurrenceIds.has(key) || !isTimestamp(override.completedAt) || !isTimestamp(override.updatedAt)) return false
    occurrenceIds.add(key)
  }
  return true
}

function hasValidRoutines({ categories, todos, routines, overrides }) {
  if (!Array.isArray(routines) || !Array.isArray(overrides)) return false
  const routineMap = new Map()
  for (const routine of routines) {
    if (!isRecord(routine) || !isNonEmptyString(routine.id) || routineMap.has(routine.id)
      || Object.keys(getRoutineErrors(routine, categories)).length || !Array.isArray(routine.revisions)
      || !isTimestamp(routine.createdAt) || !isTimestamp(routine.updatedAt)) return false
    let previousDate = null
    for (const revision of routine.revisions) {
      if (!isRecord(revision) || !isDateKey(revision.startDate) || revision.startDate < routine.startDate
        || (previousDate && revision.startDate <= previousDate) || !isTimestamp(revision.updatedAt)
        || (revision.stopped !== undefined && revision.stopped !== true)
        || (revision.stopped !== true && Object.keys(getRoutineErrors(revision, categories)).length)) return false
      previousDate = revision.startDate
    }
    routineMap.set(routine.id, routine)
  }
  if (todos.some((todo) => todo.sourceRoutineId !== undefined && !routineMap.has(todo.sourceRoutineId))) return false
  const categoryIds = new Set(categories.map((category) => category.id))
  const occurrenceIds = new Set()
  for (const override of overrides) {
    if (!isRecord(override) || !isNonEmptyString(override.routineId) || !isDateKey(override.occurrenceDate)) return false
    const routine = routineMap.get(override.routineId)
    const key = JSON.stringify([override.routineId, override.occurrenceDate])
    if (!routine || override.occurrenceDate < routine.startDate
      || !isDateKey(override.scheduledDate) || !isNonEmptyString(override.title)
      || !categoryIds.has(override.categoryId) || !['daily', 'weekly'].includes(override.frequency)
      || typeof override.skipped !== 'boolean' || occurrenceIds.has(key)
      || (override.completedAt !== null && !isTimestamp(override.completedAt)) || !isTimestamp(override.updatedAt)) return false
    occurrenceIds.add(key)
  }
  return true
}

function upgradePlanner(snapshot) {
  if (snapshot.schemaVersion === schemaVersion) {
    const { todos, categories, routines, overrides } = snapshot
    return { todos, categories, routines, overrides }
  }
  const planner = {
    todos: snapshot.todos, categories: snapshot.categories,
    routines: (snapshot.schemaVersion === 2 ? snapshot.routines : []).map((routine) => ({ ...routine, revisions: [] })),
    overrides: [],
  }
  const overrides = (snapshot.schemaVersion === 2 ? snapshot.overrides : []).map((override) => {
    const occurrence = getRoutineOccurrence(planner, override.routineId, override.occurrenceDate)
    delete occurrence.id
    return { ...occurrence, ...override }
  })
  return { ...planner, overrides }
}

export function loadPlannerStorage(getStorage = getBrowserStorage) {
  let raw

  try {
    raw = getStorage().getItem(plannerStorageKey)
  } catch {
    return { status: 'read-error' }
  }

  if (raw === null) return { status: 'missing', raw }

  let snapshot
  try {
    snapshot = JSON.parse(raw)
  } catch {
    return { status: 'invalid-data', raw }
  }

  if (!isRecord(snapshot) || !Number.isInteger(snapshot.schemaVersion) || snapshot.schemaVersion < 1) {
    return { status: 'invalid-data', raw }
  }

  if (![1, 2, schemaVersion].includes(snapshot.schemaVersion)) return { status: 'unsupported-version', raw }
  if (!hasValidPlannerData(snapshot)) return { status: 'invalid-data', raw }
  if (snapshot.schemaVersion === 2 && !hasValidLegacyRoutines(snapshot)) return { status: 'invalid-data', raw }

  // Migrated records must meet the same reference checks as a fresh save.
  const planner = upgradePlanner(snapshot)
  if (!hasValidRoutines(planner)) return { status: 'invalid-data', raw }
  return { status: 'loaded', raw, planner }
}

export function savePlannerStorage(planner, savedRaw, getStorage = getBrowserStorage) {
  let storage
  let currentRaw

  try {
    storage = getStorage()
    currentRaw = storage.getItem(plannerStorageKey)
  } catch {
    return { status: 'read-error' }
  }

  // Guard against a stale tab overwriting a newer or unreadable snapshot.
  if (currentRaw !== savedRaw) return { status: 'conflict' }
  if (!hasValidPlannerData(planner) || !hasValidRoutines(planner)) return { status: 'write-error' }

  try {
    const { todos, categories, routines, overrides } = planner
    const raw = JSON.stringify({ schemaVersion, todos, categories, routines, overrides })
    storage.setItem(plannerStorageKey, raw)
    return { status: 'saved', raw }
  } catch (error) {
    return { status: error?.name === 'QuotaExceededError' ? 'quota-error' : 'write-error' }
  }
}

export function watchPlannerStorage(onChange) {
  function handleStorage(event) {
    if (event.key === plannerStorageKey || event.key === null) onChange()
  }

  window.addEventListener('storage', handleStorage)
  return () => window.removeEventListener('storage', handleStorage)
}
