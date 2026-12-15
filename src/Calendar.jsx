import { useState } from 'react'
import { getDayProgress, getRingSegments } from './dayProgress.js'
import { getCalendarWeeks, getDateKey, getMonthStart } from './dates.js'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const monthFormatter = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long' })
const dayFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' })

function DayRing({ segments }) {
  if (segments.length === 0) return null

  return (
    <svg className="day-ring" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      {segments.map(({ id, color, start, length, filled }) => (
        <g key={id} stroke={color} strokeDashoffset={-start}>
          {filled < length && (
            <circle className="ring-track" cx="22" cy="22" r="19" pathLength="100" strokeDasharray={`${length} 100`} />
          )}
          {filled > 0 && (
            <circle className="ring-fill" cx="22" cy="22" r="19" pathLength="100" strokeDasharray={`${filled} 100`} />
          )}
        </g>
      ))}
    </svg>
  )
}

function Calendar({ selectedDate, todayKey, onSelectDate, getDayTodos, categories }) {
  const [visibleMonth, setVisibleMonth] = useState(() => getMonthStart(selectedDate))
  const selectedKey = getDateKey(selectedDate)
  const weeks = getCalendarWeeks(visibleMonth)

  function goToToday() {
    const today = new Date()
    setVisibleMonth(getMonthStart(today))
    onSelectDate(today)
  }

  return (
    <section className="panel calendar-panel" aria-labelledby="calendar-heading">
      <a className="skip-calendar" href="#todos-heading">할 일 목록으로 이동</a>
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
                const progress = getDayProgress(getDayTodos(dateKey), categories)
                const { groups, total, completed } = progress
                const statusLabel = total ? `완료 ${completed}개, 미완료 ${total - completed}개` : '할 일 없음'
                const details = groups.map(({ category, items, completed }) =>
                  `${category.name} ${items.length}개 중 ${completed}개 완료`,
                ).join(', ')

                return (
                  <td key={dateKey}>
                    <button
                      type="button"
                      className="calendar-day"
                      aria-label={[dayFormatter.format(date), statusLabel, details].filter(Boolean).join(', ')}
                      title={details || undefined}
                      aria-current={dateKey === todayKey ? 'date' : undefined}
                      aria-pressed={dateKey === selectedKey}
                      onClick={() => onSelectDate(date)}
                    >
                      <span className="day-face">
                        <DayRing segments={getRingSegments(progress)} />
                        <span className="day-number">{date.getDate()}</span>
                      </span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="calendar-legend" aria-label="카테고리별 완료 표시">
        {['미완료', '일부 완료', '모두 완료'].map((label, index) => (
          <li key={label}>
            <DayRing segments={[{ id: label, start: 0, length: 100, filled: index * 50, color: 'currentColor' }]} />
            {label}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default Calendar
