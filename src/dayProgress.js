// Keep the list and calendar in category order, including moved and recurring tasks.
export function getDayProgress(todos, categories) {
  const byCategory = new Map()
  let completed = 0
  for (const todo of todos) {
    let group = byCategory.get(todo.categoryId)
    if (!group) {
      group = { items: [], completed: 0 }
      byCategory.set(todo.categoryId, group)
    }
    group.items.push(todo)
    if (todo.completedAt !== null) {
      group.completed += 1
      completed += 1
    }
  }

  const groups = []
  for (const category of categories) {
    const group = byCategory.get(category.id)
    if (!group) continue
    groups.push({ category, ...group })
  }
  return { groups, completed, total: todos.length }
}

// Cap luminance more strictly for small text than for shapes. Never change the saved color.
export function getIndicatorColor(hex, limit = 0.3) {
  const rgb = hex.slice(1).match(/../g).map((value) => parseInt(value, 16))
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  if (luminance <= limit) return hex

  const scale = Math.sqrt(limit / luminance)
  return 'rgb(' + rgb.map((channel) => Math.floor(channel * scale)).join(', ') + ')'
}

// Completed tasks occupy their share of the clover. The rest stays gray.
export function getCloverFill({ groups, completed, total }) {
  if (!completed) return 'var(--empty-mark)'
  const colors = []
  let count = 0
  for (const { category, completed: done } of groups) {
    if (!done) continue
    count += done
    colors.push(`${getIndicatorColor(category.color)} 0 ${100 * count / total}%`)
  }
  if (completed < total) colors.push('var(--empty-mark) 0')
  return `conic-gradient(from -45deg, ${colors.join(', ')})`
}
