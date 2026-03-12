import { useEffect } from 'react'
import { useUsageStore } from '../store/useUsageStore.js'

/**
 * On mount, calls the main process auto-detect IPC and stores results.
 * Allows the aggregator to use auto-detected keys without manual entry.
 */
export function useAutoDetect() {
  const setDetected = useUsageStore((s) => s.setDetectedProviders)
  const setAutoDetectDone = useUsageStore((s) => s.setAutoDetectDone)

  useEffect(() => {
    const run = async () => {
      try {
        const result = await window.electronAPI?.providers.autoDetect()
        if (result) setDetected(result)
      } catch (e) {
        console.warn('Auto-detect failed:', e)
      } finally {
        setAutoDetectDone(true)
      }
    }
    run()
  }, [])
}
