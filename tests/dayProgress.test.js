import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getCloverFill, getDayProgress } from '../src/dayProgress.js'
import { createInitialPlanner } from '../src/initialPlanner.js'
import { addRoutine, editRoutineOccurrence, getTodosForDate, setRoutineCompleted, skipRoutineOccurrence } from '../src/routines.js'

const now = new Date('2026-12-15T03:00:00.000Z')
const initial = createInitialPlanner(now)
const { categories } = initial
const task = (categoryId, done = false) => ({ categoryId, completedAt: done ? now.toISOString() : null })

test('counts empty, pending, partially completed and fully completed dates', () => {
  assert.deepEqual(getDayProgress([], categories), { groups: [], completed: 0, total: 0 })
  for (const completed of [0, 1, 2]) {
    const todos = [task('study', completed >= 1), task('study', completed === 2)]
    const progress = getDayProgress(todos, categories)
    assert.equal(progress.total, 2)
    assert.equal(progress.completed, completed)
    assert.equal(progress.groups[0].completed, completed)
  }
})

test('groups tasks and completion counts in list order', () => {
  const todos = [task('health'), task('study', true), task('study'), task('life', true)]
  const { groups } = getDayProgress(todos, categories)
  assert.deepEqual(groups.map((group) => group.items), [[todos[1], todos[2]], [todos[3]], [todos[0]]])
  assert.deepEqual(groups.map((group) => group.completed), [1, 1, 0])
})

test('clovers keep duplicate colors and darken bright colors without changing saved values', () => {
  const extra = [...categories, { id: 'four', color: '#ffffff' }, { id: 'five', color: categories[0].color }]
  const todos = extra.map(({ id }) => task(id, true))
  const progress = getDayProgress(todos, extra)
  assert.deepEqual(progress.groups.map(({ category }) => category.id), extra.map(({ id }) => id))
  const fill = getCloverFill(progress)
  assert.ok(fill.includes(`${categories[0].color} 0 20%`))
  assert.ok(fill.includes(`${categories[0].color} 0 100%`))
  assert.doesNotMatch(fill, /#ffffff/)
  assert.equal(extra[3].color, '#ffffff')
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
  assert.equal(day(moved, action.occurrenceDate).total, 0)
  const destination = day(moved, '2027-01-01')
  assert.equal(destination.total, 2)
  assert.deepEqual(destination.groups.map(({ category, completed }) => [category.id, completed]), [['life', 1], ['health', 0]])
  const excluded = skipRoutineOccurrence(moved, { ...action, skipped: true })
  assert.equal(day(excluded, '2027-01-01').total, 1)
  assert.equal(day(excluded, '2027-01-01').completed, 0)
})

test('clovers show completed categories in list order and leave the incomplete fraction gray', () => {
  const fill = (...tasks) => getCloverFill(getDayProgress(tasks, categories))
  assert.equal(fill(), 'var(--empty-mark)')
  assert.equal(fill(task('life')), 'var(--empty-mark)')
  const { color: study } = categories[0]
  const { color: life } = categories[1]
  assert.equal(fill(task('life', true), task('study', true), task('study', true), task('health')),
    `conic-gradient(from -45deg, ${study} 0 50%, ${life} 0 75%, var(--empty-mark) 0)`)
  assert.equal(fill(task('study', true)), `conic-gradient(from -45deg, ${study} 0 100%)`)
})
