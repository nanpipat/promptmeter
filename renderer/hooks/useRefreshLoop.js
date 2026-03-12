import { useEffect, useRef } from 'react'
import { useUsageStore } from '../store/useUsageStore.js'
import { aggregateAll } from '../../services/usageAggregator.js'

export function useRefreshLoop() {
  const refreshInterval = useUsageStore((s) => s.refreshInterval)
  const autoDetectDone = useUsageStore((s) => s.autoDetectDone)
  const timerRef = useRef(null)

  const runRefresh = async () => {
    useUsageStore.getState().setIsRefreshing(true)
    await aggregateAll()
    useUsageStore.getState().setIsRefreshing(false)
  }

  useEffect(() => {
    // Wait for auto-detect to finish before the first fetch
    if (!autoDetectDone) return

    runRefresh()
    timerRef.current = setInterval(runRefresh, refreshInterval * 1000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [refreshInterval, autoDetectDone])
}
