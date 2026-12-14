import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createInitialPlanner } from '../src/initialPlanner.js'
import { plannerReducer } from '../src/plannerData.js'
import { addRoutine, getRoutineErrors, getTodosForDate, occursOnDate, setRoutineCompleted, reviseRoutine, editRoutineOccurrence, skipRoutineOccurrence, scheduleRoutineTomorrow, hasRoutineConflict } from '../src/routines.js'

const now = new Date('2026-12-15T03:00:00.000Z')
const values = { title: '  산책하기  ', categoryId: 'health', frequency: 'daily', weekdays: [], startDate: '2026-12-15', endDate: '2026-12-17' }
const initial = createInitialPlanner(now)
const state = addRoutine(initial, { newId: 'walk', values, now })
const routine = state.routines[0]

// A rule, not pre-generated daily records, is the source of occurrences.
test('daily recurrence includes both boundaries, with no future records stored', () => {
  assert.equal(routine.title, '산책하기')
  assert.deepEqual(state.todos, [])
  assert.deepEqual(state.overrides, [])
  for (const [date, expected] of [['2026-12-14', false], ['2026-12-15', true], ['2026-12-17', true], ['2026-12-18', false]]) {
    assert.equal(occursOnDate(routine, date), expected)
  }
  assert.equal(getTodosForDate(state, '2026-12-15').length, 1)
  assert.equal(getTodosForDate(state, '2026-12-15')[0].id, getTodosForDate(state, '2026-12-15')[0].id)
  assert.equal(addRoutine(state, { newId: 'walk', values, now }), state)
})

test('weekly recurrence follows selected weekdays over a year boundary and leap day', () => {
  const weekly = { ...routine, frequency: 'weekly', weekdays: [1, 3, 5], startDate: '2026-12-28', endDate: null }
  assert.equal(occursOnDate(weekly, '2026-12-28'), true)
  assert.equal(occursOnDate(weekly, '2026-12-29'), false)
  assert.equal(occursOnDate(weekly, '2027-01-01'), true)
  assert.equal(occursOnDate(weekly, '2027-01-03'), false)
  assert.equal(occursOnDate({ ...weekly, weekdays: [2] }, '2028-02-29'), true)
  assert.equal(occursOnDate(weekly, '2026-02-29'), false)
  assert.equal(occursOnDate({ ...weekly, startDate: '0001-01-01', weekdays: [1] }, '0001-01-01'), true)
})

test('invalid titles, categories, dates and weekly selections are rejected', () => {
  for (const invalid of [
    { title: '  ' }, { categoryId: 'missing' }, { frequency: 'monthly' },
    { startDate: '2026-02-29' }, { endDate: '2026-12-14' }, { endDate: '' },
    { frequency: 'weekly', weekdays: [] }, { frequency: 'weekly', weekdays: [1, 1] },
    { frequency: 'weekly', weekdays: [7] }, { weekdays: [1] }, { weekdays: null },
  ]) {
    const changed = { ...values, ...invalid }
    assert.ok(Object.keys(getRoutineErrors(changed, initial.categories)).length > 0)
    assert.equal(addRoutine(initial, { newId: 'invalid', values: changed, now }), initial)
  }
})

test('completion belongs to one date, survives reselection and can be undone', () => {
  const action = { routineId: 'walk', occurrenceDate: '2026-12-15', completed: true, now }
  const completed = setRoutineCompleted(state, action)
  assert.equal(getTodosForDate(completed, '2026-12-15')[0].completedAt, now.toISOString())
  assert.equal(getTodosForDate(completed, '2026-12-16')[0].completedAt, null)
  assert.deepEqual(completed.routines, state.routines)
  assert.equal(setRoutineCompleted(completed, action), completed)
  const both = setRoutineCompleted(completed, { ...action, occurrenceDate: '2026-12-16' })
  const undone = setRoutineCompleted(both, { ...action, completed: false })
  assert.equal(getTodosForDate(undone, '2026-12-15')[0].completedAt, null)
  assert.equal(getTodosForDate(undone, '2026-12-16')[0].completedAt, now.toISOString())
  assert.equal(setRoutineCompleted(state, { ...action, occurrenceDate: '2026-12-18' }), state)
  assert.equal(setRoutineCompleted(state, { ...action, routineId: 'missing' }), state)
  assert.deepEqual(state.overrides, [])
})

