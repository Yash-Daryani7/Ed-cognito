import { useEffect, useMemo, useState } from 'react'

const TICK_INTERVAL = 250

export default function usePomodoroSync(timer) {
  const [now, setNow] = useState(0)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setNow(Date.now())
    }, 0)

    const intervalId = window.setInterval(() => {
      setNow(Date.now())
    }, TICK_INTERVAL)

    return () => {
      window.clearTimeout(timeoutId)
      window.clearInterval(intervalId)
    }
  }, [])

  const correctedTargetTimestamp = useMemo(() => {
    if (!timer?.targetTimestamp) {
      return null
    }

    const syncedAtMs = timer?.syncedAt?.toMillis?.()

    if (syncedAtMs && typeof timer.clientStartedAt === 'number') {
      const driftCorrectedDuration = timer.targetTimestamp - timer.clientStartedAt
      return syncedAtMs + driftCorrectedDuration
    }

    return timer.targetTimestamp
  }, [timer])

  const remainingMs = useMemo(() => {
    if (timer?.status !== 'running' || !correctedTargetTimestamp) {
      return 0
    }

    return Math.max(0, correctedTargetTimestamp - now)
  }, [correctedTargetTimestamp, now, timer?.status])

  const progress = useMemo(() => {
    if (!timer?.durationMs) {
      return 0
    }

    const elapsed = timer.durationMs - remainingMs
    return Math.min(100, Math.max(0, (elapsed / timer.durationMs) * 100))
  }, [remainingMs, timer?.durationMs])

  return {
    correctedTargetTimestamp,
    progress,
    remainingMs,
  }
}
