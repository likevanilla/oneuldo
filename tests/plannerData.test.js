import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createInitialPlanner } from '../src/initialPlanner.js'
import { plannerReducer } from '../src/plannerData.js'

const now = new Date(2026, 11, 31, 23, 50)
const initial = createInitialPlanner(now)
const values = { title: '  React 정리  ', categoryId: 'study', scheduledDate: '2026-12-01' }
const first = plannerReducer(initial, { type: 'save-todo', newId: 'todo', values, now })

test('duplicate submission IDs are ignored while intentional same-title todos are allowed', () => {
  assert.equal(first.todos[0].title, 'React 정리')
  assert.equal(plannerReducer(first, { type: 'save-todo', newId: 'todo', values, now }), first)
  const second = plannerReducer(first, { type: 'save-todo', newId: 'another', values, now })
  assert.equal(second.todos.length, 2)
  assert.equal(second.todos[0].title, second.todos[1].title)
  for (const newId of [undefined, '', 1]) {
    assert.equal(plannerReducer(first, { type: 'save-todo', newId, values, now }), first)
  }
})

test('invalid todo data cannot be added or replace an existing item', () => {
  for (const invalid of [{ title: ' ' }, { title: null }, { categoryId: 'missing' }, { scheduledDate: '2026-02-29' }]) {
    assert.equal(plannerReducer(first, { type: 'save-todo', id: 'todo', values: { ...values, ...invalid }, now }), first)
  }
})

test('moving to real tomorrow preserves the ID and handles year-end from any selected date', () => {
  const moved = plannerReducer(first, { type: 'schedule-tomorrow', id: 'todo', now })
  assert.equal(moved.todos[0].id, 'todo')
  assert.equal(moved.todos[0].scheduledDate, '2027-01-01')
  assert.equal(moved.todos[0].completedAt, null)
  assert.equal(moved.todos[0].createdAt, first.todos[0].createdAt)
  assert.equal(first.todos[0].scheduledDate, '2026-12-01')
  assert.equal(plannerReducer(moved, { type: 'schedule-tomorrow', id: 'todo', now }), moved)
})

test('copying a completed todo keeps its history and creates a single incomplete copy', () => {
  const done = plannerReducer(first, { type: 'set-completed', id: 'todo', completed: true, now })
  const action = { type: 'schedule-tomorrow', id: 'todo', copyId: 'copy', now }
  const copied = plannerReducer(done, action)
  assert.deepEqual(copied.todos[0], done.todos[0])
  assert.equal(copied.todos[1].id, 'copy')
  assert.equal(copied.todos[1].scheduledDate, '2027-01-01')
  assert.equal(copied.todos[1].completedAt, null)
  assert.equal(plannerReducer(copied, action), copied)
  assert.equal(plannerReducer(first, action), first)
})
