import { Clover } from './PlannerIcons.jsx'
import { getCloverFill, getDayProgress } from './dayProgress.js'
import { addDays, changeMonth, getCalendarWeeks, getDateKey, getMonthStart, getWeek } from './dates.js'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const monthFormatter = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long' })
const dayFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' })

function Calendar({ selectedDate, todayKey, onSelectDate, getDayTodos, categories, weekly, onTogglePeriod }) {
  const selectedKey = getDateKey(selectedDate)
  const weeks = weekly ? [getWeek(selectedDate)] : getCalendarWeeks(selectedDate)
  const weekNumber = Math.ceil((selectedDate.getDate() + getMonthStart(selectedDate).getDay()) / 7)
  const period = weekly ? '주' : '달'

  function move(offset) {
    onSelectDate(weekly ? addDays(selectedDate, 7 * offset) : changeMonth(selectedDate, offset))
  }

  return (
    <section className="calendar-panel" aria-labelledby="calendar-heading">
      <a className="skip-calendar" href="#todos-heading">할 일 목록으로 이동</a>
      <div className="panel-header calendar-header">
        <h2 id="calendar-heading" aria-live="polite">
          {monthFormatter.format(selectedDate)}{weekly && ` ${weekNumber}주차`}
        </h2>
        <div className="calendar-controls">
          <button type="button" className="period-button" aria-label={weekly ? '월간 보기' : '주간 보기'} onClick={onTogglePeriod}>
            {weekly ? '월' : '주'}
          </button>
          <button type="button" aria-label={`이전 ${period}`} onClick={() => move(-1)}>
            <span className="chevron chevron-left" aria-hidden="true" />
          </button>
          <button type="button" aria-label={`다음 ${period}`} onClick={() => move(1)}>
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
            <tr key={getDateKey(week.find(Boolean))}>
              {week.map((date, weekday) => {
                if (!date) return <td key={weekdays[weekday]} />

                const dateKey = getDateKey(date)
                const progress = getDayProgress(getDayTodos(dateKey), categories)
                const { groups, total, completed } = progress
                const remaining = total - completed
                const statusLabel = total ? `완료 ${completed}개, 미완료 ${remaining}개` : '할 일 없음'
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
                      <Clover checked={total > 0 && remaining === 0} fill={getCloverFill(progress)}>
                        {remaining > 0 && (
                          <span className={completed ? 'remaining' : 'remaining pending'}>{remaining}</span>
                        )}
                      </Clover>
                      <span className="day-number">{date.getDate()}</span>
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