test('category deletion transfers ordinary todos and rules while retaining occurrence history', () => {
  const completed = setRoutineCompleted(state, { routineId: 'walk', occurrenceDate: '2026-12-15', completed: true, now })
  const todo = { id: 'normal', categoryId: 'health', title: '산책하기', scheduledDate: '2026-12-15', completedAt: now.toISOString(), createdAt: now.toISOString(), updatedAt: now.toISOString() }
  const combined = { ...completed, todos: [todo] }
  assert.equal(getTodosForDate(combined, '2026-12-15').length, 2)
  assert.equal(plannerReducer(combined, { type: 'delete-category', id: 'health', now }), combined)
  assert.equal(plannerReducer(combined, { type: 'delete-category', id: 'health', destinationId: 'health', now }), combined)
  const transferred = plannerReducer(combined, { type: 'delete-category', id: 'health', destinationId: 'life', now })
  assert.ok(!transferred.categories.some((category) => category.id === 'health'))
  assert.equal(transferred.routines[0].categoryId, 'life')
  assert.deepEqual(transferred.overrides, completed.overrides.map((item) => ({ ...item, categoryId: 'life' })))
  assert.equal(transferred.todos[0].id, todo.id)
  assert.equal(transferred.todos[0].scheduledDate, todo.scheduledDate)
  assert.equal(transferred.todos[0].completedAt, todo.completedAt)
  assert.ok(getTodosForDate(transferred, '2026-12-15').every((item) => item.categoryId === 'life'))
  assert.equal(getTodosForDate(transferred, '2026-12-15')[1].completedAt, now.toISOString())
})


test('rule changes and stops preserve earlier dates and explicit future completions', () => {
  const initialRule = addRoutine(initial, { newId: 'history', values: { ...values, startDate: '2026-12-01', endDate: null }, now })
  const pastDone = setRoutineCompleted(initialRule, { routineId: 'history', occurrenceDate: '2026-12-14', completed: true, now })
  const futureDone = setRoutineCompleted(pastDone, { routineId: 'history', occurrenceDate: '2026-12-20', completed: true, now })
  const changed = reviseRoutine(futureDone, { id: 'history', values: { ...values, title: '새 루틴', startDate: '2026-12-16', endDate: null }, now })
  assert.equal(getTodosForDate(changed, '2026-12-14')[0].title, '산책하기')
  assert.equal(getTodosForDate(changed, '2026-12-14')[0].completedAt, now.toISOString())
  assert.equal(getTodosForDate(changed, '2026-12-15')[0].title, '산책하기')
  assert.equal(getTodosForDate(changed, '2026-12-16')[0].title, '새 루틴')
  assert.equal(getTodosForDate(changed, '2026-12-20')[0].title, '산책하기')
  const stopped = reviseRoutine(changed, { id: 'history', values: { startDate: '2026-12-17' }, stopped: true, now })
  assert.equal(getTodosForDate(stopped, '2026-12-16')[0].title, '새 루틴')
  assert.deepEqual(getTodosForDate(stopped, '2026-12-18'), [])
  assert.equal(getTodosForDate(stopped, '2026-12-20')[0].completedAt, now.toISOString())
  assert.equal(reviseRoutine(stopped, { id: 'history', values: { ...values, startDate: '2026-12-14' }, now }), stopped)
  const cancelled = setRoutineCompleted(stopped, { routineId: 'history', occurrenceDate: '2026-12-20', completed: false, now })
  assert.equal(getTodosForDate(cancelled, '2026-12-20')[0].title, '산책하기')
  assert.equal(getTodosForDate(cancelled, '2026-12-20')[0].completedAt, null)
})

