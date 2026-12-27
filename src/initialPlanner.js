const defaultCategories = [
  { id: 'study', name: '공부', color: '#7139f5' },
  { id: 'life', name: '일상', color: '#106ee8' },
  { id: 'health', name: '건강', color: '#e52b8c' },
]

export function createInitialPlanner(now) {
  const timestamp = now.toISOString()

  return {
    categories: defaultCategories.map((category) => ({ ...category, createdAt: timestamp, updatedAt: timestamp })),
    todos: [],
    routines: [],
    overrides: [],
  }
}
