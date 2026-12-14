import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addRoutine, setRoutineCompleted } from '../src/routines.js'
import { createInitialPlanner } from '../src/initialPlanner.js'
import { plannerStorageKey, loadPlannerStorage, savePlannerStorage } from '../src/plannerStorage.js'

const timestamp = '2026-12-12T08:00:00.000Z'
const planner = createInitialPlanner(new Date(timestamp))
const todo = {
  id: 'saved-todo',
  categoryId: 'study',
  title: 'React 정리하기',
  scheduledDate: '2026-12-12',
  completedAt: timestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
}
const data = { ...planner, todos: [todo] }
const snapshot = { schemaVersion: 2, ...data }

function createStorage(raw = null) {
  return {
    raw,
    writeError: null,
    getItem(key) {
      assert.equal(key, plannerStorageKey)
      return this.raw
    },
    setItem(key, value) {
      assert.equal(key, plannerStorageKey)
      if (this.writeError) throw this.writeError
      this.raw = value
    },
  }
}

test('restores the full planner and its schema version', () => {
  const storage = createStorage()
  const getStorage = () => storage

  assert.deepEqual(loadPlannerStorage(getStorage), { status: 'missing', raw: null })
  const saved = savePlannerStorage(data, null, getStorage)
  assert.equal(saved.status, 'saved')
  assert.deepEqual(JSON.parse(saved.raw), snapshot)
  assert.deepEqual(loadPlannerStorage(getStorage), { status: 'loaded', raw: saved.raw, planner: data })
})

test('rejects malformed records and broken references without replacing them', () => {
  const invalidSnapshots = [
    '{malformed json',
    JSON.stringify({ categories: [], todos: [] }),
    JSON.stringify({ ...snapshot, categories: null }),
    JSON.stringify({ ...snapshot, categories: [...planner.categories, planner.categories[0]] }),
    JSON.stringify({ ...snapshot, todos: [todo, todo] }),
    JSON.stringify({ ...snapshot, todos: [{ ...todo, categoryId: 'missing' }] }),
    JSON.stringify({ ...snapshot, todos: [{ ...todo, scheduledDate: '2026-02-29' }] }),
    JSON.stringify({ ...snapshot, todos: [{ ...todo, completedAt: 'invalid timestamp' }] }),
  ]

  for (const raw of invalidSnapshots) {
    const storage = createStorage(raw)
    assert.deepEqual(loadPlannerStorage(() => storage), { status: 'invalid-data', raw })
    assert.equal(storage.raw, raw)
  }
})

test('preserves the saved value when its schema version is newer', () => {
  const raw = JSON.stringify({ ...snapshot, schemaVersion: 3 })
  const storage = createStorage(raw)

  assert.deepEqual(loadPlannerStorage(() => storage), { status: 'unsupported-version', raw })
  assert.equal(storage.raw, raw)
})

test('reports denied storage access before loading or writing', () => {
  function denied() {
    throw new Error('storage unavailable')
  }

  assert.deepEqual(loadPlannerStorage(denied), { status: 'read-error' })
  assert.deepEqual(savePlannerStorage(data, null, denied), { status: 'read-error' })
})

test('prevents an invalid planner from replacing a valid snapshot', () => {
  const raw = JSON.stringify(snapshot)
  const storage = createStorage(raw)
  const broken = { ...data, categories: [] }

  assert.deepEqual(savePlannerStorage(broken, raw, () => storage), { status: 'write-error' })
  assert.equal(storage.raw, raw)
})

