import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getDayProgress, getRingSegments } from '../src/dayProgress.js'
import { createInitialPlanner } from '../src/initialPlanner.js'
import { addRoutine, editRoutineOccurrence, getTodosForDate, setRoutineCompleted, skipRoutineOccurrence } from '../src/routines.js'

const now = new Date('2026-12-15T03:00:00.000Z')
const initial = createInitialPlanner(now)
const { categories } = initial
const task = (categoryId, done = false) => ({ categoryId, completedAt: done ? now.toISOString() : null })

test('empty dates have no ring, and one category fills exactly one uninterrupted turn', () => {
  assert.deepEqual(getRingSegments(getDayProgress([], categories)), [])
  for (const completed of [0, 1, 2]) {
    const todos = [task('study', completed >= 1), task('study', completed === 2)]
    const progress = getDayProgress(todos, categories)
    const [segment] = getRingSegments(progress)
    assert.equal(progress.completed, completed)
    assert.equal(segment.start, 0)
    assert.equal(segment.length, 100)
    assert.equal(segment.filled, completed * 50)
  }
})

test('segments follow list order, scale by task count and keep their positions when toggled', () => {
  const todos = [task('health'), task('study', true), task('study'), task('life', true)]
  const state = getDayProgress(todos, categories)
  assert.deepEqual(state.groups.map((group) => group.items), [[todos[1], todos[2]], [todos[3]], [todos[0]]])
  const [study, life, health] = getRingSegments(state)
  assert.equal(study.length, life.length * 2)
  assert.equal(study.filled, life.filled)
  assert.equal(health.filled, 0)
  assert.ok(study.start + study.length < life.start && life.start + life.length < health.start)
  assert.ok(health.start + health.length <= 100)

  const changed = getDayProgress([task('health', true), ...todos.slice(1)], categories)
  assert.deepEqual(getRingSegments(changed), [study, life, { ...health, filled: health.length }])
})

test('keeps every category, including duplicate and near-white colors, without changing saved values', () => {
  const extra = [...categories, { id: 'four', color: '#ffffff' }, { id: 'five', color: categories[0].color }]
  const todos = extra.map(({ id }) => task(id, true))
  const segments = getRingSegments(getDayProgress(todos, extra))
  assert.deepEqual(segments.map(({ id }) => id), extra.map(({ id }) => id))
  assert.equal(segments[0].color, segments[4].color)
  assert.equal(segments[0].color, categories[0].color)
  assert.notEqual(segments[3].color, '#ffffff')
  assert.equal(extra[3].color, '#ffffff')
  assert.ok(segments.every(({ filled, length }) => filled === length && length > 0))
})

test('moved and excluded occurrences count only on their visible date and in their current category', () => {
  const action = { routineId: 'walk', occurrenceDate: '2026-12-31', now }
  const day = (state, date) => getDayProgress(getTodosForDate(state, date), state.categories)
  const rule = addRoutine(initial, { newId: action.routineId, now, values: {
    title: '산책', categoryId: 'health', frequency: 'daily', weekdays: [], startDate: action.occurrenceDate, endDate: null,
  } })
  const done = setRoutineCompleted(rule, { ...action, completed: true })
  const moved = editRoutineOccurrence(done, { ...action, allowCollision: true, values: {
    title: '산책', categoryId: 'life', scheduledDate: '2027-01-01',
  } })
  assert.deepEqual(getRingSegments(day(moved, action.occurrenceDate)), [])
  const destination = day(moved, '2027-01-01')
  assert.equal(destination.total, 2)
  assert.deepEqual(getRingSegments(destination).map(({ id, filled }) => [id, filled > 0]), [['life', true], ['health', false]])
  const excluded = skipRoutineOccurrence(moved, { ...action, skipped: true })
  assert.equal(day(excluded, '2027-01-01').total, 1)
  assert.equal(day(excluded, '2027-01-01').completed, 0)
})
