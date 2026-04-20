import { useEffect, useMemo, useRef, useState } from 'react'

const AWAY_THRESHOLD_MS = 45_000
const DRAIN_WINDOW_MS = 90_000
const TICK_MS = 1_000

export default function useFocusMetrics() {
  const [now, setNow] = useState(0)
  const [lastActivityAt, setLastActivityAt] = useState(0)
  const [activityStatus, setActivityStatus] = useState('active')
  const [streakStartAt, setStreakStartAt] = useState(0)
  const [streakBreaks, setStreakBreaks] = useState(0)
  const lastActivityRef = useRef(0)
  const activityStatusRef = useRef('active')

  useEffect(() => {
    const reportActivity = () => {
      const timestamp = Date.now()
      lastActivityRef.current = timestamp
      setLastActivityAt(timestamp)
      setNow(timestamp)
      if (activityStatusRef.current !== 'active') {
        activityStatusRef.current = 'active'
        setActivityStatus('active')
        setStreakStartAt(timestamp)
      }
    }

    const timeoutId = window.setTimeout(reportActivity, 0)
    const intervalId = window.setInterval(() => {
      const timestamp = Date.now()
      const nextStatus =
        document.hidden
          ? 'left-tab'
          : timestamp - lastActivityRef.current > AWAY_THRESHOLD_MS
            ? 'away'
            : 'active'

      setNow(timestamp)

      if (nextStatus !== activityStatusRef.current) {
        if (activityStatusRef.current === 'active' && nextStatus !== 'active') {
          setStreakBreaks((current) => current + 1)
        }

        activityStatusRef.current = nextStatus
        setActivityStatus(nextStatus)
      }
    }, TICK_MS)

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach((eventName) => {
      window.addEventListener(eventName, reportActivity, { passive: true })
    })

    return () => {
      window.clearTimeout(timeoutId)
      window.clearInterval(intervalId)
      events.forEach((eventName) => {
        window.removeEventListener(eventName, reportActivity)
      })
    }
  }, [])

  const inactiveMs = Math.max(0, now - lastActivityAt)

  const focusScore = useMemo(() => {
    if (activityStatus === 'left-tab') {
      return 0
    }

    if (!lastActivityAt) {
      return 100
    }

    return Math.max(0, Math.min(100, Math.round(100 - (inactiveMs / DRAIN_WINDOW_MS) * 100)))
  }, [activityStatus, inactiveMs, lastActivityAt])

  const streakMinutes = useMemo(() => {
    if (!streakStartAt || activityStatus !== 'active') {
      return 0
    }

    return Math.max(0, Math.floor((now - streakStartAt) / 60_000))
  }, [activityStatus, now, streakStartAt])

  return {
    activityStatus,
    focusScore,
    inactiveMs,
    streakBreaks,
    streakMinutes,
  }
}
