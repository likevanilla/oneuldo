import { useEffect, useState } from 'react'
import { getDateKey, getDelayToNextDay } from './dates.js'

export function useToday() {
  const [today, setToday] = useState(() => getDateKey(new Date()))

  useEffect(() => {
    let timer
    function schedule() {
      window.clearTimeout(timer)
      // Recheck within a minute as the system clock or timezone can also change.
      timer = window.setTimeout(refresh, Math.min(getDelayToNextDay(new Date()) + 25, 60_000))
    }
    function refresh() {
      setToday(getDateKey(new Date()))
      schedule()
    }
    function onVisibilityChange() {
      if (!document.hidden) refresh()
    }
    schedule()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return today
}
