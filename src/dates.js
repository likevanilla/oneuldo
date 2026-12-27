export function getDateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return year > 0 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function addDays(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function getMonthStart(date, offset = 0) {
  const result = new Date(date)
  result.setDate(1)
  result.setMonth(result.getMonth() + offset)
  return result
}

export function getWeek(date) {
  const sunday = addDays(date, -date.getDay())
  return Array.from({ length: 7 }, (_, index) => addDays(sunday, index))
}

export function changeMonth(date, offset) {
  const first = getMonthStart(date, offset)
  const last = addDays(getMonthStart(first, 1), -1)
  return addDays(first, Math.min(date.getDate(), last.getDate()) - 1)
}

export function getCalendarWeeks(month) {
  const firstDate = getMonthStart(month)
  const lastDate = addDays(getMonthStart(firstDate, 1), -1)
  const firstWeekday = firstDate.getDay()
  const totalDays = lastDate.getDate()
  const weekCount = Math.ceil((firstWeekday + totalDays) / 7)

  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = week * 7 + weekday - firstWeekday + 1
      return day >= 1 && day <= totalDays ? addDays(firstDate, day - 1) : null
    }),
  )
}

export function getDelayToNextDay(now) {
  const nextDay = new Date(now)
  nextDay.setHours(24, 0, 0, 0)
  return Math.max(1, nextDay.getTime() - now.getTime())
}
