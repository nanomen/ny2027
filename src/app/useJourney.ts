import { useCallback, useEffect, useState } from 'react'
import { completedStageCount, route, type StageId } from '../content/journey'

const key = 'ny2027.journey.v1'
function read(): StageId[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    return route.filter((id) => Array.isArray(stored) && stored.includes(id))
  } catch {
    return []
  }
}
export function useJourney() {
  const [finished, setFinished] = useState<StageId[]>(read)
  const complete = useCallback((id: StageId) => {
    setFinished((old) =>
      route[completedStageCount(old)] === id ? [...old, id] : old,
    )
  }, [])
  useEffect(() => {
    const stored = read()
    const union = route.filter(
      (id) => finished.includes(id) || stored.includes(id),
    )
    if (union.length > finished.length) {
      setFinished(union)
      return
    }
    try {
      localStorage.setItem(key, JSON.stringify(union))
    } catch {
      /* Storage is optional. */
    }
  }, [finished])
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key) setFinished(read())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const count = completedStageCount(finished)
  return {
    count,
    next: route[count],
    complete,
    unlocked: count === route.length,
  }
}
