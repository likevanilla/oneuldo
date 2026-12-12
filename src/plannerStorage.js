import { isDateKey } from './dates.js'
import { isCategoryColor } from './plannerData.js'

export const plannerStorageKey = 'oneuldo.planner'
const schemaVersion = 1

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

  if (snapshot.schemaVersion !== schemaVersion) return { status: 'unsupported-version', raw }
  if (!hasValidPlannerData(snapshot)) return { status: 'invalid-data', raw }

  return {
    status: 'loaded',
    raw,
    planner: { todos: snapshot.todos, categories: snapshot.categories },
  }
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
  if (!hasValidPlannerData(planner)) return { status: 'write-error' }

  try {
    const { todos, categories } = planner
    const raw = JSON.stringify({ schemaVersion, todos, categories })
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
