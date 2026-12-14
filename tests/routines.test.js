import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createInitialPlanner } from '../src/initialPlanner.js'
import { plannerReducer } from '../src/plannerData.js'
import { addRoutine, getRoutineErrors, getTodosForDate, occursOnDate, setRoutineCompleted } from '../src/routines.js'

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
  assert.deepEqual(transferred.overrides, completed.overrides)
  assert.equal(transferred.todos[0].id, todo.id)
  assert.equal(transferred.todos[0].scheduledDate, todo.scheduledDate)
  assert.equal(transferred.todos[0].completedAt, todo.completedAt)
  assert.ok(getTodosForDate(transferred, '2026-12-15').every((item) => item.categoryId === 'life'))
  assert.equal(getTodosForDate(transferred, '2026-12-15')[1].completedAt, now.toISOString())
})