test('keeps the old snapshot after a failed write and accepts a retry', () => {
  const raw = JSON.stringify(snapshot)
  const storage = createStorage(raw)
  const getStorage = () => storage
  const changed = { ...data, todos: [{ ...todo, completedAt: null }] }

  storage.writeError = Object.assign(new Error('no space'), { name: 'QuotaExceededError' })
  assert.deepEqual(savePlannerStorage(changed, raw, getStorage), { status: 'quota-error' })
  assert.equal(storage.raw, raw)

  storage.writeError = new Error('blocked write')
  assert.deepEqual(savePlannerStorage(changed, raw, getStorage), { status: 'write-error' })
  assert.equal(storage.raw, raw)

  storage.writeError = null
  assert.equal(savePlannerStorage(changed, raw, getStorage).status, 'saved')
  assert.deepEqual(loadPlannerStorage(getStorage).planner, changed)
})

test('does not write when the stored value changed since it was read', () => {
  const raw = JSON.stringify(snapshot)
  const storage = createStorage(raw)
  const getStorage = () => storage
  const loaded = loadPlannerStorage(getStorage)

  storage.raw = JSON.stringify({ ...snapshot, todos: [] })
  const newer = storage.raw
  assert.deepEqual(savePlannerStorage(data, loaded.raw, getStorage), { status: 'conflict' })
  assert.equal(storage.raw, newer)

  storage.raw = '{malformed json'
  assert.deepEqual(savePlannerStorage(data, loaded.raw, getStorage), { status: 'conflict' })
  assert.equal(storage.raw, '{malformed json')
})


test('loads legacy version 1 without changing its stored data, and upgrades only on a successful save', () => {
  const raw = JSON.stringify({ schemaVersion: 1, todos: data.todos, categories: data.categories })
  const storage = createStorage(raw)
  const loaded = loadPlannerStorage(() => storage)
  assert.equal(loaded.status, 'loaded')
  assert.deepEqual(loaded.planner, data)
  assert.equal(storage.raw, raw)
  storage.writeError = new Error('blocked')
  assert.equal(savePlannerStorage(loaded.planner, raw, () => storage).status, 'write-error')
  assert.equal(storage.raw, raw)
  storage.writeError = null
  assert.equal(savePlannerStorage(loaded.planner, raw, () => storage).status, 'saved')
  assert.equal(JSON.parse(storage.raw).schemaVersion, 2)
  assert.deepEqual(loadPlannerStorage(() => storage).planner.todos, data.todos)
})

test('round trips recurrence and completion and preserves malformed recurrence snapshots', () => {
  const now = new Date(timestamp)
  const withRule = addRoutine(data, { newId: 'routine', now, values: {
    title: '산책', categoryId: 'health', frequency: 'weekly', weekdays: [1, 3, 5], startDate: '2026-12-01', endDate: null,
  } })
  const completed = setRoutineCompleted(withRule, { routineId: 'routine', occurrenceDate: '2026-12-11', completed: true, now })
  const storage = createStorage()
  const saved = savePlannerStorage(completed, null, () => storage)
  assert.equal(saved.status, 'saved')
  assert.deepEqual(loadPlannerStorage(() => storage).planner, completed)
  const valid = JSON.parse(saved.raw)
  for (const invalid of [
    { ...valid, routines: undefined }, { ...valid, overrides: null },
    { ...valid, routines: [...valid.routines, valid.routines[0]] },
    { ...valid, routines: [{ ...valid.routines[0], categoryId: 'missing' }] },
    { ...valid, routines: [{ ...valid.routines[0], weekdays: [] }] },
    { ...valid, routines: [{ ...valid.routines[0], endDate: '2026-11-01' }] },
    { ...valid, overrides: [...valid.overrides, valid.overrides[0]] },
    { ...valid, overrides: [{ ...valid.overrides[0], routineId: 'missing' }] },
    { ...valid, overrides: [{ ...valid.overrides[0], occurrenceDate: '2026-12-12' }] },
    { ...valid, overrides: [{ ...valid.overrides[0], completedAt: 'broken' }] },
  ]) {
    const raw = JSON.stringify(invalid)
    const brokenStorage = createStorage(raw)
    assert.deepEqual(loadPlannerStorage(() => brokenStorage), { status: 'invalid-data', raw })
    assert.equal(brokenStorage.raw, raw)
  }
})