test('one occurrence can move across months, be excluded and restored without regeneration', () => {
  const moved = editRoutineOccurrence(state, { routineId: 'walk', occurrenceDate: '2026-12-15', values: { title: '다른 날 산책', categoryId: 'life', scheduledDate: '2027-01-01' }, now })
  assert.deepEqual(getTodosForDate(moved, '2026-12-15'), [])
  const atDestination = getTodosForDate(moved, '2027-01-01')
  assert.equal(atDestination.length, 1)
  assert.equal(atDestination[0].id, getTodosForDate(state, '2026-12-15')[0].id)
  assert.equal(atDestination[0].title, '다른 날 산책')
  assert.equal(getTodosForDate(moved, '2026-12-16')[0].title, '산책하기')
  const done = setRoutineCompleted(moved, { routineId: 'walk', occurrenceDate: '2026-12-15', completed: true, now })
  const hidden = skipRoutineOccurrence(done, { routineId: 'walk', occurrenceDate: '2026-12-15', skipped: true, now })
  assert.deepEqual(getTodosForDate(hidden, '2027-01-01'), [])
  assert.equal(hidden.overrides[0].completedAt, now.toISOString())
  const restored = skipRoutineOccurrence(hidden, { routineId: 'walk', occurrenceDate: '2026-12-15', skipped: false, now })
  assert.equal(getTodosForDate(restored, '2027-01-01')[0].completedAt, now.toISOString())
  const movedBack = editRoutineOccurrence(restored, { routineId: 'walk', occurrenceDate: '2026-12-15', values: { title: '다시 산책', categoryId: 'health', scheduledDate: '2026-12-15' }, now })
  assert.equal(getTodosForDate(movedBack, '2026-12-15').length, 1)
  assert.deepEqual(getTodosForDate(movedBack, '2027-01-01'), [])
})

test('collisions require confirmation; copying tomorrow creates one ordinary todo and keeps the original', () => {
  const action = { routineId: 'walk', occurrenceDate: '2026-12-15', values: { ...values, scheduledDate: '2026-12-16' }, now }
  assert.equal(hasRoutineConflict(state, 'walk', '2026-12-16'), true)
  assert.equal(editRoutineOccurrence(state, action), state)
  const moved = editRoutineOccurrence(state, { ...action, allowCollision: true })
  assert.equal(getTodosForDate(moved, '2026-12-16').length, 2)
  assert.deepEqual(getTodosForDate(moved, '2026-12-15'), [])
  assert.equal(editRoutineOccurrence(moved, { ...action, allowCollision: true }), moved)
  const done = setRoutineCompleted(state, { routineId: 'walk', occurrenceDate: '2026-12-15', completed: true, now })
  const copyAction = { routineId: 'walk', occurrenceDate: '2026-12-15', copyId: 'copy-once', now }
  assert.equal(scheduleRoutineTomorrow(done, copyAction), done)
  const copied = scheduleRoutineTomorrow(done, { ...copyAction, allowCollision: true })
  assert.equal(copied.todos[0].scheduledDate, '2026-12-16')
  assert.equal(copied.todos[0].completedAt, null)
  assert.equal(copied.todos[0].routineId, undefined)
  assert.equal(getTodosForDate(copied, '2026-12-15')[0].completedAt, now.toISOString())
  assert.equal(getTodosForDate(copied, '2026-12-16').length, 2)
  assert.equal(scheduleRoutineTomorrow(copied, { ...copyAction, allowCollision: true }), copied)
})

test('replacement rules affect only their effective range, including skipped records and category history', () => {
  const changed = reviseRoutine(state, { id: 'walk', values: { ...values, categoryId: 'study', frequency: 'weekly', weekdays: [5], startDate: '2026-12-16', endDate: null }, now })
  assert.deepEqual(getTodosForDate(changed, '2026-12-16'), [])
  assert.equal(getTodosForDate(changed, '2026-12-18')[0].categoryId, 'study')
  const hidden = skipRoutineOccurrence(changed, { routineId: 'walk', occurrenceDate: '2026-12-18', skipped: true, now })
  const transferred = plannerReducer(hidden, { type: 'delete-category', id: 'study', destinationId: 'life', now })
  assert.equal(transferred.routines[0].revisions[0].categoryId, 'life')
  assert.equal(transferred.overrides[0].categoryId, 'life')
  assert.equal(transferred.overrides[0].skipped, true)
  assert.equal(getTodosForDate(transferred, '2026-12-15')[0].categoryId, 'health')
  const restored = skipRoutineOccurrence(transferred, { routineId: 'walk', occurrenceDate: '2026-12-18', skipped: false, now })
  assert.equal(getTodosForDate(restored, '2026-12-18')[0].categoryId, 'life')
})
