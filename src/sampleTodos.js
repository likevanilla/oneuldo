import { addDays, getDateKey } from './dates.js'

const sampleCategories = [
  { id: 'study', name: '공부', color: '#6848ba' },
  { id: 'life', name: '일상', color: '#25795c' },
  { id: 'health', name: '건강', color: '#b35b24' },
]

export function createSampleTodos(today) {
  const timestamp = today.toISOString()
  const samples = [
    { title: 'React 컴포넌트 정리하기', categoryId: 'study', offset: 0, completed: true },
    { title: '읽던 책 10쪽 읽기', categoryId: 'study', offset: 0, completed: false },
    { title: '장 볼 목록 작성하기', categoryId: 'life', offset: 0, completed: false },
    { title: '가볍게 스트레칭하기', categoryId: 'health', offset: 0, completed: true },
    { title: '책상 정리하기', categoryId: 'life', offset: -1, completed: true },
    { title: '산책 20분 하기', categoryId: 'health', offset: 1, completed: false },
    { title: 'JavaScript 연습 문제 풀기', categoryId: 'study', offset: 3, completed: false },
    { title: '이번 주 일정 확인하기', categoryId: 'life', offset: -4, completed: true },
  ]

  return samples.map(({ title, categoryId, offset, completed }, index) => {
    const date = addDays(today, offset)

    return {
      id: `sample-${index + 1}`,
      title,
      categoryId,
      scheduledDate: getDateKey(date),
      completedAt: completed ? date.toISOString() : null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
  })
}

export function createSamplePlanner(today) {
  const timestamp = today.toISOString()

  return {
    categories: sampleCategories.map((category) => ({ ...category, createdAt: timestamp, updatedAt: timestamp })),
    todos: createSampleTodos(today),
  }
}
