const defaultCategories = [
  { id: 'study', name: '공부', color: '#6848ba' },
  { id: 'life', name: '일상', color: '#25795c' },
  { id: 'health', name: '건강', color: '#b35b24' },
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
