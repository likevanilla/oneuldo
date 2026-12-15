// Keep the list and ring in category order, including moved and recurring tasks.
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

// The SVG circumference is 100 units. Leave a small gap only between categories.
export function getRingSegments({ groups, total }) {
  if (!total) return []
  const gap = groups.length > 1 ? Math.min(1.8, 15 / total) : 0
  const unit = (100 - gap * groups.length) / total
  let start = gap / 2

  return groups.map(({ category, items, completed }) => {
    const segment = {
      id: category.id,
      color: getIndicatorColor(category.color),
      start,
      length: items.length * unit,
      filled: completed * unit,
    }
    start += segment.length + gap
    return segment
  })
}

// Bright colors need a darker edge against white. Keep the saved color unchanged.
export function getIndicatorColor(hex) {
  const rgb = hex.slice(1).match(/../g).map((value) => parseInt(value, 16))
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  if (luminance <= 0.3) return hex

  const scale = Math.sqrt(0.3 / luminance)
  return 'rgb(' + rgb.map((channel) => Math.floor(channel * scale)).join(', ') + ')'
}
