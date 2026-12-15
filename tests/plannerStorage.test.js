import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addRoutine, setRoutineCompleted, reviseRoutine, editRoutineOccurrence, skipRoutineOccurrence } from '../src/routines.js'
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
const snapshot = { schemaVersion: 3, ...data }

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
  const raw = JSON.stringify({ ...snapshot, schemaVersion: 4 })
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
  assert.equal(JSON.parse(storage.raw).schemaVersion, 3)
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
    { ...valid, overrides: [{ ...valid.overrides[0], occurrenceDate: '2026-02-30' }] },
    { ...valid, overrides: [{ ...valid.overrides[0], completedAt: 'broken' }] },
  ]) {
    const raw = JSON.stringify(invalid)
    const brokenStorage = createStorage(raw)
    assert.deepEqual(loadPlannerStorage(() => brokenStorage), { status: 'invalid-data', raw })
    assert.equal(brokenStorage.raw, raw)
  }
})


test('version 2 completion records migrate to snapshots without modifying the original saved value', () => {
  const now = new Date(timestamp)
  const withRule = addRoutine(data, { newId: 'legacy', now, values: {
    title: '기존 루틴', categoryId: 'health', frequency: 'daily', weekdays: [], startDate: '2026-12-01', endDate: null,
  } })
  const legacyRule = { ...withRule.routines[0] }
  delete legacyRule.revisions
  const legacy = { schemaVersion: 2, todos: data.todos, categories: data.categories, routines: [legacyRule], overrides: [
    { routineId: 'legacy', occurrenceDate: '2026-12-11', completedAt: timestamp, updatedAt: timestamp },
  ] }
  const raw = JSON.stringify(legacy)
  const storage = createStorage(raw)
  const loaded = loadPlannerStorage(() => storage)
  assert.equal(loaded.status, 'loaded')
  assert.equal(storage.raw, raw)
  assert.equal(loaded.planner.overrides[0].title, '기존 루틴')
  assert.equal(loaded.planner.overrides[0].scheduledDate, '2026-12-11')
  const revised = reviseRoutine(loaded.planner, { id: 'legacy', values: { ...legacyRule, title: '새 루틴', startDate: '2026-12-12' }, now })
  const saved = savePlannerStorage(revised, raw, () => storage)
  assert.equal(saved.status, 'saved')
  assert.equal(JSON.parse(saved.raw).schemaVersion, 3)
  assert.deepEqual(loadPlannerStorage(() => storage).planner, revised)
  const badLegacy = { ...legacy, routines: [{ ...legacyRule, frequency: 'weekly', weekdays: [1] }] }
  const badRaw = JSON.stringify(badLegacy)
  assert.equal(loadPlannerStorage(() => createStorage(badRaw)).status, 'invalid-data')
})

test('rule history and moved, excluded, completed occurrences survive a full storage round trip', () => {
  const now = new Date(timestamp)
  let state = addRoutine(data, { newId: 'persistent', now, values: { title: '산책', categoryId: 'health', frequency: 'daily', weekdays: [], startDate: '2026-12-01', endDate: null } })
  state = editRoutineOccurrence(state, { routineId: 'persistent', occurrenceDate: '2026-12-11', values: { title: '이동한 산책', categoryId: 'life', scheduledDate: '2027-01-01' }, allowCollision: true, now })
  state = setRoutineCompleted(state, { routineId: 'persistent', occurrenceDate: '2026-12-11', completed: true, now })
  state = skipRoutineOccurrence(state, { routineId: 'persistent', occurrenceDate: '2026-12-11', skipped: true, now })
  state = reviseRoutine(state, { id: 'persistent', values: { startDate: '2026-12-12' }, stopped: true, now })
  const storage = createStorage()
  assert.equal(savePlannerStorage(state, null, () => storage).status, 'saved')
  assert.deepEqual(loadPlannerStorage(() => storage).planner, state)
  const saved = JSON.parse(storage.raw)
  const invalidSnapshots = [
    { ...saved, routines: [{ ...saved.routines[0], revisions: [{ startDate: ['2026-12-12'], stopped: true, updatedAt: timestamp }] }] },
    { ...saved, routines: [{ ...saved.routines[0], revisions: [...saved.routines[0].revisions, saved.routines[0].revisions[0]] }] },
    { ...saved, routines: [{ ...saved.routines[0], revisions: [{ ...saved.routines[0].revisions[0], startDate: '2026-11-01' }] }] },
    { ...saved, overrides: [{ ...saved.overrides[0], scheduledDate: ['2027-01-01'] }] },
    { ...saved, overrides: [{ ...saved.overrides[0], categoryId: 'missing' }] },
    { ...saved, overrides: [{ ...saved.overrides[0], skipped: 'true' }] },
    { ...saved, routines: [{ ...saved.routines[0], revisions: [{ ...saved.routines[0], startDate: '2026-12-12', stopped: 'true' }] }] },
    { ...saved, todos: [{ ...todo, sourceRoutineId: 'missing' }] },
  ]
  for (const invalid of invalidSnapshots) {
    const raw = JSON.stringify(invalid)
    const broken = createStorage(raw)
    assert.deepEqual(loadPlannerStorage(() => broken), { status: 'invalid-data', raw })
    assert.equal(broken.raw, raw)
  }
})

test('rejects broken links in upgraded data before showing an unsavable planner', () => {
  const rule = {
    id: 'legacy', title: '매일 걷기', categoryId: 'health', frequency: 'daily', weekdays: [],
    startDate: '2026-12-01', endDate: null, createdAt: timestamp, updatedAt: timestamp,
  }
  const record = {
    routineId: rule.id, occurrenceDate: '2026-12-11', completedAt: timestamp, updatedAt: timestamp,
  }
  for (const invalid of [
    { schemaVersion: 1, categories: data.categories, todos: [{ ...todo, sourceRoutineId: 'missing' }] },
    { ...snapshot, schemaVersion: 2, routines: [rule], overrides: [{ ...record, categoryId: 'missing' }] },
    { ...snapshot, todos: [{ ...todo, routineId: 'missing' }] },
  ]) {
    const raw = JSON.stringify(invalid)
    const storage = createStorage(raw)
    assert.deepEqual(loadPlannerStorage(() => storage), { status: 'invalid-data', raw })
    assert.equal(storage.raw, raw)
  }
})
