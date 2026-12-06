import { useEffect, useRef, useState } from 'react'
import { completedStageCount, route, type StageId } from '../content/journey'

const key = 'ny2027.journey.v1'
export const towerBestKey = 'ny2027.babel.best'

function read(): StageId[] | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    return route.filter((id) => Array.isArray(stored) && stored.includes(id))
  } catch {
    return undefined
  }
}

export function useJourney() {
  const [finished, setFinished] = useState(() => read() ?? [])
  const [run, setRun] = useState(0)
  const memoryOnly = useRef(false)

  function complete(id: StageId) {
    const current = (memoryOnly.current ? undefined : read()) ?? finished
    if (route[completedStageCount(current)] !== id) return
    const updated = [...current, id]
    try {
      localStorage.setItem(key, JSON.stringify(updated))
      memoryOnly.current = false
    } catch {
      memoryOnly.current = true
    }
    setFinished(updated)
  }

  function restart() {
    try {
      localStorage.removeItem(towerBestKey)
      localStorage.removeItem(key)
      memoryOnly.current = false
    } catch {
      memoryOnly.current = true
    }
    setFinished([])
    setRun((previous) => previous + 1)
  }

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      if (event.storageArea !== window.localStorage) return
      const saved = read()
      if (!saved) return
      memoryOnly.current = false
      setFinished(saved)
      if (event.newValue === null) setRun((previous) => previous + 1)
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
    run,
    restart,
  }
}
