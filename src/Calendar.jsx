import { useState } from 'react'
import { getCalendarWeeks, getDateKey, getMonthStart } from './dates.js'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const monthFormatter = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long' })
const dayFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' })
const maxVisibleCategories = 3

function Calendar({ selectedDate, onSelectDate, todosByDate, categories }) {
  const [visibleMonth, setVisibleMonth] = useState(() => getMonthStart(selectedDate))
  const todayKey = getDateKey(new Date())
  const selectedKey = getDateKey(selectedDate)
  const weeks = getCalendarWeeks(visibleMonth)

  function goToToday() {
    const today = new Date()
    setVisibleMonth(getMonthStart(today))
    onSelectDate(today)
  }

  return (
    <section className="panel calendar-panel" aria-labelledby="calendar-heading">
      <div className="panel-header calendar-header">
        <h2 id="calendar-heading" aria-live="polite">{monthFormatter.format(visibleMonth)}</h2>
        <div className="calendar-controls">
          <button type="button" className="today-button" onClick={goToToday}>오늘</button>
          <button
            type="button"
            className="month-button"
            aria-label="이전 달"
            onClick={() => setVisibleMonth((month) => getMonthStart(month, -1))}
          >
            <span className="chevron chevron-left" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="month-button"
            aria-label="다음 달"
            onClick={() => setVisibleMonth((month) => getMonthStart(month, 1))}
          >
            <span className="chevron" aria-hidden="true" />
          </button>
        </div>
      </div>

      <table className="calendar-grid" aria-labelledby="calendar-heading">
        <thead>
          <tr>
            {weekdays.map((day) => (
              <th key={day} scope="col" abbr={`${day}요일`}>{day}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={getDateKey(week.find((date) => date))}>
              {week.map((date, weekday) => {
                if (!date) return <td key={weekdays[weekday]} />

                const dateKey = getDateKey(date)
                const dayTodos = todosByDate.get(dateKey) ?? []
                const completedCount = dayTodos.filter((todo) => todo.completedAt !== null).length
                const statusLabel = `완료 ${completedCount}개, 미완료 ${dayTodos.length - completedCount}개`
                const dayCategories = categories.flatMap((category) => {
                  const categoryTodos = dayTodos.filter((todo) => todo.categoryId === category.id)
                  if (categoryTodos.length === 0) return []

                  const done = categoryTodos.filter((todo) => todo.completedAt !== null).length
                  const status = done === categoryTodos.length ? 'done' : done === 0 ? 'pending' : 'mixed'
                  return [{ ...category, status }]
                })

                return (
                  <td key={dateKey}>
                    <button
                      type="button"
                      className="calendar-day"
                      aria-label={`${dayFormatter.format(date)}, ${statusLabel}`}
                      title={dayTodos.length > 0 ? statusLabel : undefined}
                      aria-current={dateKey === todayKey ? 'date' : undefined}
                      aria-pressed={dateKey === selectedKey}
                      onClick={() => onSelectDate(date)}
                    >
                      <span>{date.getDate()}</span>
                      <span className="calendar-markers" aria-hidden="true">
                        {dayCategories.slice(0, maxVisibleCategories).map((category) => (
                          <span
                            key={category.id}
                            className="calendar-marker"
                            data-status={category.status}
                            style={{ color: category.color }}
                          />
                        ))}
                        {dayCategories.length > maxVisibleCategories && <span className="calendar-overflow">+</span>}
                      </span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default Calendar
