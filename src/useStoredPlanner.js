import { useCallback, useEffect, useRef, useState } from 'react'
import { createInitialPlanner } from './initialPlanner.js'
import { plannerReducer } from './plannerData.js'
import { loadPlannerStorage, savePlannerStorage, watchPlannerStorage } from './plannerStorage.js'

function readSession() {
  const stored = loadPlannerStorage()
  const planner = stored.status === 'missing' ? createInitialPlanner(new Date()) : stored.planner ?? null

  return {
    planner,
    savedRaw: stored.raw ?? null,
    error: planner ? null : stored.status,
    hasPendingChanges: false,
  }
}

export function useStoredPlanner() {
  const [session, setSession] = useState(readSession)
  const currentSession = useRef(session)

  const updateSession = useCallback((next) => {
    // Keep two actions in the same render cycle from writing from the same snapshot.
    currentSession.current = next
    setSession(next)
  }, [])

  useEffect(() => watchPlannerStorage(() => {
    const current = currentSession.current
    if (!current.planner) return

    const stored = loadPlannerStorage()
    if (stored.raw === current.savedRaw) return

    updateSession({ ...current, error: stored.status === 'read-error' ? 'read-error' : 'conflict' })
  }), [updateSession])

  useEffect(() => {
    if (!session.hasPendingChanges) return

    function warnBeforeLeaving(event) {
      event.preventDefault()
      event.returnValue = true
    }

    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [session.hasPendingChanges])

  function persistChanges(planner) {
    const current = currentSession.current
    const saved = savePlannerStorage(planner, current.savedRaw)

    if (saved.status === 'saved') {
      updateSession({ planner, savedRaw: saved.raw, error: null, hasPendingChanges: false })
      return
    }

    updateSession({ ...current, planner, error: saved.status, hasPendingChanges: true })
  }

  function dispatch(action) {
    const current = currentSession.current.planner
    if (!current) return

    const updated = plannerReducer(current, action)
    if (updated !== current) persistChanges(updated)
  }

  function retrySave() {
    const current = currentSession.current
    if (current.hasPendingChanges) persistChanges(current.planner)
  }

  function reloadSaved() {
    const current = currentSession.current
    const restored = readSession()

    if (restored.planner || !current.planner) {
      updateSession(restored)
      return
    }

    updateSession({ ...current, error: restored.error })
  }

  return { ...session, dispatch, retrySave, reloadSaved }
}
